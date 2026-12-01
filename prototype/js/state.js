import { instructionsDoc, planDoc } from "./data/planDoc.js";
import { needsYou } from "./data/projects.js";
import { history } from "./data/settings.js";

export const answers = new Map();
export const resolved = new Set();
export const documents = { "plan-you": planDoc.sections.you, "plan-agent": planDoc.sections.agent, instructions: instructionsDoc.source };
export const editor = { docId: null, blockIndex: null, sourceDocId: null };

export function openItems() {
  return needsYou.filter((item) => !resolved.has(item.id));
}

export function openItemsFor(projectId) {
  return openItems().filter((item) => item.project === projectId);
}

export function recordHistory(text) {
  history.unshift({ when: "Just now", text });
}

export const composer = { recipient: null };

export const copied = { text: null };
