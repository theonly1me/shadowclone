export { cutHeadings, letterStyle, ransomWords, restoreHeadings, watchHeadings, type LetterStyle, type RansomLetter } from "./ransom";
export { skinSelects, watchSelects } from "./pick";
export { cutoutFonts, cutoutPalette, cutoutTokenCss } from "./tokens";

export function mountCutout(): void {
  document.documentElement.dataset.theme = "cutout";
}
