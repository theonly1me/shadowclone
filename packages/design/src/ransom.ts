export type LetterStyle = {
  readonly variant: number;
  readonly tilt: string;
  readonly lift: string;
  readonly delay: string;
};

export function letterStyle(options: { readonly code: number; readonly index: number }): LetterStyle {
  const hash = (options.code * 31 + options.index * 17) % 97;
  return {
    variant: hash % 6,
    tilt: `${((((hash >> 1) % 7) - 3) * 1.6).toFixed(1)}deg`,
    lift: `${((hash >> 2) % 5) - 2}px`,
    delay: `${options.index * 16}ms`,
  };
}

export type RansomLetter = { readonly letter: string; readonly style: LetterStyle };

export function ransomWords(text: string): readonly (readonly RansomLetter[])[] {
  let index = 0;
  return text
    .trim()
    .split(/\s+/)
    .map((word) =>
      [...word].map((letter) => {
        const style = letterStyle({ code: letter.charCodeAt(0), index });
        index += 1;
        return { letter, style };
      }),
    );
}

function letterNode(entry: RansomLetter): HTMLSpanElement {
  const span = document.createElement("span");
  span.className = `r r${entry.style.variant}`;
  span.textContent = entry.letter;
  span.style.setProperty("--tilt", entry.style.tilt);
  span.style.setProperty("--lift", entry.style.lift);
  span.style.setProperty("--delay", entry.style.delay);
  return span;
}

function cutHeading(heading: HTMLElement): void {
  const text = heading.textContent ?? "";
  if (!text.trim() || heading.children.length) return;
  heading.dataset.ransom = "done";
  heading.setAttribute("aria-label", text.trim());
  heading.classList.add("ransom");
  const words = ransomWords(text).map((letters) => {
    const word = document.createElement("span");
    word.className = "word";
    word.setAttribute("aria-hidden", "true");
    word.append(...letters.map(letterNode));
    return word;
  });
  heading.replaceChildren(...words.flatMap((word, index) => (index ? [document.createTextNode(" "), word] : [word])));
}

export function cutHeadings(root: ParentNode = document): void {
  if (document.documentElement.dataset.theme !== "cutout") return;
  root.querySelectorAll<HTMLElement>("h1").forEach((heading) => {
    if (heading.dataset.ransom && heading.querySelector(".word")) return;
    cutHeading(heading);
  });
}

export function restoreHeadings(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>("h1[data-ransom]").forEach((heading) => {
    heading.textContent = heading.getAttribute("aria-label") ?? heading.textContent;
    heading.removeAttribute("data-ransom");
    heading.classList.remove("ransom");
  });
}

export function watchHeadings(): void {
  cutHeadings();
  new MutationObserver(() => cutHeadings()).observe(document.body, { childList: true, subtree: true });
}
