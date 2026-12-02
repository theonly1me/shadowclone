import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import type { Event, Role, Engine } from "./browser";
import { digest } from "./digest";
import { withCatalog, withWorkspace, type Store, type Workspace } from "./database";

type Grant = {
  projectId: string;
  role: Role;
  generation: number;
  state: string;
  member: string | null;
  liveId: string | null;
  started: string | null;
  engine: Engine;
  expires: number | null;
  notified: number;
  root: string;
  folder: string | null;
  terminal: string | null;
};
export const newKey = () => "scproject_" + randomBytes(32).toString("hex");
export function disconnect(options: { work: Workspace; role: Role }): void {
  options.work.db
    .query(
      "UPDATE seats SET generation=generation+1, liveId=NULL, started=NULL, state='empty', invitation=NULL, expires=NULL, member=NULL, nonce=NULL, terminal=NULL, notified=0 WHERE projectId=? AND role=?",
    )
    .run(options.work.projectId, options.role);
}
export function revokeBindings(store: Store): void {
  if (!existsSync(path.join(store.directory, "catalog.sqlite"))) return;
  withCatalog({
    ...store,
    run: (db) =>
      db.exec(
        "UPDATE seats SET generation=generation+1,liveId=NULL,started=NULL,state='empty',invitation=NULL,expires=NULL,member=NULL,nonce=NULL,terminal=NULL,notified=0 WHERE state!='empty'",
      ),
  });
}
export function authenticate(options: { work: Workspace; key: string; liveEnabled: boolean }): {
  actor: Role;
  generation: number;
} {
  const seat = options.work.db
    .query<{ actor: Role; generation: number; engine: Engine }, [string, string]>(
      "SELECT role AS actor,generation,engine FROM seats WHERE projectId=? AND member=? AND state='connected'",
    )
    .get(options.work.projectId, digest(options.key));
  if (!seat) throw new Error("Invalid project membership. Reconnect the session from the project.");
  if (seat.engine !== "mcp" && !options.liveEnabled)
    throw new Error("Enable live sessions before using this native seat.");
  return { actor: seat.actor, generation: seat.generation };
}
export function inviteIde(work: Workspace, role: Role) {
  const invitation = newKey();
  const expires = Date.now() + 300_000;
  const changed = work.db
    .query(
      "UPDATE seats SET invitation=?,expires=?,generation=generation+CASE WHEN state='empty' THEN 1 ELSE 0 END,state='invited' WHERE projectId=? AND role=? AND engine='mcp' AND state IN ('empty','invited') AND member IS NULL",
    )
    .run(digest(invitation), expires, work.projectId, role);
  if (!changed.changes)
    throw new Error(
      "Select an available IDE agent seat. Detach its current member before replacing it.",
    );
  return { projectId: work.projectId, role, invitation, expires };
}
export function join(options: { work: Workspace; invitation: string }) {
  const key = newKey();
  const seat = options.work.db
    .query<{ role: Role }, [string, string, string, number]>(
      "UPDATE seats SET state='connected',member=?,invitation=NULL,expires=NULL WHERE projectId=? AND invitation=? AND expires>=? AND state='invited' RETURNING role",
    )
    .get(digest(key), options.work.projectId, digest(options.invitation), Date.now());
  if (!seat)
    throw new Error("The invitation expired or was already used. Reconnect the selected session.");
  return {
    key,
    role: seat.role,
    projectId: options.work.projectId,
    next: "Read the project goal with shadowclone_project_work read. Work only within that goal and directory. Ask the owner about changes. Call shadowclone_project inbox. Acknowledge each event by ID. Publish replies with the incoming threadId and replyTo. Use wait for subsequent work.",
  };
}
export function nextEvent(options: {
  work: Workspace;
  role: Role;
  generation: number;
}): Event | null {
  return options.work.db
    .query<Event, [Role, Role, number]>(
      "SELECT e.sequence,e.id,e.threadId,e.author,e.kind,e.text,e.source,e.created FROM work.events e JOIN work.threads t ON t.id=e.threadId WHERE e.target=? AND e.sequence>COALESCE((SELECT MAX(sequence) FROM work.ack WHERE role=?),0) AND (e.kind!='assign' OR (t.generation=? AND t.state IN ('queued','working','completed','failed'))) ORDER BY e.sequence LIMIT 1",
    )
    .get(options.role, options.role, options.generation);
}
export function acknowledge(options: {
  work: Workspace;
  role: Role;
  generation: number;
  id: string;
}) {
  const next = nextEvent(options);
  if (next?.id !== options.id) {
    const seen = options.work.db
      .query(
        "SELECT 1 FROM work.ack a JOIN work.events e ON e.id=? AND e.target=a.role AND e.sequence<=a.sequence WHERE a.role=? AND a.generation=?",
      )
      .get(options.id, options.role, options.generation);
    if (seen) return { acknowledged: options.id };
    throw new Error("Acknowledge the next pending message in this session.");
  }
  options.work.db
    .query("INSERT OR REPLACE INTO work.ack VALUES(?,?,?)")
    .run(options.role, options.generation, next.sequence);
  return { acknowledged: next.id };
}
export type HookMember = {
  liveId: string;
  started: string;
  engine: Engine;
  cwd: string;
  event: string;
  nonce?: string;
  terminal?: string;
};
export function projectHook(options: Store & HookMember): string | null {
  if (!existsSync(path.join(options.directory, "active"))) return null;
  const found = withCatalog({
    ...options,
    run: (db) =>
      db
        .query<Grant, [string, string]>(
          "SELECT seats.*,projects.root FROM seats JOIN projects ON projects.id=seats.projectId WHERE archived=0 AND (liveId=? OR nonce=?)",
        )
        .get(options.liveId, options.nonce ? digest(options.nonce) : ""),
  });
  if (!found || found.engine !== options.engine) return null;
  return withWorkspace({
    ...options,
    id: found.projectId,
    run: (work) =>
      work.db
        .transaction(() => {
          const seat = work.db
            .query<Grant, [string, Role]>("SELECT * FROM seats WHERE projectId=? AND role=?")
            .get(work.projectId, found.role);
          if (!seat || seat.generation !== found.generation) return null;
          if (seat.liveId === null) {
            if (
              options.event !== "SessionStart" ||
              seat.state !== "starting" ||
              !options.nonce ||
              options.terminal !== seat.terminal ||
              realpathSync(options.cwd) !== (found.folder ?? found.root)
            )
              return null;
            const linked = work.db
              .query(
                "UPDATE seats SET liveId=?,started=?,state='attached',nonce=NULL WHERE projectId=? AND role=? AND nonce=?",
              )
              .run(
                options.liveId,
                options.started,
                work.projectId,
                seat.role,
                digest(options.nonce),
              );
            if (!linked.changes) return null;
          } else if (seat.liveId !== options.liveId || seat.started !== options.started) {
            return null;
          }
          if (options.event === "SessionEnd") {
            if (seat.role !== "lead")
              work.db
                .query(
                  "INSERT INTO work.events(id,threadId,author,kind,text,target,created) VALUES(?,?,?,'update',?,'lead',?)",
                )
                .run(randomUUID(), work.projectId, seat.role, `${seat.role} ended its session.`, new Date().toISOString());
            work.db
              .query(
                "UPDATE seats SET state='disconnected',member=NULL,invitation=NULL,expires=NULL WHERE projectId=? AND role=?",
              )
              .run(work.projectId, seat.role);
            return null;
          }
          if (!["SessionStart", "UserPromptSubmit", "PostToolUse", "Stop"].includes(options.event))
            return null;
          if (seat.state === "disconnected" || realpathSync(options.cwd) !== (seat.folder ?? found.root))
            return null;
          if (seat.member === null) {
            if (seat.expires !== null && seat.expires > Date.now()) return null;
            const invitation = newKey();
            work.db
              .query(
                "UPDATE seats SET state='invited',invitation=?,expires=? WHERE projectId=? AND role=?",
              )
              .run(digest(invitation), Date.now() + 300_000, work.projectId, seat.role);
            return `The owner enrolled this session as the project ${seat.role}. Call shadowclone_project with operation join, projectId ${work.projectId} and invitation ${invitation}. Keep credentials private. Use the project inbox for instructions.`;
          }
          const next = nextEvent({ work, role: seat.role, generation: seat.generation });
          if (!next || next.sequence <= seat.notified) return null;
          work.db
            .query("UPDATE seats SET notified=? WHERE projectId=? AND role=?")
            .run(next.sequence, work.projectId, seat.role);
          return `Project ${work.projectId} has a pending ${next.kind}. Call shadowclone_project inbox with your member key. Read and acknowledge the message. Reply in its thread.`;
        })
        .immediate(),
  });
}
