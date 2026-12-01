import { escapeHtml } from "../html";
import { type Fence, fence, inline, renderPlainBlock } from "./markdown";

export type Decision = {
  readonly id: string;
  readonly question: string;
  readonly options: readonly {
    readonly label: string;
    readonly recommended: boolean;
    readonly detail: string;
  }[];
  readonly chosen: string | null;
};

export function parseDecision(code: Fence): Decision {
  const [question = "", ...rest] = code.body;
  const options = rest
    .filter((line) => line.startsWith("- "))
    .map((line) => {
      const [label = "", ...detail] = line.slice(2).split(": ");
      return {
        label: label.replace(/\s*\(recommended\)$/i, ""),
        recommended: /\(recommended\)$/i.test(label),
        detail: detail.join(": "),
      };
    });
  const chosen =
    rest
      .find((line) => line.startsWith("chosen: "))
      ?.slice(8)
      .trim() ?? null;
  return { id: code.info, question, options, chosen };
}

export function answerDecision(options: {
  readonly block: string;
  readonly answer: string;
}): string {
  const lines = options.block.split("\n").filter((line) => !line.startsWith("chosen: "));
  lines.splice(lines.length - 1, 0, `chosen: ${options.answer}`);
  return lines.join("\n");
}

function decisionMarkup(options: { readonly decision: Decision; readonly index: number }): string {
  const { decision, index } = options;
  const choices = decision.options
    .map((option) => {
      const chosen = decision.chosen === option.label;
      return `<button class="choice${chosen ? " is-chosen" : ""}" data-answer="${escapeHtml(option.label)}" data-block="${index}" aria-pressed="${chosen}"><span class="choice-label">${inline(option.label)}${option.recommended ? ' <span class="muted">Recommended</span>' : ""}</span><span class="muted">${inline(option.detail)}</span></button>`;
    })
    .join("");
  const status = decision.chosen
    ? `<p class="answered small">You chose "${escapeHtml(decision.chosen)}". It is saved in the plan, so the next agent reads it.</p>`
    : `<p class="muted small">Waiting for you. Until you answer, the work uses the recommended option.</p>`;
  return `<div class="decision"><p class="decision-question">${inline(decision.question)}</p><div class="choices">${choices}</div>${status}</div>`;
}

function filesMarkup(code: Fence): string {
  const rows = code.body
    .filter((line) => line.trim())
    .map((line) => {
      const [path = "", counts = "", ...intent] = line.split("|").map((part) => part.trim());
      return `<li><code>${escapeHtml(path)}</code><span class="muted small">${escapeHtml(counts)}</span><span>${inline(intent.join(" | "))}</span></li>`;
    })
    .join("");
  return `<ul class="files">${rows}</ul>`;
}

const fencedKinds = ["decision", "files", "mermaid"] as const;

export function blockKind(block: string): string {
  if (block.startsWith("---\n")) return "front-matter";
  const kind = fence(block)?.kind;
  if (kind === undefined) return "text";
  return fencedKinds.find((known) => known === kind) ?? "code";
}

export function renderBlock(options: { readonly block: string; readonly index: number }): string {
  const code = fence(options.block);
  if (code?.kind === "decision")
    return decisionMarkup({ decision: parseDecision(code), index: options.index });
  if (code?.kind === "files") return filesMarkup(code);
  if (code?.kind === "mermaid")
    return `<figure class="diagram-source"><figcaption class="muted small">Diagram</figcaption><pre><code>${escapeHtml(code.body.join("\n"))}</code></pre></figure>`;
  return renderPlainBlock(options.block);
}

export type Section = "you" | "agent" | "all";

export function sectionOf(blocks: readonly string[]): readonly ("you" | "agent" | "head")[] {
  let current: "you" | "agent" | "head" = "head";
  return blocks.map((block) => {
    if (/^##\s+For you\s*$/i.test(block)) current = "you";
    else if (/^##\s+For the next agent\s*$/i.test(block)) current = "agent";
    return current;
  });
}
