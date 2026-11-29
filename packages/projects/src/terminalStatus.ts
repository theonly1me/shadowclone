import type { Role } from "./browser";
import type { Workspace } from "./database";

export function reconcileTerminals(work: Workspace): void {
  const seats = work.db
    .query<{ role: Role; terminal: string; generation: number; state: string }, [string, number]>(
      "SELECT role,terminal,generation,state FROM seats WHERE projectId=? AND terminal IS NOT NULL AND state IN ('starting','attached','invited','connected') AND reservedAt<?",
    )
    .all(work.projectId, Date.now() - 30_000);
  if (!seats.length) return;
  const tmux = Bun.which("tmux");
  if (!tmux) return;
  for (const seat of seats) {
    if (!/^shadowclone-[a-f0-9]{16}$/.test(seat.terminal)) continue;
    const result = Bun.spawnSync([tmux, "has-session", "-t", "=" + seat.terminal], {
      timeout: 750,
    });
    if (result.exitCode !== 1) continue;
    const detail = result.stderr.toString();
    if (!/can't find session|no server running|No such file or directory/.test(detail)) continue;
    work.db
      .query(
        "UPDATE seats SET state=?,member=NULL,invitation=NULL,expires=NULL,nonce=NULL WHERE projectId=? AND role=? AND generation=? AND state=?",
      )
      .run(
        seat.state === "starting" ? "launch failed" : "disconnected",
        work.projectId,
        seat.role,
        seat.generation,
        seat.state,
      );
  }
}
