import path from "node:path";
import { reconcileProjectPair, livePaths, type LiveRecord } from "@shadowclone/live";
import type { Role, Seat } from "./browser";
import { withWorkspace, type Workspace } from "./database";
import { requireActive, requireLive, type ProjectContext } from "./service";
import { disconnect } from "./membership";

type Bind = { role: Role; record: LiveRecord };
function bind(options: {
  work: Workspace;
  bindings: Bind[];
  pairs: readonly (readonly string[])[];
}) {
  const { work, bindings, pairs } = options;
  requireActive(work);
  for (const { record, role } of bindings) {
    work.db
      .query("DELETE FROM seats WHERE projectId=? AND liveId=? AND folder IS NOT NULL AND role NOT IN ('lead','worker')")
      .run(work.projectId, record.id);
    const joined = work.db
      .query<{ role: Role }, [string, string, Role]>(
        "SELECT role FROM seats WHERE projectId=? AND liveId=? AND folder IS NOT NULL AND role!=?",
      )
      .get(work.projectId, record.id, role);
    if (joined) disconnect({ work, role: joined.role });
  }
  const seats = work.db
    .query<Seat, [string]>("SELECT * FROM seats WHERE projectId=?")
    .all(work.projectId);
  const selected = seats
    .filter((seat) => seat.role === "lead" || seat.role === "worker")
    .map((seat) => bindings.find((b) => b.role === seat.role)?.record.id ?? seat.liveId);
  const chosen = bindings.map((b) => b.record.id);
  if (new Set(chosen).size !== chosen.length || (selected[0] && selected[0] === selected[1]))
    throw new Error("Choose two different sessions.");
  if (
    pairs.some(
      (pair) =>
        pair.some((id) => selected.includes(id)) && !pair.every((id) => selected.includes(id)),
    )
  )
    throw new Error(
      "This session belongs to another live pair. Attach both members together or end that pair first.",
    );
  for (const { role, record } of bindings) {
    const seat = seats.find((s) => s.role === role);
    if (seat?.engine !== record.engine) throw new Error("Choose a session of the selected engine.");
    if (seat.liveId === record.id && seat.state !== "disconnected") continue;
    if (seat.state !== "empty")
      throw new Error("Detach the previous session before attaching another.");
    if (work.db.query("SELECT 1 FROM seats WHERE liveId=?").get(record.id))
      throw new Error("This session already has a project role.");
    work.db
      .query(
        "UPDATE seats SET generation=generation+1,liveId=?,started=?,state='attached' WHERE projectId=? AND role=?",
      )
      .run(record.id, record.startedAt, work.projectId, role);
  }
}
export async function synchronizePair(options: ProjectContext & { id: string; bindings?: Bind[] }) {
  const home = path.dirname(path.dirname(options.directory));
  await reconcileProjectPair({
    paths: livePaths(home),
    project: options.id,
    enabled: options.live.enabled,
    sessions: (pairs) =>
      withWorkspace({
        ...options,
        run: (work) =>
          work.db
            .transaction(() => {
              if (options.bindings) bind({ work, bindings: options.bindings, pairs });
              return work.db
                .query<{ liveId: string }, [string]>(
                  "SELECT liveId FROM seats WHERE projectId=? AND role IN ('lead','worker') AND liveId IS NOT NULL AND state!='disconnected' ORDER BY role",
                )
                .all(work.projectId)
                .map((s) => s.liveId);
            })
            .immediate(),
      }),
  });
}
export async function attachSessions(
  options: ProjectContext & { id: string; selection: { role: Role; liveId: string }[] },
) {
  await requireLive(options);
  const records = await options.live.list();
  const bindings = options.selection.map((selection) => {
    const record = records.find((s) => s.id === selection.liveId && s.state !== "ended");
    if (!record) throw new Error("Choose an active local session.");
    return { record, role: selection.role };
  });
  await synchronizePair({ ...options, bindings });
  return {
    state: "attached",
    next: "Send a message in each native session from the project directory to join.",
  };
}
