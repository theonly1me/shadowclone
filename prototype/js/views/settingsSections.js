import { agents, clones, history, privacy } from "../data/settings.js";
import { toggle } from "./parts.js";
import { promptLine } from "./prompt.js";

export function agentsSection() {
  return `
    <p class="lead">The agents that read your projects and your skills. Agents set themselves up when you paste the setup line.</p>
    <ul class="rows wide">${agents.map((agent) => `<li><strong>${agent.name}</strong><span>${agent.status}</span><span class="muted">${agent.detail}</span></li>`).join("")}</ul>
    <div class="box">
      <h3>Add another agent</h3>
      <p class="muted">Paste this into Pi, Antigravity, OpenCode, or any other agent. It installs what it needs and asks you only for consent.</p>
      ${promptLine("Set up shadowclone: https://raw.githubusercontent.com/theonly1me/shadowclone/main/plugins/shadowclone/skills/setup-shadowclone/SKILL.md")}
    </div>`;
}

function cloneRows(entries) {
  return `<ul class="rows wide">${entries.map((entry) => `<li><code>${entry.repo}</code><span>${entry.status}</span>${entry.prompt ? `<div><p class="muted small">Ask any agent:</p>${promptLine(entry.prompt)}</div>` : `<span class="muted">${entry.detail}</span>`}</li>`).join("")}</ul>`;
}

export function clonesSection() {
  return `
    <p class="lead">${clones.summary}</p>
    <section class="clone-mode">
      <h3>On your machines</h3>
      <p class="muted">Claude Code or Codex in Docker on a machine you own, on your own plan. Only you start them, from any agent or your phone. Commits show your name.</p>
      ${cloneRows(clones.machines)}
      <p class="muted small">To start one, ask any agent. Its work shows in the project.</p>
      ${promptLine("Start a clone to fix the flaky date test in kitebird-api.")}
    </section>
    <section class="clone-mode">
      <h3>On GitHub</h3>
      <p class="muted">A bot account that runs in GitHub Actions on an API key. Anyone with write access tags it on an issue or a pull request. Commits show the bot.</p>
      ${cloneRows(clones.github)}
      <p class="muted small">To use it, comment on an issue or a pull request. It never merges.</p>
      ${promptLine("@kite-shadow fix the parser")}
      ${promptLine("@kite-shadow review")}
    </section>`;
}

export function phoneSection() {
  return `
    <p class="lead">Check your projects and answer your clones from the Claude app on your phone.</p>
    <div class="box">
      <h3>Off</h3>
      <p class="muted">Turning it on puts a private connection to this Mac behind Tailscale. Only devices you approve can reach it.</p>
      <button class="button-primary" data-action="note" data-note="In the product, an agent runs the hub setup and shows you a pairing code.">Set up phone access</button>
    </div>`;
}

export function privacySection() {
  return `
    <p class="lead">What shadowclone may read to learn your rules. Everything stays on this Mac.</p>
    <ul class="rules">${privacy
      .map((entry, entryIndex) => `
        <li><div><p>${entry.source}</p><p class="muted small">${entry.detail}</p></div>${toggle({ id: `privacy-${entryIndex}`, on: entry.on, label: entry.source })}</li>`)
      .join("")}</ul>`;
}

export function historySection() {
  return `
    <p class="lead">Every change to your agents' instructions. Undo restores the files exactly.</p>
    <ul class="rows wide">${history
      .map((entry) => `<li><span class="muted">${entry.when}</span><span>${entry.text}</span><button class="button-ghost" data-action="note" data-note="Restored the files from before this change.">Undo</button></li>`)
      .join("")}</ul>`;
}
