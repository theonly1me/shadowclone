import { escapeHtml, splitBlocks } from "../markdown.js";
import { documents, editor } from "../state.js";
import { blockKind, renderBlock } from "./docBlocks.js";

function blockEditor({ docId, blockIndex, block }) {
  return `
    <div class="doc-block is-editing">
      <textarea class="block-editor" data-block-editor data-doc="${docId}" data-block="${blockIndex}" spellcheck="true" autofocus>${escapeHtml(block)}</textarea>
      <p class="editor-hint">Markdown. Click outside or press <kbd>Esc</kbd> to save.</p>
    </div>`;
}

function renderedBlock({ docId, blockIndex, block }) {
  const kind = blockKind(block);
  if (kind === "files") {
    return `<div class="doc-block is-files">${renderBlock(block)}<button class="button-ghost block-edit" data-action="edit-block" data-doc="${docId}" data-block="${blockIndex}">Edit list</button></div>`;
  }
  return `<div class="doc-block is-${kind}" data-action="edit-block" data-doc="${docId}" data-block="${blockIndex}" tabindex="0">${renderBlock(block)}</div>`;
}

function toolbar({ docId, path, lastEdit }) {
  const isSource = editor.sourceDocId === docId;
  return `
    <div class="doc-bar">
      <p class="doc-path"><code>${path}</code><span class="muted small">Last edit: ${lastEdit}</span></p>
      <div class="segmented" role="group" aria-label="View">
        <button class="${isSource ? "" : "is-active"}" data-action="show-formatted" data-doc="${docId}">Formatted</button>
        <button class="${isSource ? "is-active" : ""}" data-action="show-source" data-doc="${docId}">Markdown</button>
      </div>
    </div>`;
}

export function markdownDocument({ docId, path, lastEdit }) {
  const source = documents[docId] ?? "";
  if (editor.sourceDocId === docId) {
    return `
      <article class="doc">
        ${toolbar({ docId, path, lastEdit })}
        <textarea class="source-editor" data-source-editor data-doc="${docId}" spellcheck="false">${escapeHtml(source)}</textarea>
        <p class="editor-hint">This is the file that every agent reads. Your edits save when you click outside.</p>
      </article>`;
  }
  const blocks = splitBlocks(source).map((block, blockIndex) =>
    editor.docId === docId && editor.blockIndex === blockIndex ? blockEditor({ docId, blockIndex, block }) : renderedBlock({ docId, blockIndex, block }),
  );
  const isAdding = editor.docId === docId && editor.blockIndex === blocks.length;
  return `
    <article class="doc">
      ${toolbar({ docId, path, lastEdit })}
      <div class="doc-body">${blocks.join("")}${isAdding ? blockEditor({ docId, blockIndex: blocks.length, block: "" }) : ""}</div>
      <button class="button-ghost add-block" data-action="add-block" data-doc="${docId}">+ Add text</button>
    </article>`;
}
