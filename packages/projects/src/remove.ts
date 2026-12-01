import { existsSync, readdirSync, renameSync, unlinkSync, rmdirSync, lstatSync, rmSync } from "node:fs";
import { changedFiles } from "./context/git";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { readDocument } from "./library";
import { type Store, withWorkspace, withCatalog } from "./database";
import type { Document } from "./browser";

function ownedFiles(options: { folder: string; files: Set<string>; relative: string }): void {
  for (const item of readdirSync(path.join(options.folder, options.relative), {
    withFileTypes: true,
  })) {
    const file = path.join(options.relative, item.name);
    if (options.relative === "" && item.name === "context" && item.isDirectory()) continue;
    if (item.isDirectory() && [...options.files].some((name) => name.startsWith(file + path.sep))) {
      ownedFiles({ ...options, relative: file });
    } else if (
      !item.isFile() ||
      !options.files.has(file) ||
      lstatSync(path.join(options.folder, file)).nlink !== 1
    ) {
      throw new Error("Move the extra project files to a safe location before removal.");
    }
  }
}
function requireSavedContext(folder: string): void {
  const directory = path.join(folder, "context");
  const stat = lstatSync(directory, { throwIfNoEntry: false });
  if (!stat) return;
  if (!stat.isDirectory()) throw new Error("Move the extra project files to a safe location before removal.");
  if (!existsSync(path.join(directory, ".git"))) return;
  if (changedFiles(directory).length)
    throw new Error("Save or discard the uncommitted edits in the project context before removal.");
}

export function removeProject(options: Store & { id: string; confirm: string }) {
  if (options.confirm !== options.id) throw new Error("Confirm removal with the full project ID.");
  const trash = path.join(options.directory, "removed-" + randomUUID());
  const known = withWorkspace({
    ...options,
    run: (work) =>
      work.db
        .transaction(() => {
          const archived = work.db
            .query("SELECT 1 FROM projects WHERE id=? AND archived=1")
            .get(work.projectId);
          if (!archived) throw new Error("Archive the project before removal.");
          const files = new Set(["project.sqlite"]);
          for (const document of work.db
            .query<Document, []>("SELECT * FROM work.documents")
            .all()) {
            if (readDocument({ work, id: document.id, revision: document.revision }).modified)
              throw new Error(
                "Save the locally edited document outside the project before removal.",
              );
            files.add(document.file);
          }
          requireSavedContext(work.folder);
          ownedFiles({ folder: work.folder, relative: "", files });
          return files;
        })
        .immediate(),
  });
  withCatalog({
    ...options,
    run: (db) =>
      db
        .transaction(() => {
          if (!db.query("DELETE FROM projects WHERE id=? AND archived=1").run(options.id).changes)
            throw new Error("This project is no longer available.");
          renameSync(path.join(options.directory, options.id), trash);
        })
        .immediate(),
  });
  ownedFiles({ folder: trash, relative: "", files: known });
  rmSync(path.join(trash, "context"), { recursive: true, force: true });
  const directories = new Set<string>();
  for (const file of [...known].filter((entry) => !entry.startsWith(`context${path.sep}`))) {
    unlinkSync(path.join(trash, file));
    let parent = path.dirname(file);
    while (parent !== ".") {
      directories.add(parent);
      parent = path.dirname(parent);
    }
  }
  for (const directory of [...directories].sort((a, b) => b.length - a.length))
    rmdirSync(path.join(trash, directory));
  rmdirSync(trash);
  return { removed: options.id };
}
