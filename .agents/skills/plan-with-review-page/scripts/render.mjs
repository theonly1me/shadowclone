import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { openDecisions, renderSection, splitSections, stageLine } from "../assets/blocks.mjs";
import { escapeHtml, fence, parseDecision, readFrontMatter, splitBlocks } from "../assets/markdown.mjs";
import { pageStyle } from "../assets/style.mjs";

const requiredHeadings = ["Summary", "The problem", "The fix", "Risks", "Decisions", "Steps"];
const statuses = ["draft", "approved", "in progress", "done"];
const mermaid = {
  src: "https://cdn.jsdelivr.net/npm/mermaid@12.1.0/dist/mermaid.min.js",
  integrity: "sha384-EbBpjO7rlR6eqZEcG7GaPpyk9H9WrMyPWX4d3KvPYltgt8Z8l0z6R56B1qP40pR4",
};
const dashes = [String.fromCharCode(0x2014), String.fromCharCode(0x2013)];

export function validatePlan(source) {
  const { fields, body } = readFrontMatter(source);
  const sections = splitSections(body);
  const headings = splitBlocks(sections.you).filter((block) => /^###\s/.test(block)).map((block) => block.replace(/^###\s+/, "").trim());
  const errors = [];
  if (!fields.title) errors.push("The front matter has no title.");
  if (!statuses.includes(String(fields.status).toLowerCase())) errors.push(`The status must be one of: ${statuses.join(", ")}.`);
  if (!sections.you.trim()) errors.push('The plan has no "## For you" section.');
  if (!sections.agent.trim()) errors.push('The plan has no "## For the next agent" section.');
  for (const heading of requiredHeadings) {
    if (!headings.some((entry) => entry.toLowerCase() === heading.toLowerCase())) errors.push(`"## For you" has no "### ${heading}" heading.`);
  }
  for (const code of splitBlocks(body).map(fence).filter((entry) => entry?.kind === "decision")) {
    const decision = parseDecision(code);
    if (!decision.id) errors.push("A decision block has no id after `decision`.");
    if (decision.options.length < 2) errors.push(`Decision ${decision.id || "without an id"} needs at least 2 options.`);
    if (decision.chosen && !decision.options.some((option) => option.label === decision.chosen)) errors.push(`Decision ${decision.id} chose "${decision.chosen}", which is not an option.`);
  }
  if (source.includes("TEMPLATE:")) errors.push("The plan still has TEMPLATE: text.");
  if (dashes.some((dash) => source.includes(dash))) errors.push("The plan has an em dash or an en dash.");
  return errors;
}

const runtime = String.raw`
for (const tab of document.querySelectorAll("[data-tab]")) {
  tab.addEventListener("click", () => {
    for (const other of document.querySelectorAll("[data-tab]")) other.setAttribute("aria-selected", String(other === tab));
    for (const panel of document.querySelectorAll("[data-panel]")) panel.hidden = panel.dataset.panel !== tab.dataset.tab;
  });
}
for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(button.parentElement.querySelector("code").textContent);
    button.textContent = "Copied";
    setTimeout(() => { button.textContent = "Copy"; }, 1600);
  });
}
`;

export function renderPage({ source, planPath }) {
  const { fields, body } = readFrontMatter(source);
  const sections = splitSections(body);
  const open = openDecisions(sections.you);
  const waiting = open.length ? `<p class="waiting">${open.length} ${open.length === 1 ? "decision waits" : "decisions wait"} for you. Until you answer, the work uses the recommended option.</p>` : "";
  const hasDiagram = splitBlocks(body).some((block) => fence(block)?.kind === "mermaid");
  const diagramScript = hasDiagram
    ? `<script src="${mermaid.src}" integrity="${mermaid.integrity}" crossorigin="anonymous"></script><script>window.mermaid?.initialize({ startOnLoad: true, securityLevel: "strict", theme: "base", themeVariables: { darkMode: true, background: "#10121b", primaryColor: "#171923", primaryBorderColor: "#b6a2ee", primaryTextColor: "#e5e4ed", secondaryColor: "#10121b", tertiaryColor: "#10121b", lineColor: "#929bb3", textColor: "#e5e4ed", fontFamily: "Montserrat, system-ui, sans-serif", fontSize: "14px" } });</script>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(fields.title ?? "Plan")}</title>
<style>${pageStyle}</style>
</head>
<body>
<main>
  <p class="eyebrow">Plan</p>
  <h1>${escapeHtml(fields.title ?? "")}</h1>
  <div class="meta"><span>Status: ${escapeHtml(fields.status ?? "")}</span>${fields.updated ? `<span>Updated ${escapeHtml(fields.updated)}</span>` : ""}</div>
  ${stageLine(fields.stage ?? "")}
  ${waiting}
  <nav class="tabs" role="tablist"><button data-tab="you" role="tab" aria-selected="true">For you</button><button data-tab="agent" role="tab" aria-selected="false">For the next agent</button></nav>
  <section class="panel" data-panel="you">${renderSection(sections.you)}</section>
  <section class="panel" data-panel="agent" hidden>${renderSection(sections.agent)}</section>
  <p class="footer">Made from <code>${escapeHtml(planPath)}</code>. Every agent reads that file.</p>
</main>
<script>${runtime}</script>
${diagramScript}
</body>
</html>
`;
}

async function main([planPath, pagePath]) {
  if (!planPath || !pagePath) {
    console.error("usage: render.mjs <plan.md> <index.html>");
    return 2;
  }
  const source = await readFile(planPath, "utf8");
  const errors = validatePlan(source);
  for (const error of errors) console.error(`${planPath}: ${error}`);
  if (errors.length) {
    console.error(`render: ${errors.length} ${errors.length === 1 ? "error" : "errors"}, no page written`);
    return 1;
  }
  await writeFile(pagePath, renderPage({ source, planPath }));
  console.log(`render: 0 errors, wrote ${pagePath}`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
