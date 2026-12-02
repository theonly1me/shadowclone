import {
  contextSummary,
  createInput,
  projectIndex,
  projectSnapshot,
  type ContextSummary,
} from "@shadowclone/projects/browser";
import { z } from "zod";
import { cloneItems } from "../../cloneProtocol";
import { request } from "../api";
import { bindForm, showError, slot } from "../projectWidgets";
import { escapeHtml } from "./html";
import { cloneNeeds, needsMarkup, projectNeeds, suggestionNeeds } from "./needs";
import { projectLink } from "./route";

const answerOutcome = z.object({ kind: z.string(), reason: z.string().optional() });

export async function loadSummaries() {
  const index = await request({ path: "/api/projects", schema: projectIndex });
  const active = index.projects.filter((project) => !project.archived);
  const summaries = await Promise.all(
    active.map((project) =>
      request({
        path: `/api/projects/${project.id}`,
        body: { operation: "overview" },
        schema: contextSummary,
      }),
    ),
  );
  const snapshots = await Promise.all(
    active.map((project) =>
      request({ path: `/api/projects/${project.id}`, schema: projectSnapshot }),
    ),
  );
  const questions = new Map(
    snapshots.map((snapshot) => [
      snapshot.project.id,
      snapshot.decisions.filter((decision) => decision.answer === null).length,
    ]),
  );
  return { summaries, root: index.root, questions, suggestions: index.suggestions };
}

function card(options: { readonly summary: ContextSummary; readonly waiting: number }): string {
  const { summary, waiting } = options;
  const latest = summary.handoffs[0];
  const repos = `${summary.remotes.length} ${summary.remotes.length === 1 ? "repo" : "repos"}`;
  return `<li><a class="project-card" href="${projectLink({ id: summary.projectId })}"><span class="project-card-top"><strong>${escapeHtml(summary.name)}</strong>${waiting ? `<span class="badge">${waiting} for you</span>` : ""}</span><span>${escapeHtml(summary.state ?? summary.goal)}</span><span class="muted small">${latest ? `Last handoff: ${escapeHtml(latest.title)}. ` : ""}${repos}.</span></a></li>`;
}

const bound = new WeakSet<HTMLElement>();

function bindQueue(): void {
  const queue = slot("needs");
  if (bound.has(queue)) return;
  bound.add(queue);
  queue.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("button");
    if (!(button instanceof HTMLButtonElement)) return;
    const { clone, question, answerText, suggestLink, suggestDismiss } = button.dataset;
    button.disabled = true;
    const done = () => {
      renderHome().catch(showError);
    };
    if (clone && question && answerText) {
      request({
        path: "/api/clones/answer",
        body: { id: clone, question, text: answerText },
        schema: answerOutcome,
      })
        .then((outcome) => {
          if (outcome.kind !== "sent")
            return showError(new Error(outcome.reason ?? "The clone did not take the answer."));
          sessionStorage.setItem(`answered-${clone}-${question}`, answerText);
          done();
        })
        .catch(showError);
      return;
    }
    if (suggestDismiss) {
      request({
        path: "/api/projects",
        body: { operation: "dismissSuggestion", remote: suggestDismiss },
        schema: z.unknown(),
      })
        .then(done)
        .catch(showError);
      return;
    }
    const select = button.parentElement?.querySelector("select");
    if (suggestLink && select instanceof HTMLSelectElement)
      request({
        path: `/api/projects/${encodeURIComponent(select.value)}`,
        body: { operation: "link", remote: suggestLink },
        schema: z.unknown(),
      })
        .then(done)
        .catch(showError);
  });
}

export async function renderHome(): Promise<void> {
  slot("home").hidden = false;
  const [{ summaries, root, questions, suggestions }, clones] = await Promise.all([
    loadSummaries(),
    request({ path: "/api/clones", schema: cloneItems }).catch(() => ({ items: [] })),
  ]);
  const projectItems = summaries.flatMap((summary) =>
    projectNeeds({ summary, openQuestions: questions.get(summary.projectId) ?? 0 }),
  );
  const waiting = clones.items.filter(
    (item) =>
      item.kind !== "question" ||
      !sessionStorage.getItem(`answered-${item.id}-${item.question.id}`),
  );
  const items = [
    ...projectItems,
    ...cloneNeeds(waiting),
    ...suggestionNeeds({ remotes: suggestions, projects: summaries }),
  ];
  slot("needs-section").hidden = items.length === 0;
  slot("needs").innerHTML = needsMarkup(items);
  bindQueue();
  slot("project-list").innerHTML = summaries
    .map((summary) =>
      card({
        summary,
        waiting: projectItems.filter((item) => item.project === summary.name).length,
      }),
    )
    .join("");
  const rootField = slot("root");
  if (rootField instanceof HTMLInputElement && !rootField.value) rootField.value = root;
  if (!summaries.length) slot("new-project").setAttribute("open", "");
  bindForm({
    id: "create",
    submit: async (data) => {
      const input = createInput.parse({
        ...Object.fromEntries(data),
        allowStart: data.has("allowStart"),
      });
      const view = await request({ path: "/api/projects", body: input, schema: projectSnapshot });
      location.assign(projectLink({ id: view.project.id }));
    },
  });
}
