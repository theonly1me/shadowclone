import { projectText } from "./content";
import { createHash, randomUUID } from "node:crypto";
import {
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

export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
type Revision = Document & { hash: string };
function revision(options: { work: Workspace; id: string; revision?: number }): Revision | null {
  return options.work.db
    .query<Revision, [string, number | null, number | null]>(
      "SELECT * FROM work.documents WHERE id=? AND (? IS NULL OR revision=?) ORDER BY revision DESC LIMIT 1",
    )
    .get(options.id, options.revision ?? null, options.revision ?? null);
}
function documentPath(options: { work: Workspace; document: Document }): string {
  const { work } = options;
  const document = documentView.parse(options.document);
  let directory = work.folder;
  for (const part of ["library", document.kind, projectIdSchema.parse(document.id)]) {
    directory = path.join(directory, part);
    privateDirectory(directory);
  }
  return path.join(
    directory,
    String(document.revision) + (document.kind === "evidence" ? ".txt" : ".md"),
  );
}
export function readDocument(options: { work: Workspace; id: string; revision?: number }) {
  const document = revision(options);
  if (!document) throw new Error("No such project document revision.");
  const file = documentPath({ work: options.work, document });
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 1_048_576)
      throw new Error("The local project file changed. Inspect it in the library.");
    const content = readFileSync(fd, "utf8");
    return { document, content, modified: digest(content) !== document.hash };
  } finally {
    closeSync(fd);
  }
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
  writeFileSync(temporary, action.content, { flag: "wx", mode: 0o600 });
  try {
    linkSync(temporary, file);
  } finally {
    unlinkSync(temporary);
  }
  work.db
    .query("INSERT INTO work.documents VALUES(?,?,?,?,?,?)")
    .run(id, action.kind, action.title, version, document.file, digest(action.content));
  return document;
}
