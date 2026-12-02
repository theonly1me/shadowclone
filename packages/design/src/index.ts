export { cutHeadings, letterStyle, ransomWords, restoreHeadings, watchHeadings, type LetterStyle, type RansomLetter } from "./ransom";
export { skinSelects, watchSelects } from "./pick";

export function mountCutout(): void {
  document.documentElement.dataset.theme = "cutout";
}
