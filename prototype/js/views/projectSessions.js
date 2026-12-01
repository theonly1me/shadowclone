import { live } from "../data/live.js";
import { sessions } from "../data/projects.js";
import { escapeHtml } from "../markdown.js";
import { composer } from "../state.js";

function liveCard(session) {
  return `
    <li class="live-card">
      <p class="live-top"><span class="live-dot"></span><strong>${session.agent}</strong><span class="tag">${session.role}</span></p>
      <p>${session.task}</p>
      <p class="muted small">${session.where}, <code>${session.repo}</code>. ${session.status}.</p>
    </li>`;
}

function message(entry) {
  const mine = entry.from === "You";
  return `
    <li class="message${mine ? " is-mine" : ""}">
      <p class="message-meta"><strong>${entry.from}</strong> to ${entry.to} <span class="muted">${entry.when}</span></p>
      <p>${escapeHtml(entry.text)}</p>
    </li>`;
}

function composerBox(projectLive) {
  const names = [...projectLive.sessions.map((session) => session.agent), ...(projectLive.sessions.length > 1 ? ["Everyone"] : [])];
  const recipient = composer.recipient && names.includes(composer.recipient) ? composer.recipient : names[0];
  const chips = names
    .map((name) => `<button class="chip${name === recipient ? " is-active" : ""}" data-action="pick-recipient" data-name="${name}" aria-pressed="${name === recipient}">${name}</button>`)
    .join("");
  return `
    <div class="composer">
      <div class="composer-to"><span class="muted small">To</span>${chips}</div>
      <textarea data-composer rows="2" placeholder="Send a task or a note. The session reads it at its next step."></textarea>
      <div class="button-row"><button class="button-primary" data-action="send-message" data-name="${recipient}">Send</button></div>
    </div>`;
}

function pastSession(entry) {
  return `
    <li>
      <details class="handoff">
        <summary><strong>${entry.agent}</strong> <span class="muted">${entry.where}, ${entry.when}</span>${entry.plan ? `<span class="tag">${entry.plan}</span>` : ""}</summary>
        <p>${entry.text}</p>
        <p class="muted small">Handoff file: <code>sessions/${entry.when.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}-${entry.agent.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}.md</code></p>
      </details>
    </li>`;
}

export function sessionsView(project) {
  const projectLive = live[project.id] ?? { sessions: [], messages: [] };
  const liveBlock = projectLive.sessions.length
    ? `<ul class="live-list">${projectLive.sessions.map(liveCard).join("")}</ul>
       <section class="box thread">
         <h3>Project thread</h3>
         <ul class="messages">${projectLive.messages.map(message).join("")}</ul>
         ${composerBox(projectLive)}
       </section>`
    : `<p class="empty">No live sessions. Open any agent in a linked repo, and it joins this project.</p>`;
  return `
    <section><h2>Live now</h2>${liveBlock}</section>
    <section>
      <h2>Earlier sessions</h2>
      <p class="muted small">Every session leaves a short handoff, so the next agent starts where this one stopped.</p>
      <ul class="past-list">${(sessions[project.id] ?? []).map(pastSession).join("")}</ul>
    </section>`;
}
