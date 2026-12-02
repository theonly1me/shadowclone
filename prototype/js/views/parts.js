import { openItems } from "../state.js";

export function shell({ section, body }) {
  const count = openItems().length;
  const link = (name, label, href) => `<a href="${href}"${section === name ? ' aria-current="page"' : ""}>${label}</a>`;
  return `
    <header class="bar">
      <a class="logo" href="#/"><img src="favicon.svg" alt="" />shadowclone</a>
      <nav class="bar-nav">
        ${link("projects", count ? `Projects <span class="count">${count}</span>` : "Projects", "#/")}
        ${link("skills", "Skills", "/skills/")}
        ${link("settings", "Settings", "#/settings/agents")}
      </nav>
    </header>
    <main class="page">${body}</main>`;
}

export function needsYouItem(item, { showProject }) {
  const projectLine = showProject && item.project ? `<span class="tag">${item.projectName}</span>` : "";
  const settingsLine = !item.project ? `<span class="tag">Skills</span>` : "";
  return `
    <li class="needs-item">
      <div class="needs-text">
        <p class="needs-title">${projectLine}${settingsLine}${item.title}</p>
        <p class="muted">${item.detail}</p>
      </div>
      <div class="needs-actions">${needsActions(item)}</div>
    </li>`;
}

function needsActions(item) {
  if (item.kind === "question") {
    return item.answers.map((answer) => `<button class="button-outline" data-action="answer-question" data-item="${item.id}" data-answer="${answer}">${answer}</button>`).join("");
  }
  if (item.kind === "review") {
    return `<button data-action="note" data-note="In the product, this opens PR #48 with the guided review.">Review PR #48</button>`;
  }
  return `<a class="button" href="${item.open}">${item.kind === "rule" ? "Review skill" : "Decide"}</a>`;
}

export function toggle({ id, on, label }) {
  return `<button class="switch" role="switch" aria-checked="${on}" aria-label="${label}" data-action="toggle-rule" data-rule="${id}"><span></span></button>`;
}
