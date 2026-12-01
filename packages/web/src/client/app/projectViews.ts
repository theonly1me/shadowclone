import type { ContextSummary, Snapshot } from "@shadowclone/projects/browser";
import { escapeHtml, promptLine } from "./html";
import { planLink, projectLink } from "./route";

const stageNames = ["plan", "build", "verify", "review", "merged"];

function stageLabel(stage: string): string {
  return stageNames.includes(stage) ? `${stage[0]?.toUpperCase() ?? ""}${stage.slice(1)}` : stage;
}

export function pointerMarkup(summary: ContextSummary): string {
  const note = [
    `This repository is part of the shadowclone project "${summary.name}".`,
    `Its shared context is in ${summary.directory}.`,
    "Read project.md first, then only the files that your task needs.",
  ].join("\n");
  return `<section class="card pointer"><h2>How agents find this project</h2><p class="muted">An agent that starts in a linked repository gets this note. It reads the files it needs. Nothing goes into its prompt.</p><pre class="pointer-note">${escapeHtml(note)}</pre><p class="muted small">For an agent without the shadowclone plugin, paste this line:</p>${promptLine(`shadowclone resume ${summary.name}`)}</section>`;
}

export function overviewMarkup(options: {
  readonly summary: ContextSummary;
  readonly snapshot: Snapshot;
  readonly needs: string;
}): string {
  const { summary, snapshot } = options;
  const live = snapshot.seats.filter((seat) => seat.liveId !== null);
  const liveRows = live.length
    ? `<ul class="rows">${live.map((seat) => `<li><a href="${projectLink({ id: summary.projectId, view: "sessions" })}"><span class="live-dot"></span><strong>${seat.engine === "claude" ? "Claude Code" : seat.engine === "codex" ? "Codex" : "IDE agent"}</strong></a><span class="muted">The ${seat.role}. ${escapeHtml(seat.state)}.</span></li>`).join("")}</ul>`
    : `<p class="muted">No live sessions. Open any agent in a linked repository to continue.</p>`;
  const handoffs = summary.handoffs.slice(0, 3);
  const handoffRows = handoffs.length
    ? `<ul class="rows">${handoffs.map((entry) => `<li><strong>${escapeHtml(entry.title)} <span class="muted small">${escapeHtml(entry.modified.slice(0, 10))}</span></strong><span>${escapeHtml(entry.excerpt)}</span></li>`).join("")}</ul>`
    : `<p class="muted">No handoffs yet. Each agent writes one in <code>sessions/</code> when it stops.</p>`;
  return `<div class="project-grid"><div class="main-column">${options.needs ? `<section><h2>Needs you</h2><ul class="needs">${options.needs}</ul></section>` : ""}<section><h2>Live now</h2>${liveRows}</section><section><h2>Latest handoffs</h2>${handoffRows}</section></div><aside class="side-column">${pointerMarkup(summary)}</aside></div>`;
}

export function plansMarkup(summary: ContextSummary): string {
  const rows = summary.plans.length
    ? `<ul class="rows plan-rows">${summary.plans.map((plan) => `<li><a href="${planLink({ id: summary.projectId, file: plan.file })}"><strong>${escapeHtml(plan.title)}</strong></a><span class="muted">${escapeHtml(stageLabel(plan.stage))}. ${escapeHtml(plan.status)}.${plan.openDecisions.length ? ` ${plan.openDecisions.length} ${plan.openDecisions.length === 1 ? "decision waits" : "decisions wait"} for you.` : ""}</span><code class="muted small">${escapeHtml(plan.file)}</code></li>`).join("")}</ul>`
    : `<p class="empty">No plans yet. An agent writes a plan here before a large change.</p>`;
  return `<section><div class="section-head"><h2>Plans</h2></div>${rows}<p class="muted small">To start one, ask any agent:</p>${promptLine(`Plan the next change for ${summary.name} with plan-with-review-page.`)}</section>`;
}

export function knowledgeMarkup(summary: ContextSummary): string {
  const files = summary.files.filter((file) => file.startsWith("files/"));
  const remotes = summary.remotes.length
    ? `<ul class="rows">${summary.remotes.map((remote) => `<li class="remote-row"><code>${escapeHtml(remote)}</code><button class="button-ghost" data-unlink="${escapeHtml(remote)}">Unlink</button></li>`).join("")}</ul>`
    : `<p class="muted">No linked repositories. Sessions in a linked repository get this project.</p>`;
  return `<section><h2>Instructions for every agent</h2><div id="instructions-doc"></div></section><section><h2>Decisions</h2><div id="decisions-doc"></div></section><div class="two-columns"><section><h2>Files</h2>${files.length ? `<ul class="rows">${files.map((file) => `<li><code>${escapeHtml(file)}</code></li>`).join("")}</ul>` : `<p class="muted">Designs, images, and references go in <code>files/</code>.</p>`}</section><section><h2>Linked repos</h2>${remotes}<form id="link-form" class="link-form"><input name="remote" placeholder="github.com/owner/repository" required /><button class="button-outline">Link</button></form><p class="muted small">Or run this in a checkout:</p>${promptLine(`shadowclone project link "${summary.name}"`)}</section></div><p class="muted small">Context folder: <code>${escapeHtml(summary.directory)}</code></p>`;
}
