import { contextHome, live } from "../data/live.js";
import { projects, sessions } from "../data/projects.js";
import { openItemsFor } from "../state.js";
import { needsYouItem, shell } from "./parts.js";
import { promptLine } from "./prompt.js";
import { knowledgeView, plansView } from "./projectKnowledge.js";
import { sessionsView } from "./projectSessions.js";

const views = [
  { id: "overview", label: "Overview" },
  { id: "plans", label: "Plans" },
  { id: "sessions", label: "Sessions" },
  { id: "knowledge", label: "Knowledge" },
];

function pointerBox(project) {
  const path = `${contextHome}/${project.id}`;
  return `
    <section class="box pointer">
      <h2>How agents find this project</h2>
      <p class="muted">When an agent starts in a linked repo, it gets this note. It reads the files it needs. Nothing is pasted into its prompt.</p>
      <pre class="pointer-note">This repo is part of the ${project.name} project.
Its context is in ${path}.
Read project.md first, then the files your task needs.</pre>
      <p class="muted small">For an agent without the shadowclone plugin, paste this line:</p>
      ${promptLine(`shadowclone resume ${project.id}`)}
    </section>`;
}

function overviewView(project) {
  const waiting = openItemsFor(project.id);
  const liveSessions = live[project.id]?.sessions ?? [];
  const recent = (sessions[project.id] ?? []).slice(0, 2);
  return `
    <div class="project-grid">
      <div class="main-column">
        ${waiting.length ? `<section><h2>Needs you</h2><ul class="needs">${waiting.map((item) => needsYouItem(item, { showProject: false })).join("")}</ul></section>` : ""}
        <section>
          <h2>Live now</h2>
          ${liveSessions.length ? `<ul class="rows">${liveSessions.map((session) => `<li><a href="#/project/${project.id}/sessions"><span class="live-dot"></span><strong>${session.agent}</strong></a><span class="muted">${session.task}. ${session.status}.</span></li>`).join("")}</ul>` : `<p class="muted">No live sessions.</p>`}
        </section>
        <section>
          <h2>Latest handoffs</h2>
          <ul class="rows">${recent.map((entry) => `<li><strong>${entry.agent} <span class="muted">${entry.when}</span></strong><span>${entry.text}</span></li>`).join("")}</ul>
        </section>
      </div>
      <aside class="side-column">${pointerBox(project)}</aside>
    </div>`;
}

export function renderProject({ projectId, view }) {
  const project = projects.find((candidate) => candidate.id === projectId) ?? projects[0];
  const current = views.find((entry) => entry.id === view) ?? views[0];
  const tabs = views.map((entry) => `<a href="#/project/${project.id}/${entry.id}"${entry.id === current.id ? ' aria-current="page"' : ""}>${entry.label}</a>`).join("");
  const bodies = { overview: overviewView, plans: plansView, sessions: sessionsView, knowledge: knowledgeView };
  return shell({
    section: "projects",
    body: `
      <p class="crumb"><a href="#/">Projects</a> / ${project.name}</p>
      <section class="intro">
        <h1>${project.name}</h1>
        <p>${project.goal}</p>
        <p class="state">${project.state} <span class="muted">${project.checked}.</span></p>
      </section>
      <nav class="tabs">${tabs}</nav>
      ${bodies[current.id](project)}`,
  });
}
