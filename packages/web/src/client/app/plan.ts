import { contextSummary } from "@shadowclone/projects/browser";
import { request } from "../api";
import { slot } from "../projectWidgets";
import { parseDecision } from "./doc/blocks";
import { mountDocument } from "./doc/editor";
import { fence, splitBlocks } from "./doc/markdown";
import { escapeHtml } from "./html";
import { planLink, projectLink } from "./route";

const stages = ["plan", "build", "verify", "review", "merged"];

function stageLine(stage: string): string {
  const current = stages.indexOf(stage);
  if (current < 0) return "";
  const steps = stages
    .map(
      (name, index) =>
        `<li class="${index === current ? "is-current" : index < current ? "is-done" : ""}"><span class="dot"></span>${name[0]?.toUpperCase() ?? ""}${name.slice(1)}</li>`,
    )
    .join("");
  return `<div class="stage-line"><ol class="stages">${steps}</ol><span class="muted small">Agents move the plan forward as the work moves.</span></div>`;
}

function waitingText(count: number): string {
  if (!count)
    return `<span class="muted">You answered every decision. The agents build from your answers.</span>`;
  return `<span class="dot"></span>${count} ${count === 1 ? "decision waits" : "decisions wait"} for you below. Until you answer, the work uses the recommended option.`;
}

function openDecisionCount(text: string): number {
  return splitBlocks(text)
    .map(fence)
    .filter((code) => code?.kind === "decision")
    .filter((code) => code && !parseDecision(code).chosen).length;
}

export async function renderPlan(options: {
  readonly id: string;
  readonly file: string;
  readonly tab: "you" | "agent";
}): Promise<void> {
  const summary = await request({
    path: `/api/projects/${encodeURIComponent(options.id)}`,
    body: { operation: "overview" },
    schema: contextSummary,
  });
  const plan = summary.plans.find((entry) => entry.file === options.file);
  const section = slot("plan");
  section.hidden = false;
  document.title = `${plan?.title ?? options.file} · shadowclone`;
  const tab = (name: "you" | "agent", label: string) =>
    `<a href="${planLink({ id: options.id, file: options.file, tab: name })}"${options.tab === name ? ' aria-current="page"' : ""}>${label}</a>`;
  const lead =
    options.tab === "agent"
      ? `<p class="muted">What the next agent needs to continue: the changes for each file, the files already read, and the commands that ran.</p>`
      : `<p id="plan-waiting" class="waiting-line">${waitingText(plan?.openDecisions.length ?? 0)}</p>`;
  section.innerHTML = `<p class="crumb"><a href="/projects">Projects</a> / <a href="${projectLink({ id: options.id, view: "plans" })}">${escapeHtml(summary.name)}</a> / Plan</p><div class="intro"><h1>${escapeHtml(plan?.title ?? options.file)}</h1>${stageLine(plan?.stage ?? "")}</div><nav class="tabs">${tab("you", "For you")}${tab("agent", "For the next agent")}</nav>${lead}<div id="plan-doc"></div><p class="muted small">Click any part to edit it as Markdown. Both tabs are one file, so every agent reads what you see.</p>`;
  mountDocument({
    container: slot("plan-doc"),
    projectId: options.id,
    file: options.file,
    section: options.tab,
    onSaved: (text) => {
      const banner = document.getElementById("plan-waiting");
      if (banner) banner.innerHTML = waitingText(openDecisionCount(text));
    },
  });
}
