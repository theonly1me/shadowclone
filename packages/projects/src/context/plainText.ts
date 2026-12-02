const linkText = /\[([^\]\n]*)\]\([^)\n]*\)/g;
const lineMarker = /^[ \t]*(?:[-*+]|\d+\.|>)[ \t]+/gm;
const emphasis = /\*\*|__|`/g;

export const noHandoffYet = "No session has written a handoff yet.";

export function plainText(markdown: string): string {
  return markdown.replace(linkText, "$1").replace(lineMarker, "").replace(emphasis, "").replace(/\s+/g, " ").trim();
}
