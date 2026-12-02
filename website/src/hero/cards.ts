export const agents = ["Claude Code", "Codex", "Cursor", "Pi", "Antigravity", "OpenCode"] as const;
export const sharedSkills = ["Plan first", "Find the cause", "Tests that catch bugs"] as const;

const width = 512;
const height = 336;

function drawRow(options: {
  readonly context: CanvasRenderingContext2D;
  readonly skill: string;
  readonly top: number;
  readonly lit: boolean;
}): void {
  const { context, skill, top, lit } = options;
  if (lit) {
    context.fillStyle = "#9a7bff";
    context.fillRect(28, top - 30, width - 56, 42);
  }
  context.fillStyle = lit ? "#000000" : "#4b2fb0";
  context.save();
  context.translate(48, top - 9);
  context.rotate(Math.PI / 4);
  context.fillRect(-7, -7, 14, 14);
  context.restore();
  context.fillStyle = "#15121c";
  context.font = "600 26px 'IBM Plex Mono', monospace";
  context.fillText(skill, 72, top);
}

export function cardCanvas(options: { readonly agent: string; readonly lit: number | null }): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  context.fillStyle = "#ece5d8";
  context.fillRect(0, 0, width, height);
  context.strokeStyle = "#000000";
  context.lineWidth = 10;
  context.strokeRect(5, 5, width - 10, height - 10);
  context.fillStyle = "#000000";
  context.fillRect(28, 28, 150, 30);
  context.fillStyle = "#ece5d8";
  context.font = "600 18px 'IBM Plex Mono', monospace";
  context.fillText("SKILLS SYNCED", 38, 49);
  context.fillStyle = "#000000";
  context.font = "400 64px Anton, 'Arial Narrow', sans-serif";
  context.fillText(options.agent.toUpperCase(), 28, 134);
  sharedSkills.forEach((skill, index) => {
    drawRow({ context, skill, top: 196 + index * 50, lit: options.lit === index });
  });
  return canvas;
}

export const cardAspect = width / height;
