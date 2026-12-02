import { randomUUID } from "node:crypto";
import { projectText } from "./content";
import type { Actor, Role, Thread } from "./browser";
import { isWorker } from "./fields";
import type { Workspace } from "./database";
export type WorkContext = Workspace & { actor: Actor; generation: number };
export function event(options: {
  work: WorkContext;
  threadId: string;
  kind: string;
  text: string;
  source?: string;
  target?: Role;
}): string {
  const id = randomUUID(),
    { work } = options;
  work.db
    .query(
      "INSERT INTO work.events(id,threadId,author,kind,text,source,target,created) VALUES(?,?,?,?,?,?,?,?)",
    )
    .run(
      id,
      options.threadId,
      work.actor,
      options.kind,
      projectText(options.text),
      options.source ?? null,
      options.target ?? null,
      new Date().toISOString(),
    );
  return id;
}
export const leadOnly = "Send work and context to the lead. The lead passes it to the workers.";
export function getThread(options: { work: WorkContext; id: string }): Thread {
  const thread = options.work.db
    .query<Thread, [string]>("SELECT * FROM work.threads WHERE id=?")
    .get(options.id);
  if (!thread) throw new Error("Unknown task thread.");
  if (isWorker(options.work.actor) && thread.recipient !== options.work.actor)
    throw new Error("This thread belongs to another member.");
  return thread;
}
