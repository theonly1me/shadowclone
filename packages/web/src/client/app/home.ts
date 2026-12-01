import {
  contextSummary,
  createInput,
  projectIndex,
  projectSnapshot,
  type ContextSummary,
} from "@shadowclone/projects/browser";
import { request } from "../api";
import { bindForm, slot } from "../projectWidgets";
import { escapeHtml } from "./html";
import { planLink, projectLink } from "./route";

type NeedsItem = {
  readonly project: string;
  readonly title: string;
  readonly detail: string;
  readonly link: string;
  readonly action: string;
};

export async function loadSummaries(): Promise<{
  readonly summaries: readonly ContextSummary[];
  readonly root: string;
  readonly decisions: ReadonlyMap<string, number>;
}> {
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
  const decisions = new Map(
    snapshots.map((snapshot) => [
      snapshot.project.id,
      snapshot.decisions.filter((decision) => decision.answer === null).length,
    ]),
  );
  return { summaries, root: index.root, decisions };
}

export function needsItems(options: {
  readonly summaries: readonly ContextSummary[];
  readonly decisions: ReadonlyMap<string, number>;
}): NeedsItem[] {
  return options.summaries.flatMap((summary) => [
    ...summary.plans
      .filter((plan) => plan.openDecisions.length)
      .map((plan) => ({
        project: summary.name,
        title: `${plan.openDecisions.length} ${plan.openDecisions.length === 1 ? "decision" : "decisions"} in ${plan.title}`,
        detail: "The work continues with the recommended answers until you choose.",
        link: planLink({ id: summary.projectId, file: plan.file }),
        action: "Decide",
      })),
    ...((options.decisions.get(summary.projectId) ?? 0) > 0
      ? [
          {
            project: summary.name,
            title: "A session asks you a question",
            detail: "Answer it in the project's sessions.",
            link: projectLink({ id: summary.projectId, view: "sessions" }),
            action: "Answer",
          },
        ]
      : []),
  ]);
}

export function needsMarkup(items: readonly NeedsItem[]): string {
  return items
    .map(
      (item) =>
        `<li class="needs-item"><div><p class="needs-title"><span class="tag">${escapeHtml(item.project)}</span>${escapeHtml(item.title)}</p><p class="muted small">${escapeHtml(item.detail)}</p></div><a class="button" href="${item.link}">${item.action}</a></li>`,
    )
    .join("");
}

function card(options: { readonly summary: ContextSummary; readonly waiting: number }): string {
  const { summary, waiting } = options;
  const latest = summary.handoffs[0];
  const repos = `${summary.remotes.length} ${summary.remotes.length === 1 ? "repo" : "repos"}`;
  return `<li><a class="project-card" href="${projectLink({ id: summary.projectId })}"><span class="project-card-top"><strong>${escapeHtml(summary.name)}</strong>${waiting ? `<span class="badge">${waiting} for you</span>` : ""}</span><span>${escapeHtml(summary.state ?? summary.goal)}</span><span class="muted small">${latest ? `Last handoff: ${escapeHtml(latest.title)}. ` : ""}${repos}.</span></a></li>`;
}

export async function renderHome(): Promise<void> {
  slot("home").hidden = false;
  const { summaries, root, decisions } = await loadSummaries();
  const items = needsItems({ summaries, decisions });
  slot("needs-section").hidden = items.length === 0;
  slot("needs").innerHTML = needsMarkup(items);
  slot("project-list").innerHTML = summaries
    .map((summary) =>
      card({ summary, waiting: items.filter((item) => item.project === summary.name).length }),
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
