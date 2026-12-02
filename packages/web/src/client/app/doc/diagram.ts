type MermaidApi = {
  readonly initialize: (config: Readonly<Record<string, unknown>>) => void;
  readonly render: (id: string, text: string) => Promise<{ readonly svg: string }>;
};

let sequence = 0;
let loading: Promise<MermaidApi> | null = null;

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

function isMermaid(value: unknown): value is MermaidApi {
  return (
    typeof value === "object" &&
    value !== null &&
    "render" in value &&
    typeof value.render === "function" &&
    "initialize" in value &&
    typeof value.initialize === "function"
  );
}

function loadMermaid(): Promise<MermaidApi> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/assets/mermaid.js";
    script.addEventListener("load", () => {
      const mermaid = Reflect.get(window, "mermaid");
      if (!isMermaid(mermaid)) return reject(new Error("The diagram library did not load."));
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: "base",
        themeVariables,
        htmlLabels: false,
        flowchart: { htmlLabels: false },
      });
      resolve(mermaid);
    });
    script.addEventListener("error", () => reject(new Error("The diagram library did not load.")));
    document.head.append(script);
  });
  return loading;
}

export async function drawDiagrams(container: HTMLElement): Promise<void> {
  const figures = [...container.querySelectorAll<HTMLElement>("[data-diagram]")];
  if (!figures.length) return;
  const mermaid = await loadMermaid();
  for (const figure of figures) {
    sequence += 1;
    const drawn = await mermaid
      .render(`diagram-${sequence}`, figure.dataset.diagram ?? "")
      .catch(() => null);
    const target = figure.querySelector("pre");
    if (!drawn || !target) continue;
    const image = document.createElement("img");
    image.alt = "Diagram";
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawn.svg)}`;
    target.replaceWith(image);
  }
}
