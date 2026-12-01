let sequence = 0;

const themeVariables = {
  darkMode: true,
  background: "#10121b",
  primaryColor: "#171923",
  primaryBorderColor: "#b6a2ee",
  primaryTextColor: "#e5e4ed",
  secondaryColor: "#10121b",
  tertiaryColor: "#10121b",
  lineColor: "#929bb3",
  textColor: "#e5e4ed",
  fontFamily: "system-ui, sans-serif",
  fontSize: "14px",
};

export async function drawDiagrams(container: HTMLElement): Promise<void> {
  const figures = [...container.querySelectorAll<HTMLElement>("[data-diagram]")];
  if (!figures.length) return;
  const { default: mermaid } = await import("mermaid");
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    themeVariables,
    htmlLabels: false,
    flowchart: { htmlLabels: false },
  });
  for (const figure of figures) {
    sequence += 1;
    const source = figure.dataset.diagram ?? "";
    const drawn = await mermaid.render(`diagram-${sequence}`, source).catch(() => null);
    const target = figure.querySelector("pre");
    if (!drawn || !target) continue;
    const image = document.createElement("img");
    image.alt = "Diagram";
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawn.svg)}`;
    target.replaceWith(image);
  }
}
