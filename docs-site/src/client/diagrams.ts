import { cutoutPalette } from "@shadowclone/design";
import { createDiagramViewer, type DiagramSize, type DiagramView } from "./diagramViewer";

const themeVariables = {
  darkMode: false,
  background: cutoutPalette.paper,
  primaryColor: "#ffffff",
  primaryBorderColor: "#000000",
  primaryTextColor: cutoutPalette.ink,
  secondaryColor: cutoutPalette.lilac,
  tertiaryColor: cutoutPalette.paper,
  lineColor: cutoutPalette.ink,
  textColor: cutoutPalette.ink,
  fontFamily: "Archivo, system-ui, sans-serif",
  fontSize: "15px",
};

function viewBoxSize(svg: string): DiagramSize | null {
  const [, box = ""] = svg.match(/viewBox="([^"]+)"/) ?? [];
  const [, , width = 0, height = 0] = box.trim().split(/\s+/).map(Number);
  return width > 0 && height > 0 ? { width: Math.ceil(width), height: Math.ceil(height) } : null;
}

function viewerOpener(options: {
  readonly image: HTMLImageElement;
  readonly view: DiagramView;
  readonly openViewer: (view: DiagramView) => void;
}): HTMLButtonElement {
  const hint = document.createElement("span");
  hint.className = "diagram-hint";
  hint.textContent = "Open full size";
  const opener = document.createElement("button");
  opener.type = "button";
  opener.className = "diagram-open";
  opener.setAttribute("aria-label", "Open the diagram at full size");
  opener.append(options.image, hint);
  opener.addEventListener("click", () => options.openViewer(options.view));
  return opener;
}

export async function drawDiagrams(): Promise<void> {
  const figures = [...document.querySelectorAll<HTMLElement>("figure.diagram[data-diagram]")];
  if (!figures.length) return;
  const { default: mermaid } = await import("mermaid");
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "base", themeVariables, htmlLabels: false, flowchart: { htmlLabels: false } });
  const openViewer = createDiagramViewer();
  for (const [index, figure] of figures.entries()) {
    const drawn = await mermaid.render(`diagram-${index}`, figure.dataset.diagram ?? "").catch(() => null);
    const fallback = figure.querySelector("pre");
    if (!drawn || !fallback) continue;
    const image = document.createElement("img");
    image.alt = "Diagram";
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawn.svg)}`;
    const size = viewBoxSize(drawn.svg);
    if (size) {
      image.width = size.width;
      image.height = size.height;
    }
    fallback.replaceWith(viewerOpener({ image, view: { source: image.src, size }, openViewer }));
  }
}
