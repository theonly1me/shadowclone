import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import path from "node:path";
import type { Engine } from "./browser";
import { projectText } from "./content";
import { withCatalog, withWorkspace, type Store, type Workspace } from "./database";
import { digest } from "./digest";
import { newKey } from "./membership";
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
          const role = nextWorker(work);
          const invitation = newKey();
          const folder = realpathSync(options.cwd);
          work.db
            .query(
              "INSERT INTO seats(projectId,role,engine,liveId,started,generation,state,invitation,expires,folder) VALUES(?,?,?,?,?,1,'invited',?,?,?)",
            )
            .run(work.projectId, role, options.engine, options.liveId, options.started, digest(invitation), Date.now() + invitationMilliseconds, folder);
          const engineName = options.engine === "claude" ? "Claude Code" : "Codex";
          notifyLead({ work, author: role, text: `${engineName} joined as ${role} in ${path.basename(folder)}.` });
          return `This session joined the project as ${role}. Call shadowclone_project with operation join, projectId ${work.projectId} and invitation ${invitation}. Keep credentials private. Take an open step from the project board before you start, and send short updates to the lead. The owner talks to the lead, and the lead passes you context.`;
        })
        .immediate(),
  });
}
