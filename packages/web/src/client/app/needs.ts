import type { ContextSummary } from "@shadowclone/projects/browser";
import type { CloneItem } from "../../cloneProtocol";
import { escapeHtml } from "./html";
import { planLink, projectLink } from "./route";

export type NeedsItem = {
  readonly project: string;
  readonly title: string;
  readonly detail: string;
  readonly actions: string;
};

function linkAction(options: {
  readonly href: string;
  readonly label: string;
  readonly external?: boolean;
}): string {
  return `<a class="button" href="${escapeHtml(options.href)}"${options.external ? ' target="_blank" rel="noreferrer"' : ""}>${escapeHtml(options.label)}</a>`;
}

export function projectNeeds(options: {
  readonly summary: ContextSummary;
  readonly openQuestions: number;
}): NeedsItem[] {
  const { summary } = options;
  const plans = summary.plans
    .filter((plan) => plan.openDecisions.length)
    .map((plan) => ({
      project: summary.name,
      title: `${plan.openDecisions.length} ${plan.openDecisions.length === 1 ? "decision" : "decisions"} in ${plan.title}`,
      detail: "The work continues with the recommended answers until you choose.",
      actions: linkAction({
        href: planLink({ id: summary.projectId, file: plan.file }),
        label: "Decide",
      }),
    }));
  const questions = options.openQuestions
    ? [
        {
          project: summary.name,
          title: "A session asks you a question",
          detail: "Answer it in the project's sessions.",
          actions: linkAction({
            href: projectLink({ id: summary.projectId, view: "sessions" }),
            label: "Answer",
          }),
        },
      ]
    : [];
  return [...plans, ...questions];
}

export function cloneNeeds(items: readonly CloneItem[]): NeedsItem[] {
  return items.map((item) => {
    if (item.kind === "pull")
      return {
        project: item.repository,
        title: `Your clone opened PR #${item.pull}`,
        detail: item.task,
        actions: linkAction({ href: item.url, label: `Review PR #${item.pull}`, external: true }),
      };
    const answers = item.question.options.length
      ? item.question.options
      : item.question.recommended
        ? [item.question.recommended]
        : [];
    return {
      project: item.repository,
      title: `Your clone asks: ${item.question.text}`,
      detail: item.task,
      actions: answers
        .map(
          (answer) =>
            `<button class="button-outline" data-clone="${escapeHtml(item.id)}" data-question="${escapeHtml(item.question.id)}" data-answer-text="${escapeHtml(answer)}">${escapeHtml(answer)}</button>`,
        )
        .join(""),
    };
  });
}

export function suggestionNeeds(options: {
  readonly remotes: readonly string[];
  readonly projects: readonly ContextSummary[];
}): NeedsItem[] {
  const choices = options.projects
    .map(
      (project) =>
        `<option value="${escapeHtml(project.projectId)}">${escapeHtml(project.name)}</option>`,
    )
    .join("");
  return options.remotes.map((remote) => ({
    project: remote,
    title: "A session worked in a repository that no project links",
    detail: "Link it, so that the next agent there gets the project context.",
    actions: `${choices ? `<select data-suggest-project aria-label="Project">${choices}</select><button class="button-outline" data-suggest-link="${escapeHtml(remote)}">Link</button>` : ""}<button class="button-ghost" data-suggest-dismiss="${escapeHtml(remote)}">Dismiss</button>`,
  }));
}

export function needsMarkup(items: readonly NeedsItem[]): string {
  return items
    .map(
      (item) =>
        `<li class="needs-item"><div><p class="needs-title"><span class="tag">${escapeHtml(item.project)}</span>${escapeHtml(item.title)}</p><p class="muted small">${escapeHtml(item.detail)}</p></div><div class="needs-actions">${item.actions}</div></li>`,
    )
    .join("");
}
