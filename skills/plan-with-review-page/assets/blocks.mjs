import { escapeHtml, fence, inline, parseDecision, renderPlainBlock, splitBlocks } from "./markdown.mjs";

const stages = ["plan", "build", "verify", "review", "merged"];

function decisionBlock(code) {
  const decision = parseDecision(code);
  const options = decision.options
    .map((option) => {
      const chosen = decision.chosen === option.label;
      const marks = [option.recommended ? `<span class="mark">Recommended</span>` : "", chosen ? `<span class="mark is-chosen">Chosen</span>` : ""].join("");
      return `<div class="option${chosen ? " is-chosen" : ""}"><p class="option-label">${inline(option.label)}${marks}</p><p class="muted">${inline(option.detail)}</p></div>`;
    })
    .join("");
  const status = decision.chosen
    ? `<p class="small">Answer: ${inline(decision.chosen)}.</p>`
    : `<p class="small muted">Waiting for an answer. Until then, the work uses the recommended option.</p>`;
  return `<section class="decision"><p class="decision-id">${escapeHtml(decision.id)}</p><h4>${inline(decision.question)}</h4><div class="options">${options}</div>${status}</section>`;
}

function filesBlock(code) {
  const rows = code.body
    .filter((line) => line.trim())
    .map((line) => {
      const [path = "", counts = "", ...intent] = line.split("|").map((part) => part.trim());
      return `<li><code>${escapeHtml(path)}</code><span class="muted small">${escapeHtml(counts)}</span><span>${inline(intent.join(" | "))}</span></li>`;
    })
    .join("");
  return `<ul class="files">${rows}</ul>`;
}

export function renderBlock(block) {
  const code = fence(block);
  if (code?.kind === "decision") return decisionBlock(code);
  if (code?.kind === "files") return filesBlock(code);
  if (code?.kind === "mermaid") return `<figure class="diagram"><pre class="mermaid">${escapeHtml(code.body.join("\n"))}</pre></figure>`;
  return renderPlainBlock(block);
}

export function renderSection(source) {
  return splitBlocks(source).map(renderBlock).join("\n");
}

export function splitSections(body) {
  const sections = { you: [], agent: [], other: [] };
  let current = "other";
  for (const line of body.split("\n")) {
    if (/^##\s+For you\s*$/i.test(line)) {
      current = "you";
      continue;
    }
    if (/^##\s+For the next agent\s*$/i.test(line)) {
      current = "agent";
      continue;
    }
    sections[current].push(line);
  }
  return { you: sections.you.join("\n"), agent: sections.agent.join("\n"), other: sections.other.join("\n") };
}

export function stageLine(stage) {
  const current = stages.indexOf(String(stage).toLowerCase());
  const steps = stages
    .map((name, index) => `<li class="${index === current ? "is-current" : index < current ? "is-done" : ""}"><span class="dot"></span>${name[0].toUpperCase()}${name.slice(1)}</li>`)
    .join("");
  return current < 0 ? "" : `<ol class="stages" aria-label="Stage: ${escapeHtml(stage)}">${steps}</ol>`;
}

export function openDecisions(body) {
  return splitBlocks(body)
    .map(fence)
    .filter((code) => code?.kind === "decision")
    .map(parseDecision)
    .filter((decision) => !decision.chosen);
}
