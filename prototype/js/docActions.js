import { fence, splitBlocks } from "./markdown.js";
import { answers, documents, editor, recordHistory, resolved } from "./state.js";
import { showToast } from "./toast.js";

const paths = { "plan-you": "plans/rate-limits.md", "plan-agent": "plans/rate-limits.md", instructions: "instructions.md" };

function closeEditor() {
  editor.docId = null;
  editor.blockIndex = null;
}

function writeDocument({ docId, text }) {
  if (documents[docId] === text) return;
  documents[docId] = text;
  recordHistory(`You edited ${paths[docId]} in Kitebird.`);
  showToast(`Saved to ${paths[docId]}. The next agent reads your version.`);
}

export function saveBlock({ docId, blockIndex, text }) {
  if (editor.docId !== docId || editor.blockIndex !== blockIndex) return false;
  closeEditor();
  const blocks = splitBlocks(documents[docId] ?? "");
  const cleaned = text.trim();
  if (cleaned) blocks.splice(blockIndex, 1, ...splitBlocks(cleaned));
  else blocks.splice(blockIndex, 1);
  writeDocument({ docId, text: blocks.join("\n\n") });
  return true;
}

export function saveSource({ docId, text }) {
  writeDocument({ docId, text: text.trim() });
}

function editBlock(target) {
  editor.docId = target.dataset.doc ?? null;
  editor.blockIndex = Number(target.dataset.block);
  editor.sourceDocId = null;
}

function addBlock(target) {
  const docId = target.dataset.doc ?? "";
  editor.docId = docId;
  editor.blockIndex = splitBlocks(documents[docId] ?? "").length;
  editor.sourceDocId = null;
}

function showSource(target) {
  closeEditor();
  editor.sourceDocId = target.dataset.doc ?? null;
}

function showFormatted() {
  closeEditor();
  editor.sourceDocId = null;
}

function withChoice({ block, option }) {
  const lines = block.split("\n").filter((line) => !line.startsWith("chosen: "));
  lines.splice(lines.length - 1, 0, `chosen: ${option}`);
  return lines.join("\n");
}

function answerDecision(target) {
  const id = target.dataset.decision;
  const option = target.dataset.option;
  if (!id || !option) return;
  const blocks = splitBlocks(documents["plan-you"]);
  const index = blocks.findIndex((block) => fence(block)?.kind === "decision" && fence(block)?.info === id);
  if (index < 0) return;
  blocks[index] = withChoice({ block: blocks[index], option });
  documents["plan-you"] = blocks.join("\n\n");
  answers.set(id, option);
  const open = blocks.filter((block) => fence(block)?.kind === "decision" && !block.includes("\nchosen: "));
  if (!open.length) resolved.add("decide-kitebird");
  showToast(`Saved "${option}" in plans/rate-limits.md. The next agent reads it.`);
}

export const docActions = {
  "edit-block": editBlock,
  "add-block": addBlock,
  "show-source": showSource,
  "show-formatted": showFormatted,
  "answer-decision": answerDecision,
};
