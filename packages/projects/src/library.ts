import { projectText } from "./content";
import { randomUUID } from "node:crypto";
import {
  existsSync,
  renameSync,
  fstatSync,
  closeSync,
  constants,
  linkSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { documentView, type Action, type Document } from "./browser";
import { type Workspace, privateDirectory, projectIdSchema } from "./database";
import { digest } from "./digest";

type Revision = Document & { hash: string };
function revision(options: { work: Workspace; id: string; revision?: number }): Revision | null {
  return options.work.db
    .query<Revision, [string, number | null, number | null]>(
      "SELECT * FROM work.documents WHERE id=? AND (? IS NULL OR revision=?) ORDER BY revision DESC LIMIT 1",
    )
    .get(options.id, options.revision ?? null, options.revision ?? null);
}
function moveLegacyLibrary(work: Workspace): void {
  const legacy = path.join(work.folder, "library");
  const target = path.join(work.folder, "context", "files", "library");
  if (!existsSync(legacy) || existsSync(target)) return;
  privateDirectory(path.join(work.folder, "context"));
  privateDirectory(path.join(work.folder, "context", "files"));
  renameSync(legacy, target);
  work.db.query("UPDATE work.documents SET file='context/files/' || file WHERE file LIKE 'library/%'").run();
}
function documentPath(options: { work: Workspace; document: Document }): string {
  const { work } = options;
  const document = documentView.parse(options.document);
  moveLegacyLibrary(work);
  let directory = work.folder;
  for (const part of ["context", "files", "library", document.kind, projectIdSchema.parse(document.id)]) {
    directory = path.join(directory, part);
    privateDirectory(directory);
  }
  return path.join(
    directory,
    String(document.revision) + (document.kind === "evidence" ? ".txt" : ".md"),
  );
}
function readLibraryFile(file: string): Buffer {
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 1_048_576)
      throw new Error("The local project file changed. Inspect it in the library.");
    return readFileSync(fd);
  } finally {
    closeSync(fd);
  }
}
export function readDocument(options: { work: Workspace; id: string; revision?: number }) {
  const record = revision(options);
  if (!record) throw new Error("No such project document revision.");
  const document = documentView.parse(record);
  const bytes = readLibraryFile(documentPath({ work: options.work, document }));
  const modified = digest(bytes) !== record.hash;
  const text = bytes.toString("utf8");
  return { document, modified, content: modified ? projectText(text) : text };
}
export function publishDocument(options: {
  work: Workspace;
  action: Extract<Action, { operation: "publish" }>;
}) {
  const { work } = options;
  const action = {
    ...options.action,
    title: projectText(options.action.title),
    content: projectText(options.action.content),
  };
  if (Buffer.byteLength(action.content) > 1_048_576)
    throw new Error("Project documents can contain up to 1 MiB.");
  const id = action.documentId ?? randomUUID();
  const previous = revision({ work, id });
  if (
    action.documentId &&
    (!previous || previous.revision !== action.revision || previous.kind !== action.kind)
  )
    throw new Error("Reload the document before publishing another revision.");
  if (previous && readDocument({ work, id }).modified)
    throw new Error(
      "This revision has local edits. Preserve it and import the edit as a new document.",
    );
  const version = (previous?.revision ?? 0) + 1;
  const document = { id, kind: action.kind, title: action.title, revision: version, file: "" };
  const file = documentPath({ work, document });
  document.file = path.relative(work.folder, file);
  const temporary = path.join(path.dirname(file), randomUUID() + ".tmp");
  const intended = Buffer.from(action.content, "utf8");
  let checksum: string;
  writeFileSync(temporary, intended, { flag: "wx", mode: 0o600 });
  try {
    const saved = readLibraryFile(temporary);
    if (!saved.equals(intended)) throw new Error("The project file changed while saving.");
    checksum = digest(saved);
    linkSync(temporary, file);
  } finally {
    unlinkSync(temporary);
  }
  work.db
    .query("INSERT INTO work.documents VALUES(?,?,?,?,?,?)")
    .run(id, action.kind, action.title, version, document.file, checksum);
  return document;
}
