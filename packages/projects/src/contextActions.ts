import type { z } from "zod";
import type { contextActions } from "./browser";
import { changeRemote, openContext, readContext, readOriginRemote, saveContextEdit, summarizeContext } from "./context";
import { withCatalog, type Store } from "./database";

type ContextAction = z.infer<(typeof contextActions)[number]>;

export function startContext(options: Store & { readonly projectId: string; readonly root: string }): void {
  openContext(options);
  const remote = readOriginRemote(options.root);
  if (!remote) return;
  const taken = withCatalog({
    ...options,
    run: (db) => db.query("SELECT 1 FROM remotes WHERE remote=?").get(remote),
  });
  if (!taken) changeRemote({ ...options, remote, linked: true });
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
  }
}
