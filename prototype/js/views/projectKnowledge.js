import { instructionsDoc } from "../data/planDoc.js";
import { remotes } from "../data/live.js";
import { knowledge } from "../data/projects.js";
import { markdownDocument } from "./doc.js";

export function plansView(project) {
  const plans = knowledge[project.id]?.plans ?? [];
  const rows = plans.length
    ? `<ul class="rows plan-rows">${plans
        .map((plan) => (plan.id ? `<li><a href="#/plan/kitebird/you"><strong>${plan.title}</strong></a><span class="muted">${plan.status}</span><code class="muted small">plans/${plan.id}.md</code></li>` : `<li><strong>${plan.title}</strong><span class="muted">${plan.status}</span></li>`))
        .join("")}</ul>`
    : `<p class="empty">No plans yet. Agents add a plan here before a large change.</p>`;
  return `
    <section>
      <div class="section-head"><h2>Plans</h2><button class="button-outline" data-action="copy-text" data-text="Plan signed webhooks for Kitebird." data-toast="Copied the prompt. Paste it into any agent, and it writes the plan here.">New plan</button></div>
      ${rows}
    </section>`;
}

export function knowledgeView(project) {
  const projectKnowledge = knowledge[project.id];
  const instructions =
    project.id === "kitebird"
      ? markdownDocument({ docId: "instructions", path: instructionsDoc.path, lastEdit: instructionsDoc.lastEdit })
      : `<p class="empty">No instructions yet. Agents add them as the project grows, and you can edit them.</p>`;
  const decisions = projectKnowledge
    ? `<ul class="rows">${projectKnowledge.decisions.map((entry) => `<li><strong>${entry.text}</strong><span class="muted">${entry.date}. ${entry.why}</span></li>`).join("")}</ul>`
    : `<p class="muted">None yet.</p>`;
  const files = projectKnowledge
    ? `<ul class="rows">${projectKnowledge.files.map((file) => `<li><code>${file.name}</code><span class="muted">${file.note}</span></li>`).join("")}</ul>`
    : `<p class="muted">None yet.</p>`;
  return `
    <section><h2>Instructions for every agent</h2>${instructions}</section>
    <div class="two-columns">
      <section><h2>Decisions</h2>${decisions}</section>
      <section><h2>Files</h2>${files}</section>
    </div>
    <section>
      <div class="section-head"><h2>Linked repos</h2><button class="button-outline" data-action="copy-text" data-text="Link this repo to ${project.name}." data-toast="Copied the prompt. Paste it into an agent in the repo that you want to link.">Link a repo</button></div>
      <ul class="rows">${(remotes[project.id] ?? []).map((remote) => `<li><code>${remote}</code><span class="muted">A session in any checkout of this repo is ${project.name} work.</span></li>`).join("")}</ul>
    </section>`;
}
