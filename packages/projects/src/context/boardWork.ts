import path from "node:path";
import type { Action } from "../browser";
import type { WorkContext } from "../events";
import { claimIn, releaseIn } from "./board";

export function boardWork(options: {
  readonly work: WorkContext;
  readonly action: Extract<Action, { operation: "takeStep" | "giveBackStep" }>;
}) {
  const { work, action } = options;
  const directory = path.join(work.folder, "context");
  if (action.operation === "takeStep")
    return claimIn({ work, directory, plan: action.plan, step: action.step, session: work.actor === "owner" ? "The owner" : work.actor });
  return releaseIn({ work, directory, plan: action.plan, step: action.step, ...(work.actor === "owner" ? {} : { session: work.actor }) });
}
