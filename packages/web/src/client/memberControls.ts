import type { Action, Seat } from "@shadowclone/projects/browser";
import { button, element } from "./projectWidgets";

type Mutate = (action: Action) => Promise<void>;

const engines = [
  { engine: "claude", label: "Add a Claude Code worker" },
  { engine: "codex", label: "Add a Codex worker" },
  { engine: "mcp", label: "Add an IDE agent worker" },
] as const;

function addedWorker(role: string): boolean {
  return role !== "lead" && role !== "worker";
}

export function withRemove(options: { readonly card: HTMLElement; readonly seat: Seat; readonly mutate: Mutate }): HTMLElement {
  if (addedWorker(options.seat.role))
    options.card.append(
      button({ label: "Remove", run: () => options.mutate({ operation: "removeWorker", role: options.seat.role }) }),
    );
  return options.card;
}

export function addWorkerRow(options: { readonly mutate: Mutate }): HTMLElement {
  const row = element("div");
  row.className = "seat";
  row.append(
    element("strong", "More workers"),
    element(
      "p",
      "New Claude Code and Codex sessions in a linked repository join on their own. Add a seat to launch one or to get an IDE agent code.",
    ),
    ...engines.map((entry) => button({ label: entry.label, run: () => options.mutate({ operation: "addWorker", engine: entry.engine }) })),
  );
  return row;
}
