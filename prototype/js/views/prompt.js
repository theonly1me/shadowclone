import { escapeHtml } from "../markdown.js";
import { copied } from "../state.js";

export function promptLine(text) {
  const isCopied = copied.text === text;
  return `
    <div class="prompt-line">
      <code class="prompt-text">${escapeHtml(text)}</code>
      <button class="button-ghost copy-button${isCopied ? " is-copied" : ""}" data-action="copy-text" data-text="${escapeHtml(text)}">${isCopied ? "Copied" : "Copy"}</button>
    </div>`;
}
