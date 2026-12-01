import { contextFile, contextWrite } from "@shadowclone/projects/browser";
import { request } from "../../api";
import { escapeHtml } from "../html";
import { drawDiagrams } from "./diagram";

function noop(): void {}
import { answerDecision, type Section } from "./blocks";
import { splitBlocks } from "./markdown";
import { editorBody, type EditorState, visible } from "./view";

export type DocumentOptions = {
  readonly container: HTMLElement;
  readonly projectId: string;
  readonly file: string;
  readonly section: Section;
  readonly onSaved?: (text: string) => void;
};

export function mountDocument(options: DocumentOptions): void {
  const endpoint = `/api/projects/${encodeURIComponent(options.projectId)}`;
  const state: EditorState = {
    text: "",
    base: undefined,
    editing: null,
    inserting: false,
    mode: "formatted",
    conflict: null,
  };

  async function load(): Promise<void> {
    const loaded = await request({
      path: endpoint,
      body: { operation: "readFile", file: options.file },
      schema: contextFile,
    }).catch(() => null);
    state.text = loaded?.text ?? "";
    state.base = loaded?.text;
  }

  async function save(text: string): Promise<void> {
    const result = await request({
      path: endpoint,
      body: { operation: "writeFile", file: options.file, text, base: state.base },
      schema: contextWrite,
    });
    if ("conflict" in result) {
      state.conflict = { mine: text, theirs: result.current };
      render();
      return;
    }
    await load();
    options.onSaved?.(state.text);
    render();
  }

  function render(): void {
    const mode = (name: EditorState["mode"], label: string) =>
      `<button class="${state.mode === name ? "is-active" : ""}" data-mode="${name}">${label}</button>`;
    options.container.innerHTML = `<article class="doc"><div class="doc-bar"><p class="doc-path"><code>${escapeHtml(options.file)}</code></p><div class="segmented">${mode("formatted", "Formatted")}${mode("source", "Markdown")}</div></div>${editorBody({ state, section: options.section })}</article>`;
    drawDiagrams(options.container).catch(noop);
    const field = options.container.querySelector("textarea.block-editor");
    if (field instanceof HTMLTextAreaElement) {
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    }
  }

  function replaceBlock(change: {
    readonly index: number;
    readonly text: string;
    readonly inserting: boolean;
  }): string {
    const blocks = splitBlocks(state.text);
    const cleaned = change.text.trim();
    const removed = change.inserting ? 0 : 1;
    if (cleaned) blocks.splice(change.index, removed, ...splitBlocks(cleaned));
    else blocks.splice(change.index, removed);
    return `${blocks.join("\n\n")}\n`;
  }

  options.container.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.target instanceof HTMLTextAreaElement) return;
    const target = event.target.closest(
      "[data-answer], [data-edit], [data-mode], [data-add], [data-keep]",
    );
    if (!(target instanceof HTMLElement)) return;
    if (target.dataset.answer !== undefined) {
      const index = Number(target.dataset.block);
      const blocks = splitBlocks(state.text);
      blocks[index] = answerDecision({ block: blocks[index] ?? "", answer: target.dataset.answer });
      save(`${blocks.join("\n\n")}\n`).catch(showFailure);
      return;
    }
    if (target.dataset.keep === "mine" && state.conflict) {
      const mine = state.conflict.mine;
      state.base = state.conflict.theirs;
      state.conflict = null;
      save(mine).catch(showFailure);
      return;
    }
    if (target.dataset.keep === "theirs") {
      state.conflict = null;
      load().then(render).catch(showFailure);
      return;
    }
    if (target.dataset.mode === "formatted" || target.dataset.mode === "source")
      state.mode = target.dataset.mode;
    if (target.dataset.edit !== undefined) {
      state.editing = Number(target.dataset.edit);
      state.inserting = false;
    }
    if (target.dataset.add !== undefined) {
      const blocks = splitBlocks(state.text);
      const shown = visible({ blocks, section: options.section });
      state.editing = (shown[shown.length - 1] ?? blocks.length - 1) + 1;
      state.inserting = true;
    }
    render();
  });

  options.container.addEventListener("focusout", (event) => {
    const field = event.target;
    if (!(field instanceof HTMLTextAreaElement)) return;
    if (field.hasAttribute("data-source")) {
      if (field.value !== state.text) save(field.value).catch(showFailure);
      return;
    }
    const index = Number(field.dataset.block);
    if (state.editing !== index) return;
    const inserting = state.inserting;
    state.editing = null;
    state.inserting = false;
    const next = replaceBlock({ index, text: field.value, inserting });
    if (next.trim() === state.text.trim()) {
      window.setTimeout(render);
      return;
    }
    state.text = next;
    window.setTimeout(() => save(next).catch(showFailure));
  });

  options.container.addEventListener("keydown", (event) => {
    if (
      event.key !== "Escape" ||
      !(event.target instanceof HTMLTextAreaElement) ||
      !event.target.classList.contains("block-editor")
    )
      return;
    state.editing = null;
    state.inserting = false;
    render();
  });

  function showFailure(error: unknown): void {
    const message = error instanceof Error ? error.message : "The file did not save.";
    options.container.insertAdjacentHTML(
      "afterbegin",
      `<p class="notice error">${escapeHtml(message)}</p>`,
    );
  }

  load().then(render).catch(showFailure);
}
