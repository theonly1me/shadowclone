import { existsSync } from "node:fs";
import path from "node:path";
import { readProject } from "../catalog";
import { type Store, withCatalog, withWorkspace } from "../database";
import { listContextFiles, readContextFile, writeContextFile } from "./files";
import { contextPointer } from "./pointer";
import { readOriginRemote } from "./remote";
import { linkedRemotes, linkRemote, projectForRemote, unlinkRemote } from "./remotes";
import { commitContext, contextDirectory, ensureContext } from "./store";

export { normalizeRemote, readOriginRemote } from "./remote";
export { contextPointer } from "./pointer";

export type ProjectContextView = {
  readonly projectId: string;
  readonly name: string;
  readonly directory: string;
  readonly remotes: readonly string[];
  readonly files: readonly string[];
};

export function openContext(options: Store & { readonly projectId: string }): ProjectContextView {
  return withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) => {
      const project = readProject(work);
      const directory = ensureContext({ directory: contextDirectory(options), project });
      return {
        projectId: project.id,
        name: project.name,
        directory,
        remotes: linkedRemotes({ db: work.db, projectId: project.id }),
        files: listContextFiles(directory),
      };
    },
  });
}

export function changeRemote(
  options: Store & { readonly projectId: string; readonly remote: string; readonly linked: boolean },
): readonly string[] {
  return withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) =>
      work.db
        .transaction(() => {
          if (options.linked) linkRemote({ db: work.db, projectId: work.projectId, remote: options.remote });
          else unlinkRemote({ db: work.db, projectId: work.projectId, remote: options.remote });
          return linkedRemotes({ db: work.db, projectId: work.projectId });
        })
        .immediate(),
  });
}

export function checkoutProject(options: Store & { readonly cwd: string }): ProjectContextView | null {
  if (!existsSync(path.join(options.directory, "catalog.sqlite"))) return null;
  const remote = readOriginRemote(options.cwd);
  if (!remote) return null;
  const found = withCatalog({ ...options, run: (db) => projectForRemote({ db, remote }) });
  return found ? openContext({ ...options, projectId: found.id }) : null;
}

export function checkoutPointer(options: Store & { readonly cwd: string }): string | null {
  const view = checkoutProject(options);
  return view ? contextPointer({ name: view.name, directory: view.directory }) : null;
}

export function saveContextFile(
  options: Store & { readonly projectId: string; readonly file: string; readonly text: string; readonly author: string },
): string | null {
  const view = openContext(options);
  writeContextFile({ directory: view.directory, file: options.file, text: options.text });
  return commitContext({ directory: view.directory, message: `${options.author} edited ${options.file}` });
}

export function readContext(options: Store & { readonly projectId: string; readonly file: string }): string {
  return readContextFile({ directory: openContext(options).directory, file: options.file });
}

export function recordHandoff(options: Store & { readonly cwd: string; readonly session: string }): string | null {
  const view = checkoutProject(options);
  return view ? commitContext({ directory: view.directory, message: `Handoff from ${options.session}` }) : null;
}
