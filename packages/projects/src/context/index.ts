import { existsSync } from "node:fs";
import path from "node:path";
import { readProject } from "../catalog";
import { type Store, withCatalog, withWorkspace } from "../database";
import { listContextFiles, readContextFile, writeContextFile } from "./files";
import { contextPointer } from "./pointer";
import { readOriginRemote } from "./remote";
import { linkedRemotes, linkRemote, projectForRemote, unlinkRemote } from "./remotes";
import { commitContext, contextDirectory, ensureContext } from "./store";
import { noHandoffYet } from "./plainText";
import { settleBoard } from "./board";
import { projectState, summarizeHandoff, summarizePlan } from "./summary";
import type { ContextSummary } from "../contextViews";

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

export function readContext(options: Store & { readonly projectId: string; readonly file: string }): string {
  return readContextFile({ directory: openContext(options).directory, file: options.file });
}

export function recordHandoff(options: Store & { readonly cwd: string; readonly session: string }): string | null {
  const view = checkoutProject(options);
  if (!view) return null;
  settleBoard({ ...options, projectId: view.projectId });
  return commitContext({ directory: view.directory, message: `Handoff from ${options.session}` });
}

export function summarizeContext(options: Store & { readonly projectId: string }): ContextSummary {
  const view = openContext(options);
  const project = withWorkspace({ ...options, id: options.projectId, run: (work) => readProject(work) });
  const markdown = (folder: string) => view.files.filter((file) => file.startsWith(`${folder}/`) && file.endsWith(".md"));
  const handoffs = markdown("sessions")
    .map((file) => summarizeHandoff({ directory: view.directory, file }))
    .sort((left, right) => right.modified.localeCompare(left.modified));
  const written = view.files.includes("project.md") ? projectState(readContextFile({ directory: view.directory, file: "project.md" })) : null;
  return {
    projectId: view.projectId,
    name: view.name,
    goal: project.goal,
    directory: view.directory,
    pointer: contextPointer({ name: view.name, directory: view.directory }),
    state: written ?? handoffs[0]?.excerpt ?? (view.files.includes("project.md") ? noHandoffYet : null),
    remotes: [...view.remotes],
    plans: markdown("plans").map((file) => summarizePlan({ directory: view.directory, file })),
    handoffs: handoffs.slice(0, 8),
    files: [...view.files],
  };
}

export function saveContextEdit(
  options: Store & { readonly projectId: string; readonly file: string; readonly text: string; readonly base?: string },
) {
  const view = openContext(options);
  if (options.base !== undefined && view.files.includes(options.file)) {
    const current = readContextFile({ directory: view.directory, file: options.file });
    if (current !== options.base) return { file: options.file, conflict: true as const, current };
  }
  writeContextFile({ directory: view.directory, file: options.file, text: options.text });
  return { file: options.file, commit: commitContext({ directory: view.directory, message: `The owner edited ${options.file}` }) };
}
