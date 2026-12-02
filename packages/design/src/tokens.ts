export const cutoutPalette = {
  violet: "#9a7bff",
  lilac: "#b6a2ee",
  violetDeep: "#4b2fb0",
  night: "#0b0a10",
  nightRaised: "#16131f",
  paper: "#ece5d8",
  paperShade: "#ddd3c2",
  ink: "#15121c",
  inkSoft: "#5d5568",
} as const;

export const cutoutFonts = {
  display: '"Anton", "Arial Narrow", sans-serif',
  mono: '"IBM Plex Mono", ui-monospace, monospace',
} as const;

function cssName(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

export function cutoutTokenCss(selector: string): string {
  const colors = Object.entries(cutoutPalette).map(([key, value]) => `  --cutout-${cssName(key)}: ${value};`);
  const fonts = Object.entries(cutoutFonts).map(([key, value]) => `  --cutout-font-${key}: ${value};`);
  return `${selector} {\n${[...colors, ...fonts].join("\n")}\n}\n`;
}
