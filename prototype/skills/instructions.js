import { escapeHtml, renderPlainBlock, splitBlocks } from "../js/markdown.js";

const state = { source: "", editing: null, mode: "formatted", field: null, save: null };
const dialog = document.createElement("dialog");
dialog.className = "instructions-dialog";
document.body.append(dialog);

function renderFrontMatter(block) {
  const lines = block.split("\n").slice(1, -1);
  return `<dl class="front-matter">${lines
    .map((line) => line.split(/:\s(.*)/s))
    .map(([key, value]) => `<div><dt>${escapeHtml(key)}</dt><dd>${escapeHtml((value ?? "").replace(/^'|'$/g, ""))}</dd></div>`)
    .join("")}</dl>`;
}

function renderBlock(block, index) {
  if (state.editing === index) {
    return `<div class="doc-block is-editing"><textarea class="block-editor" data-index="${index}">${escapeHtml(block)}</textarea><p class="editor-hint">Markdown. Click outside or press <kbd>Esc</kbd> to keep it.</p></div>`;
  }
  const html = block.startsWith("---\n") && block.endsWith("\n---") ? renderFrontMatter(block) : renderPlainBlock(block);
  return `<div class="doc-block" data-index="${index}" tabindex="0">${html}</div>`;
}

function body() {
  if (state.mode === "source") return `<textarea class="source-editor" data-source>${escapeHtml(state.source)}</textarea>`;
  const blocks = splitBlocks(state.source).map(renderBlock).join("");
  const adding = state.editing === splitBlocks(state.source).length ? renderBlock("", state.editing) : "";
  return `<div class="doc-body">${blocks}${adding}</div><button class="button-ghost add-block" data-add>+ Add text</button>`;
}

function render() {
  const title = document.querySelector("#detail h2")?.textContent ?? "Skill";
  const tab = (mode, label) => `<button class="${state.mode === mode ? "is-active" : ""}" data-mode="${mode}">${label}</button>`;
  dialog.innerHTML = `
    <article class="doc">
      <div class="doc-bar">
        <p class="doc-path"><strong>${escapeHtml(title)}</strong><span class="muted small">Instructions that every agent follows</span></p>
        <div class="segmented">${tab("formatted", "Formatted")}${tab("source", "Markdown")}</div>
      </div>
      ${body()}
      <div class="dialog-actions"><button class="button-ghost" data-cancel>Cancel</button><button class="button-primary" data-save>Save to draft</button></div>
    </article>`;
  const field = dialog.querySelector("textarea.block-editor, textarea[data-source]");
  if (field instanceof HTMLTextAreaElement && state.editing !== null) field.focus();
}

function keepBlock(field) {
  const index = Number(field.dataset.index);
  const blocks = splitBlocks(state.source);
  const text = field.value.trim();
  if (text) blocks.splice(index, 1, ...splitBlocks(text));
  else blocks.splice(index, 1);
  state.source = blocks.join("\n\n");
  state.editing = null;
}

dialog.addEventListener("click", (event) => {
  if (!(event.target instanceof Element) || event.target instanceof HTMLTextAreaElement) return;
  const target = event.target.closest("[data-index], [data-mode], [data-add], [data-save], [data-cancel]");
  if (!(target instanceof HTMLElement) || target.classList.contains("is-editing")) return;
  if (target.dataset.mode) state.mode = target.dataset.mode;
  if (target.hasAttribute("data-add")) state.editing = splitBlocks(state.source).length;
  if (target.dataset.index !== undefined) state.editing = Number(target.dataset.index);
  if (target.hasAttribute("data-cancel")) return dialog.close();
  if (target.hasAttribute("data-save") && state.field && state.save) {
    state.field.value = state.source;
    state.save.click();
    return dialog.close();
  }
  render();
});

dialog.addEventListener("focusout", (event) => {
  const field = event.target;
  if (!(field instanceof HTMLTextAreaElement)) return;
  if (field.hasAttribute("data-source")) state.source = field.value;
  else if (field.dataset.index !== undefined && state.editing === Number(field.dataset.index)) {
    keepBlock(field);
    window.setTimeout(render);
  }
});

dialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && event.target instanceof HTMLTextAreaElement && !event.target.hasAttribute("data-source")) {
    event.preventDefault();
    event.target.blur();
  }
});

function enhance() {
  const panel = document.querySelector("#detail details.editor");
  if (!(panel instanceof HTMLDetailsElement) || panel.dataset.enhanced) return;
  panel.dataset.enhanced = "true";
  const field = panel.querySelector("textarea");
  const save = panel.querySelector("button");
  const open = document.createElement("button");
  open.className = "quiet-button edit-instructions";
  open.textContent = "Edit instructions";
  open.addEventListener("click", () => {
    Object.assign(state, { source: field?.value ?? "", editing: null, mode: "formatted", field, save });
    render();
    dialog.showModal();
  });
  panel.after(open);
}

new MutationObserver(enhance).observe(document.body, { childList: true, subtree: true });
