import { existsSync } from "node:fs";
import path from "node:path";
import { type Store, withCatalog } from "../database";
import { readOriginRemote } from "./remote";

export function recordSighting(options: Store & { readonly cwd: string }): void {
  if (!existsSync(path.join(options.directory, "catalog.sqlite"))) return;
  const remote = readOriginRemote(options.cwd);
  if (!remote) return;
  withCatalog({
    ...options,
    run: (db) => {
      if (db.query("SELECT 1 FROM remotes WHERE remote=?").get(remote)) return;
      db.query("INSERT INTO sightings(remote,seen) VALUES(?,?) ON CONFLICT(remote) DO UPDATE SET seen=excluded.seen").run(
        remote,
        new Date().toISOString(),
      );
    },
  });
}

export function openSightings(options: Store): string[] {
  if (!existsSync(path.join(options.directory, "catalog.sqlite"))) return [];
  return withCatalog({
    ...options,
    run: (db) =>
      db
        .query<{ remote: string }, []>(
          "SELECT remote FROM sightings WHERE dismissed=0 AND remote NOT IN (SELECT remote FROM remotes) ORDER BY seen DESC LIMIT 20",
        )
        .all()
        .map((row) => row.remote),
  });
}

export function dismissSighting(options: Store & { readonly remote: string }): void {
  withCatalog({ ...options, run: (db) => db.query("UPDATE sightings SET dismissed=1 WHERE remote=?").run(options.remote) });
}
