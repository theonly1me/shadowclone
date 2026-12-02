import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import path from "node:path";
import type { Engine } from "./browser";
import { projectText } from "./content";
import { withCatalog, withWorkspace, type Store, type Workspace } from "./database";
import { digest } from "./digest";
import { newKey } from "./memberKey";
import { readOriginRemote } from "./context/remote";
import { projectForRemote } from "./context/remotes";

const invitationMilliseconds = 300_000;

function workerNumber(role: string): number {
  if (role === "worker") return 1;
  const match = /^worker-(\d+)$/.exec(role);
  return match ? Number(match[1]) : 0;
}

export function nextWorker(work: Workspace): string {
  const roles = work.db
    .query<{ role: string }, [string]>("SELECT role FROM seats WHERE projectId=?")
    .all(work.projectId)
    .map((seat) => workerNumber(seat.role));
  return `worker-${Math.max(1, ...roles) + 1}`;
}

export function notifyLead(options: { readonly work: Workspace; readonly author: string; readonly text: string }): void {
  options.work.db
    .query(
      "INSERT INTO work.events(id,threadId,author,kind,text,target,created) VALUES(?,?,?,'update',?,'lead',?)",
    )
    .run(randomUUID(), options.work.projectId, projectText(options.author), projectText(options.text), new Date().toISOString());
}

export function leaveProject(options: { readonly work: Workspace; readonly role: string }): void {
  const released = options.work.db
    .query<{ step: string }, [string]>("DELETE FROM work.claims WHERE session=? RETURNING step")
    .all(options.role)
    .map((claim) => `"${claim.step}"`);
  const text = released.length
    ? `${options.role} ended its session and gave back ${released.join(", ")}.`
    : `${options.role} ended its session.`;
  notifyLead({ work: options.work, author: options.role, text });
}

export function addWorker(options: { readonly work: Workspace; readonly engine: Engine }): { readonly role: string } {
  const role = nextWorker(options.work);
  options.work.db
    .query("INSERT INTO seats(projectId,role,engine) VALUES(?,?,?)")
    .run(options.work.projectId, role, options.engine);
  return { role };
}

export function removeWorker(options: { readonly work: Workspace; readonly role: string }): void {
  if (options.role === "lead" || options.role === "worker")
    throw new Error("Detach the lead or the first worker. Only added workers can be removed.");
  const removed = options.work.db
    .query("DELETE FROM seats WHERE projectId=? AND role=?")
    .run(options.work.projectId, options.role);
  if (!removed.changes) throw new Error("No such worker in this project.");
}

export function joinCheckout(
  options: Store & {
    readonly cwd: string;
    readonly liveId: string;
    readonly started: string;
    readonly engine: Exclude<Engine, "mcp">;
  },
): string | null {
  const remote = readOriginRemote(options.cwd);
  if (!remote) return null;
  const project = withCatalog({ ...options, run: (db) => projectForRemote({ db, remote }) });
  if (!project) return null;
  return withWorkspace({
    ...options,
    id: project.id,
    run: (work) =>
      work.db
        .transaction(() => {
          if (work.db.query("SELECT 1 FROM seats WHERE liveId=?").get(options.liveId)) return null;
          const invitation = newKey();
          const folder = realpathSync(options.cwd);
          const expires = Date.now() + invitationMilliseconds;
          const lead = work.db
            .query(
              "UPDATE seats SET liveId=?,started=?,generation=generation+1,state='invited',invitation=?,expires=?,folder=? WHERE projectId=? AND role='lead' AND engine=? AND state='empty' AND liveId IS NULL",
            )
            .run(options.liveId, options.started, digest(invitation), expires, folder, work.projectId, options.engine);
          const join = `Call shadowclone_project with operation join, projectId ${work.projectId} and invitation ${invitation}. Keep credentials private.`;
          if (lead.changes)
            return `This session joined the project as its lead. ${join} The owner talks to you. Pass each worker the context that its step needs, and read the updates that workers send to project chat.`;
          const base = work.db
            .query(
              "UPDATE seats SET engine=?,liveId=?,started=?,generation=generation+1,state='invited',invitation=?,expires=?,folder=? WHERE projectId=? AND role='worker' AND state='empty' AND liveId IS NULL",
            )
            .run(options.engine, options.liveId, options.started, digest(invitation), expires, folder, work.projectId);
          const role = base.changes ? "worker" : nextWorker(work);
          if (!base.changes)
            work.db
              .query(
                "INSERT INTO seats(projectId,role,engine,liveId,started,generation,state,invitation,expires,folder) VALUES(?,?,?,?,?,1,'invited',?,?,?)",
              )
              .run(work.projectId, role, options.engine, options.liveId, options.started, digest(invitation), expires, folder);
          const engineName = options.engine === "claude" ? "Claude Code" : "Codex";
          notifyLead({ work, author: role, text: `${engineName} joined as ${role} in ${path.basename(folder)}.` });
          return `This session joined the project as ${role}. ${join} Before you start, take an open board step with shadowclone_project_work action takeStep, and send short updates to the lead. The owner talks to the lead, and the lead passes you context.`;
        })
        .immediate(),
  });
}
