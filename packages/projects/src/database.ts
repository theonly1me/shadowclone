import { updateHookMarker } from "./hookMarker";
import { Database } from "bun:sqlite";
import {
  closeSync,
  constants,
  existsSync,
  lstatSync,
  readdirSync,
  mkdirSync,
  openSync,
} from "node:fs";
import path from "node:path";
import { z } from "zod";

export type Store = { directory: string };
export type Workspace = { db: Database; projectId: string; folder: string };
export const projectIdSchema = z.uuid();

export function privateDirectory(directory: string): void {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const stat = lstatSync(directory);
  if (!stat.isDirectory() || (stat.mode & 0o077) !== 0)
    throw new Error("Projects needs a private local storage directory.");
}

function privateDatabase(file: string): void {
  for (const candidate of [file, file + "-journal", file + "-wal", file + "-shm"]) {
    const stat = lstatSync(candidate, { throwIfNoEntry: false });
    if (stat && (!stat.isFile() || stat.nlink !== 1 || (stat.mode & 0o077) !== 0))
      throw new Error("Invalid private project database.");
  }
  const descriptor = openSync(
    file,
    constants.O_RDWR | constants.O_CREAT | constants.O_NOFOLLOW,
    0o600,
  );
  closeSync(descriptor);
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1 || (stat.mode & 0o077) !== 0)
    throw new Error("Invalid private project database.");
}

export function withCatalog<T>(options: Store & { run: (db: Database) => T }): T {
  privateDirectory(options.directory);
  const file = path.join(options.directory, "catalog.sqlite");
  if (!existsSync(file) && readdirSync(options.directory).length)
    throw new Error("The Projects catalog is missing. Restore it before opening a project.");
  privateDatabase(file);
  const db = new Database(file, { strict: true });
  try {
    db.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON");
    const version = db
      .query<{ user_version: number }, []>("PRAGMA user_version")
      .get()?.user_version;
    if (version !== 0 && version !== 1 && version !== 2 && version !== 3 && version !== 4)
      throw new Error("Unsupported Projects catalog version.");
    if (
      version === 0 &&
      readdirSync(options.directory).some((name) => projectIdSchema.safeParse(name).success)
    )
      throw new Error("The Projects catalog is empty. Restore it before opening a project.");
    if (version === 0)
      db.transaction(() =>
        db.exec(`
      CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, name TEXT NOT NULL, goal TEXT NOT NULL, root TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0, allowStart INTEGER NOT NULL,revision INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS seats(projectId TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, role TEXT NOT NULL, engine TEXT NOT NULL, liveId TEXT UNIQUE, started TEXT, generation INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'empty', invitation TEXT, expires INTEGER, member TEXT, nonce TEXT UNIQUE, terminal TEXT, reservedAt INTEGER, notified INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(projectId,role));
      PRAGMA user_version=1;
    `),
      ).immediate();
    if (version === 0 || version === 1)
      db.transaction(() =>
        db.exec(`
      CREATE TABLE IF NOT EXISTS remotes(remote TEXT PRIMARY KEY, projectId TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE);
      PRAGMA user_version=2;
    `),
      ).immediate();
    if (version !== 3 && version !== 4)
      db.transaction(() =>
        db.exec(`
      CREATE TABLE IF NOT EXISTS sightings(remote TEXT PRIMARY KEY, seen TEXT NOT NULL, dismissed INTEGER NOT NULL DEFAULT 0);
      PRAGMA user_version=3;
    `),
      ).immediate();
    if (version !== 4)
      db.transaction(() =>
        db.exec(`
      ALTER TABLE seats ADD COLUMN folder TEXT;
      PRAGMA user_version=4;
    `),
      ).immediate();
    const changes = () => db.query<{ n: number }, []>("SELECT total_changes() AS n").get()?.n;
    const previous = changes();
    try {
      return options.run(db);
    } finally {
      if (previous !== changes())
        db.transaction(() => updateHookMarker({ db, directory: options.directory })).immediate();
    }
  } finally {
    db.close();
  }
}

export function withWorkspace<T>(
  options: Store & { id: string; creating?: boolean; run: (workspace: Workspace) => T },
): T {
  const projectId = projectIdSchema.parse(options.id);
  return withCatalog({
    ...options,
    run: (db) => {
      const folder = path.join(options.directory, projectId);
      const file = path.join(folder, "project.sqlite");
      if (
        !options.creating &&
        (!db.query("SELECT 1 FROM projects WHERE id=?").get(projectId) || !existsSync(file))
      )
        throw new Error("Project does not exist or its database is missing.");
      privateDirectory(folder);
      privateDatabase(file);
      db.query("ATTACH DATABASE ? AS work").run(file);
      if (options.creating) {
        db.transaction(() =>
          db.exec(`
        CREATE TABLE work.threads(id TEXT PRIMARY KEY, title TEXT NOT NULL, recipient TEXT NOT NULL, state TEXT NOT NULL, generation INTEGER NOT NULL,attempt INTEGER NOT NULL DEFAULT 1);
        CREATE TABLE work.events(sequence INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, threadId TEXT NOT NULL REFERENCES threads(id), author TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, source TEXT, target TEXT, created TEXT NOT NULL);
        CREATE TABLE work.decisions(id TEXT PRIMARY KEY, threadId TEXT NOT NULL REFERENCES threads(id), question TEXT NOT NULL, choices TEXT NOT NULL, answer TEXT);
        CREATE TABLE work.documents(id TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, revision INTEGER NOT NULL, file TEXT NOT NULL, hash TEXT NOT NULL, PRIMARY KEY(id,revision));
        CREATE TABLE work.accepted(slot INTEGER PRIMARY KEY CHECK(slot=1),id TEXT NOT NULL,revision INTEGER NOT NULL,FOREIGN KEY(id,revision) REFERENCES documents(id,revision));
        CREATE TABLE work.launches(request TEXT PRIMARY KEY,role TEXT NOT NULL);
        CREATE TABLE work.receipts(actor TEXT NOT NULL, request TEXT NOT NULL, digest TEXT NOT NULL, result TEXT NOT NULL, PRIMARY KEY(actor,request));
        CREATE TABLE work.ack(role TEXT NOT NULL, generation INTEGER NOT NULL, sequence INTEGER NOT NULL, PRIMARY KEY(role,generation));
        PRAGMA work.user_version=1;
      `),
        ).immediate();
      }
      const version = db.query<{ user_version: number }, []>("PRAGMA work.user_version").get();
      if (version?.user_version === 1)
        db.transaction(() =>
          db.exec(`
        CREATE TABLE IF NOT EXISTS work.claims(planFile TEXT NOT NULL, step TEXT NOT NULL, session TEXT NOT NULL, claimed TEXT NOT NULL, PRIMARY KEY(planFile,step));
        PRAGMA work.user_version=2;
      `),
        ).immediate();
      const current = db.query<{ user_version: number }, []>("PRAGMA work.user_version").get();
      if (current?.user_version !== 2) throw new Error("Unsupported project database version.");
      return options.run({ db, projectId, folder });
    },
  });
}
