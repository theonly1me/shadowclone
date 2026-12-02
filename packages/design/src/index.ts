export { cutHeadings, letterStyle, ransomMarkup, restoreHeadings, watchHeadings, type LetterStyle } from "./ransom";
export { skinSelects, watchSelects } from "./pick";

export function mountCutout(): void {
  document.documentElement.dataset.theme = "cutout";
}
