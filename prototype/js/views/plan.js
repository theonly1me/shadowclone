import { planDoc } from "../data/planDoc.js";
import { fence, splitBlocks } from "../markdown.js";
import { documents } from "../state.js";
import { markdownDocument } from "./doc.js";
import { shell } from "./parts.js";

function stageLine() {
  const steps = planDoc.stages.map((stage, stageIndex) => `<li class="${stageIndex === planDoc.stage ? "is-current" : stageIndex < planDoc.stage ? "is-done" : ""}"><span class="mark"></span>${stage}</li>`);
  return `<div class="stage-line" aria-label="Stage: ${planDoc.stages[planDoc.stage]}"><ol class="stages">${steps.join("")}</ol><span class="muted small">Agents move the plan forward as the work moves.</span></div>`;
}

function openDecisions() {
  return splitBlocks(documents["plan-you"]).filter((block) => fence(block)?.kind === "decision" && !block.includes("\nchosen: ")).length;
}

function summaryLine() {
  const open = openDecisions();
  if (!open) return `<p class="muted">You answered every decision. The agents build from your answers.</p>`;
  return `<p class="waiting-line"><span class="dot"></span>${open} ${open === 1 ? "decision waits" : "decisions wait"} for you below. Until you answer, the build continues with the recommended option.</p>`;
}

export function renderPlan({ tab }) {
  const link = (name, label) => `<a href="#/plan/kitebird/${name}"${tab === name ? ' aria-current="page"' : ""}>${label}</a>`;
  const docId = tab === "agent" ? "plan-agent" : "plan-you";
  const lead =
    tab === "agent"
      ? `<p class="muted">What the next agent needs to continue: the changes for each file, the files already read, and the commands that ran. Agents write this part. You can still edit it.</p>`
      : summaryLine();
  return shell({
    section: "projects",
    body: `
      <p class="crumb"><a href="#/">Projects</a> / <a href="#/project/kitebird/plans">Kitebird</a> / Plan</p>
      <section class="intro">
        <h1>${planDoc.title}</h1>
        ${stageLine()}
      </section>
      <nav class="tabs">${link("you", "For you")}${link("agent", "For the next agent")}</nav>
      ${lead}
      ${markdownDocument({ docId, path: planDoc.path, lastEdit: planDoc.lastEdit })}
      <p class="muted small doc-footnote">Click any part to edit it as Markdown. Both tabs are one file, so every agent reads exactly what you see.</p>`,
  });
}
