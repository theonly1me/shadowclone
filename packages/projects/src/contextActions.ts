import type { z } from "zod";
import type { contextActions } from "./browser";
import { changeRemote, openContext, readContext, readOriginRemote, saveContextEdit, summarizeContext } from "./context";
import { withCatalog, type Store } from "./database";
import { claimStep, projectBoard, releaseStep } from "./context/board";

type ContextAction = z.infer<(typeof contextActions)[number]>;

export function startContext(options: Store & { readonly projectId: string; readonly root: string }): string | null {
  openContext(options);
  const remote = readOriginRemote(options.root);
  if (!remote) return "This directory has no origin remote. Run shadowclone project link in a checkout to link one.";
  const taken = withCatalog({
    ...options,
    run: (db) =>
      db
        .query<{ name: string }, [string]>("SELECT projects.name FROM remotes JOIN projects ON projects.id=remotes.projectId WHERE remote=?")
        .get(remote),
  });
  if (taken) return `${remote} stays linked to the project "${taken.name}". Unlink it there to link it here.`;
  changeRemote({ ...options, remote, linked: true });
  return null;
}

export function contextOwnerAction(options: Store & { readonly projectId: string; readonly action: ContextAction }) {
  const { action } = options;
  switch (action.operation) {
    case "context":
      return openContext(options);
    case "link":
    case "unlink":
      return { remotes: changeRemote({ ...options, remote: action.remote, linked: action.operation === "link" }) };
    case "readFile":
      return { file: action.file, text: readContext({ ...options, file: action.file }) };
    case "writeFile":
      return saveContextEdit({ ...options, file: action.file, text: action.text, base: action.base });
    case "overview":
      return summarizeContext(options);
    case "board":
      return projectBoard(options);
    case "claimStep":
      return claimStep({ ...options, plan: action.plan, step: action.step, session: "The owner" });
    case "releaseStep":
      return releaseStep({ ...options, plan: action.plan, step: action.step });
  }
}
