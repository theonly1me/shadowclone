export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function promptLine(text: string): string {
  return `<div class="prompt-line"><code>${escapeHtml(text)}</code><button class="button-ghost" data-copy="${escapeHtml(text)}">Copy</button></div>`;
}

export function bindCopyButtons(root: HTMLElement): void {
  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("[data-copy]");
    if (!(button instanceof HTMLButtonElement)) return;
    const text = button.dataset.copy ?? "";
    navigator.clipboard
      .writeText(text)
      .then(() => {
        button.textContent = "Copied";
        window.setTimeout(() => {
          button.textContent = "Copy";
        }, 1600);
      })
      .catch(() => {
        button.textContent = "Select and copy";
      });
  });
}
