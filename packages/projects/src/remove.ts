import { readdirSync, renameSync, unlinkSync, rmdirSync, lstatSync } from "node:fs";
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
  const directories = new Set<string>();
  for (const file of known) {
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
