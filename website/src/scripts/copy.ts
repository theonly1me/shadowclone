const copiedLabel = "Copied";
const labelResetDelayInMilliseconds = 1600;

async function writeToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function announce(message: string): void {
  const status = document.getElementById("copy-status");
  if (status) status.textContent = message;
}

function selectText(element: Element): void {
  const range = document.createRange();
  range.selectNodeContents(element);
  window.getSelection()?.removeAllRanges();
  window.getSelection()?.addRange(range);
}

async function copyFromLine(button: HTMLButtonElement): Promise<void> {
  const code = button.closest(".prompt-line")?.querySelector("code");
  const text = code?.textContent?.trim() ?? "";
  if (!code || !text) return;

  const label = button.dataset.label ?? button.textContent ?? "";
  button.dataset.label = label;

  if (!(await writeToClipboard(text))) {
    selectText(code);
    announce("Your browser blocked the copy. The text is selected, so press Control+C or Command+C.");
    return;
  }

  button.textContent = copiedLabel;
  announce("The text is on your clipboard.");
  window.setTimeout(() => {
    button.textContent = label;
  }, labelResetDelayInMilliseconds);
}

function reportCopyFailure(): void {
  announce("The copy did not work. Select the text and copy it.");
}

export function bindCopyButtons(): void {
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest(".prompt-line button");
    if (!(button instanceof HTMLButtonElement)) return;
    copyFromLine(button).catch(reportCopyFailure);
  });
}
