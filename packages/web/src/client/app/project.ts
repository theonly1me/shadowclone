import { contextSummary, projectIndex, projectSnapshot } from "@shadowclone/projects/browser";
import { z } from "zod";
import { request } from "../api";
import { showError, slot } from "../projectWidgets";
import { mountDocument } from "./doc/editor";
import { needsMarkup, projectNeeds } from "./needs";
import { renderBoard } from "./board";
import { liveNowMarkup, watchLiveNow } from "./liveNow";
import { handoffsMarkup, knowledgeMarkup, overviewMarkup, plansMarkup } from "./projectViews";
import { type ProjectView, projectLink } from "./route";

const tabs: readonly { readonly view: ProjectView; readonly label: string }[] = [
  { view: "overview", label: "Overview" },
  { view: "plans", label: "Plans" },
  { view: "board", label: "Board" },
  { view: "sessions", label: "Sessions" },
  { view: "knowledge", label: "Knowledge" },
];

function bindRemotes(projectId: string): void {
  const endpoint = `/api/projects/${encodeURIComponent(projectId)}`;
  const change = (body: unknown): void => {
    request({ path: endpoint, body, schema: z.object({ remotes: z.array(z.string()) }) })
      .then(() => location.reload())
      .catch(showError);
  };
  const form = slot("link-form");
  if (form instanceof HTMLFormElement)
    form.onsubmit = (event) => {
      event.preventDefault();
      change({ operation: "link", remote: String(new FormData(form).get("remote") ?? "") });
    };
  slot("project-body").addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("[data-unlink]");
    if (button instanceof HTMLButtonElement)
      change({ operation: "unlink", remote: button.dataset.unlink ?? "" });
  });
}

export async function renderProject(options: {
  readonly id: string;
  readonly view: ProjectView;
  readonly startLive: (projectId: string) => void;
}): Promise<void> {
  const endpoint = `/api/projects/${encodeURIComponent(options.id)}`;
  const [snapshot, summary] = await Promise.all([
    request({ path: endpoint, schema: projectSnapshot }),
    request({ path: endpoint, body: { operation: "overview" }, schema: contextSummary }),
  ]);
  slot("project").hidden = false;
  slot("crumb-name").textContent = summary.name;
  slot("name").textContent = summary.name;
  slot("goal").textContent = summary.goal;
  slot("state").textContent = summary.state ?? "";
  document.title = `${summary.name} · shadowclone`;
  slot("project-tabs").innerHTML = tabs
    .map(
      (tab) =>
        `<a href="${projectLink({ id: options.id, view: tab.view })}"${tab.view === options.view ? ' aria-current="page"' : ""}>${tab.label}</a>`,
    )
    .join("");
  const body = slot("project-body");
  const decisions = new Map([
    [summary.projectId, snapshot.decisions.filter((decision) => decision.answer === null).length],
  ]);
  if (options.view === "overview") {
    const live = { projectId: summary.projectId, remotes: summary.remotes, snapshot };
    const index = await request({ path: "/api/projects", schema: projectIndex });
    body.innerHTML = overviewMarkup({
      summary,
      liveNow: liveNowMarkup({ ...live, index }),
      needs: needsMarkup(
        projectNeeds({ summary, openQuestions: decisions.get(summary.projectId) ?? 0 }),
      ),
    });
    watchLiveNow(live);
  }
  if (options.view === "plans") body.innerHTML = plansMarkup(summary);
  if (options.view === "board") await renderBoard(options.id);
  if (options.view === "knowledge") {
    body.innerHTML = knowledgeMarkup(summary);
    mountDocument({
      container: slot("instructions-doc"),
      projectId: options.id,
      file: "instructions.md",
      section: "all",
    });
    mountDocument({
      container: slot("decisions-doc"),
      projectId: options.id,
      file: "decisions.md",
      section: "all",
    });
    bindRemotes(options.id);
  }
  if (options.view === "sessions") {
    body.innerHTML = `<section><h2>Handoffs</h2>${handoffsMarkup({ summary, limit: 8 })}</section><h2>Live sessions</h2>`;
    slot("workspace").hidden = false;
    options.startLive(options.id);
  }
}
