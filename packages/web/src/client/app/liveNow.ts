import { projectIndex, type Snapshot } from "@shadowclone/projects/browser";
import type { z } from "zod";
import { request } from "../api";
import { escapeHtml, promptLine } from "./html";
import { memberLabel } from "../memberLabel";
import { liveSessionsFor } from "./liveMatch";
import { projectLink } from "./route";

type Index = z.infer<typeof projectIndex>;

const refreshMilliseconds = 5000;

function engineName(engine: string): string {
  if (engine === "claude") return "Claude Code";
  if (engine === "codex") return "Codex";
  return "IDE agent";
}

export function liveNowMarkup(options: {
  readonly projectId: string;
  readonly remotes: readonly string[];
  readonly snapshot: Snapshot;
  readonly index: Index;
}): string {
  const seats = options.snapshot.seats.filter(
    (seat) => seat.liveId !== null || (seat.engine === "mcp" && seat.state === "connected"),
  );
  const seated = new Set(seats.map((seat) => seat.liveId));
  const sessions = liveSessionsFor({ remotes: options.remotes, sessions: options.index.sessions }).filter(
    (session) => !seated.has(session.id),
  );
  const link = projectLink({ id: options.projectId, view: "sessions" });
  const rows = [
    ...seats.map(
      (seat) =>
        `<li><a href="${link}"><span class="live-dot"></span><strong>${engineName(seat.engine)}</strong></a><span class="muted">${memberLabel(seat.role)}. ${escapeHtml(seat.state)}.</span></li>`,
    ),
    ...sessions.map(
      (session) =>
        `<li><span><span class="live-dot"></span><strong>${engineName(session.engine)}</strong></span><span class="muted">${escapeHtml(session.folder)}${session.branch ? ` on ${escapeHtml(session.branch)}` : ""}. ${escapeHtml(session.state)}.</span></li>`,
    ),
  ];
  if (rows.length) return `<ul class="rows">${rows.join("")}</ul>`;
  if (!options.index.enabled)
    return `<p class="muted">Live sessions are off. Turn them on, then restart your agent sessions.</p>${promptLine("shadowclone live enable")}`;
  return `<p class="muted">No live sessions. Open any agent in a linked repository to continue.</p>`;
}

export function watchLiveNow(options: {
  readonly projectId: string;
  readonly remotes: readonly string[];
  readonly snapshot: Snapshot;
}): void {
  const timer = setInterval(() => {
    const target = document.getElementById("live-now");
    if (!target) return clearInterval(timer);
    request({ path: "/api/projects", schema: projectIndex })
      .then((index) => {
        const markup = liveNowMarkup({ ...options, index });
        if (target.innerHTML !== markup) target.innerHTML = markup;
      })
      .catch(() => clearInterval(timer));
  }, refreshMilliseconds);
}
