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
    tilt: `${(((hash >> 1) % 7) - 3) * 1.6}deg`,
    lift: `${((hash >> 2) % 5) - 2}px`,
    delay: `${options.index * 16}ms`,
  };
}

function escapeLetter(letter: string): string {
  return letter.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);
}

export function ransomMarkup(text: string): string {
  let index = 0;
  return text
    .trim()
    .split(/\s+/)
    .map((word) => {
      const letters = [...word].map((letter) => {
        const style = letterStyle({ code: letter.charCodeAt(0), index });
        index += 1;
        return `<span class="r r${style.variant}" style="--tilt:${style.tilt};--lift:${style.lift};--delay:${style.delay}">${escapeLetter(letter)}</span>`;
      });
      return `<span class="word" aria-hidden="true">${letters.join("")}</span>`;
    })
    .join(" ");
}

function cutHeading(heading: HTMLElement): void {
  const text = heading.textContent ?? "";
  if (!text.trim() || heading.children.length) return;
  heading.dataset.ransom = "done";
  heading.setAttribute("aria-label", text.trim());
  heading.classList.add("ransom");
  heading.innerHTML = ransomMarkup(text);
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
