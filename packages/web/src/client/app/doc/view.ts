import { escapeHtml } from "../html";
import { blockKind, renderBlock, type Section, sectionOf } from "./blocks";
import { splitBlocks } from "./markdown";

export type EditorState = {
  text: string;
  base: string | undefined;
  editing: number | null;
  inserting: boolean;
  mode: "formatted" | "source";
  conflict: { readonly mine: string; readonly theirs: string } | null;
};

export function visible(options: {
  readonly blocks: readonly string[];
  readonly section: Section;
}): number[] {
  const sections = sectionOf(options.blocks);
  return options.blocks.flatMap((block, index) => {
    if (blockKind(block) === "front-matter" || /^##\s+For (you|the next agent)\s*$/i.test(block))
      return [];
    if (options.section !== "all" && sections[index] !== options.section) return [];
    return [index];
  });
}

function blockEditor(options: { readonly index: number; readonly block: string }): string {
  return `<div class="doc-block is-editing"><textarea class="block-editor" data-block="${options.index}" spellcheck="true">${escapeHtml(options.block)}</textarea><p class="editor-hint">Markdown. Click outside to save, or press Esc to cancel.</p></div>`;
}

export function editorBody(options: {
  readonly state: EditorState;
  readonly section: Section;
}): string {
  const { state } = options;
  if (state.conflict)
    return `<div class="conflict"><p>An agent changed this file while you edited it. Keep one version.</p><div class="versions"><div><h3>Yours</h3><pre>${escapeHtml(state.conflict.mine)}</pre><button class="button-primary" data-keep="mine">Keep yours</button></div><div><h3>The agent's</h3><pre>${escapeHtml(state.conflict.theirs)}</pre><button data-keep="theirs">Keep the agent's</button></div></div></div>`;
  if (state.mode === "source")
    return `<textarea class="source-editor" data-source spellcheck="false">${escapeHtml(state.text)}</textarea>`;
  const blocks = splitBlocks(state.text);
  const shown = visible({ blocks, section: options.section });
  const rendered = shown.map((index) => {
    const block = blocks[index] ?? "";
    if (state.editing === index && !state.inserting) return blockEditor({ index, block });
    return `<div class="doc-block is-${blockKind(block)}" data-edit="${index}" tabindex="0">${renderBlock({ block, index })}</div>`;
  });
  const adding =
    state.inserting && state.editing !== null
      ? blockEditor({ index: state.editing, block: "" })
      : "";
  const empty =
    shown.length || adding
      ? ""
      : `<p class="muted">Nothing here yet. Add text, or ask an agent to write it.</p>`;
  return `<div class="doc-body">${rendered.join("")}${adding}${empty}</div><button class="button-ghost add-block" data-add>+ Add text</button>`;
}
