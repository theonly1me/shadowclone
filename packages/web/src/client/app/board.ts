import { boardItem, type BoardItem } from "@shadowclone/projects/browser";
import { z } from "zod";
import { request } from "../api";
import { showError, slot } from "../projectWidgets";
import { escapeHtml, promptLine } from "./html";
import { planLink } from "./route";

const bound = new WeakSet<HTMLElement>();

function age(claimed: string): string {
  const minutes = Math.max(1, Math.round((Date.now() - Date.parse(claimed)) / 60_000));
  return minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`;
}

function card(options: { readonly item: BoardItem; readonly projectId: string }): string {
  const { item } = options;
  const plan = `<a class="muted small" href="${planLink({ id: options.projectId, file: item.plan })}">${escapeHtml(item.planTitle)}</a>`;
  const data = `data-plan="${escapeHtml(item.plan)}" data-step="${escapeHtml(item.step)}"`;
  const action = item.done
    ? ""
    : item.claim
      ? `<p class="small">${escapeHtml(item.claim.session)} took it ${escapeHtml(age(item.claim.claimed))}.</p><button class="button-ghost" data-release ${data}>Release</button>`
      : `<button class="button-outline" data-claim ${data}>Take it</button>`;
  return `<li class="board-card${item.done ? " is-done" : ""}"><p>${escapeHtml(item.step)}</p>${plan}${action}</li>`;
}

function column(options: {
  readonly title: string;
  readonly items: readonly BoardItem[];
  readonly projectId: string;
  readonly empty: string;
}): string {
  const cards = options.items.map((item) => card({ item, projectId: options.projectId })).join("");
  return `<section class="board-column"><h2>${options.title} <span class="muted">${options.items.length}</span></h2><ul>${cards || `<li class="muted small">${options.empty}</li>`}</ul></section>`;
}

export async function renderBoard(projectId: string): Promise<void> {
  const endpoint = `/api/projects/${encodeURIComponent(projectId)}`;
  const items = await request({
    path: endpoint,
    body: { operation: "board" },
    schema: z.array(boardItem),
  });
  const open = items.filter((item) => !item.done && !item.claim);
  const taken = items.filter((item) => !item.done && item.claim);
  const done = items.filter((item) => item.done);
  const body = slot("project-body");
  body.innerHTML = `<p class="muted">Open steps come from the plans. An agent takes a step before it starts, so no other agent starts the same work. Any agent can see this board.</p><div class="work-board">${column({ title: "Open", items: open, projectId, empty: "No open steps." })}${column({ title: "In progress", items: taken, projectId, empty: "Nobody has taken a step." })}${column({ title: "Done", items: done, projectId, empty: "No finished steps yet." })}</div><p class="muted small">An agent takes a step with:</p>${promptLine('shadowclone project claim "<start of the step>" --as "<agent name>"')}`;
  if (bound.has(body)) return;
  bound.add(body);
  body.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("[data-claim], [data-release]");
    if (!(button instanceof HTMLButtonElement)) return;
    button.disabled = true;
    const operation = button.hasAttribute("data-claim") ? "claimStep" : "releaseStep";
    request({
      path: endpoint,
      body: { operation, plan: button.dataset.plan ?? "", step: button.dataset.step ?? "" },
      schema: z.unknown(),
    })
      .then(() => renderBoard(projectId))
      .catch(showError);
  });
}
