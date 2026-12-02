import { projects, sessions } from "../data/projects.js";
import { openItems, openItemsFor } from "../state.js";
import { constellation } from "./constellation.js";
import { needsYouItem, shell } from "./parts.js";

function withProjectName(item) {
  const project = projects.find((candidate) => candidate.id === item.project);
  return { ...item, projectName: project ? project.name : "" };
}

function projectCard(project) {
  const waiting = openItemsFor(project.id).length;
  return `
    <li>
      <a class="project-card" href="#/project/${project.id}">
        ${constellation({ name: project.name, starCount: Math.max((sessions[project.id] ?? []).length + 2, 4) })}
        <span class="project-card-top"><strong class="project-card-name">${project.name}</strong>${waiting ? `<span class="count">${waiting} for you</span>` : ""}</span>
        <span>${project.state}</span>
        <span class="muted small">Last: ${project.lastActivity}. ${project.repos.length} ${project.repos.length === 1 ? "repo" : "repos"}.</span>
      </a>
    </li>`;
}

export function renderHome() {
  const items = openItems().map(withProjectName);
  const queue = items.length
    ? `<ul class="needs">${items.map((item) => needsYouItem(item, { showProject: true })).join("")}</ul>`
    : `<p class="empty">Nothing needs you. Your agents keep working on the plans you approved.</p>`;
  return shell({
    section: "projects",
    body: `
      <section class="intro">
        <h1>Your projects</h1>
        <p class="muted">Every agent you use reads these projects and writes back to them. One lead and any number of Claude Code, Codex, and Cursor agents work at the same time, and nothing is lost.</p>
      </section>
      <section>
        <h2>Needs you <span class="muted">(${items.length})</span></h2>
        ${queue}
      </section>
      <section>
        <div class="section-head">
          <h2>Projects</h2>
          <button class="button-outline" data-action="copy-text" data-text="Start a shadowclone project for this repo." data-toast="Copied the prompt. Paste it into any agent in the repo, and it writes the project brief.">New project</button>
        </div>
        <ul class="project-list">${projects.map(projectCard).join("")}</ul>
      </section>`,
  });
}
