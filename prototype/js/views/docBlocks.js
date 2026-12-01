import { handoff } from "../data/handoff.js";
import { escapeHtml, fence, inline, renderPlainBlock } from "../markdown.js";
import { flowDiagram } from "./diagram.js";

export function parseDecision(code) {
  const [question = "", ...rest] = code.body;
  const options = rest
    .filter((line) => line.startsWith("- "))
    .map((line) => {
      const [label = "", ...detail] = line.slice(2).split(": ");
      return { label: label.replace(" (recommended)", ""), recommended: label.includes("(recommended)"), detail: detail.join(": ") };
    });
  const chosenLine = rest.find((line) => line.startsWith("chosen: "));
  return { id: code.info, question, options, chosen: chosenLine ? chosenLine.slice(8) : null };
}

function decisionBlock(code) {
  const decision = parseDecision(code);
  const choices = decision.options.map((option) => {
    const isChosen = decision.chosen === option.label;
    return `
      <button class="choice${isChosen ? " is-chosen" : ""}" data-action="answer-decision" data-decision="${decision.id}" data-option="${escapeHtml(option.label)}" aria-pressed="${isChosen}">
        <span class="choice-label">${inline(option.label)}${option.recommended ? ` <span class="muted">Recommended</span>` : ""}</span>
        <span class="muted">${inline(option.detail)}</span>
      </button>`;
  });
  const status = decision.chosen
    ? `<p class="answered">You chose "${escapeHtml(decision.chosen)}". It is saved in the plan, so the next agent reads it.</p>`
    : `<p class="muted small">Waiting for you. The build continues with the recommended option.</p>`;
  return `<div class="decision"><p class="decision-question">${inline(decision.question)}</p><div class="choices">${choices.join("")}</div>${status}</div>`;
}

function diffLine(line) {
  const kind = line.startsWith("+") ? "add" : line.startsWith("-") ? "remove" : "same";
  return `<span class="diff-line ${kind}">${escapeHtml(line)}</span>`;
}

function filesBlock(code) {
  return code.body
    .map((path) => handoff.changed.find((file) => file.path === path.trim()))
    .filter(Boolean)
    .map((file) => `
      <details class="file">
        <summary><code>${file.path}</code> <span class="muted">+${file.added} -${file.removed}</span><span class="file-intent">${file.intent}</span></summary>
        <pre class="diff">${file.diff.map(diffLine).join("")}</pre>
      </details>`)
    .join("");
}

export function blockKind(block) {
  return fence(block)?.kind ?? "text";
}

export function renderBlock(block) {
  const code = fence(block);
  if (code?.kind === "decision") return decisionBlock(code);
  if (code?.kind === "mermaid") return `<figure class="doc-diagram">${flowDiagram()}<figcaption class="muted small">Drawn from a mermaid block. Click to edit its source.</figcaption></figure>`;
  if (code?.kind === "files") return filesBlock(code);
  return renderPlainBlock(block);
}
