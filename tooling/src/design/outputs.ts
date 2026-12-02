import path from "node:path";
import { cutoutTokenCss } from "@shadowclone/design";

export const workspaceRoot = path.resolve(import.meta.dir, "../../..");
const fontsFolder = path.join(workspaceRoot, "packages/design/fonts");

const embeddedFonts = [
  { family: "Anton", weight: "400", file: "anton.woff2" },
  { family: "IBM Plex Mono", weight: "400", file: "plex-mono-400.woff2" },
] as const;

export const embeddedLicenses = ["OFL-anton.txt", "OFL-plex-mono.txt"] as const;

async function fontFaces(): Promise<string> {
  const faces = await Promise.all(
    embeddedFonts.map(async (font) => {
      const bytes = await Bun.file(path.join(fontsFolder, font.file)).arrayBuffer();
      const data = Buffer.from(bytes).toString("base64");
      return `@font-face { font-family: "${font.family}"; font-style: normal; font-weight: ${font.weight}; font-display: swap; src: url(data:font/woff2;base64,${data}) format("woff2"); }`;
    }),
  );
  return faces.join("\n");
}

function templateModule(options: { readonly faces: string; readonly tokens: string }): string {
  return `export const cutoutFaces = ${JSON.stringify(options.faces)};\nexport const cutoutTokens = ${JSON.stringify(options.tokens)};\n`;
}

export type DesignOutput = { readonly file: string; readonly text: string };

export async function designOutputs(): Promise<readonly DesignOutput[]> {
  const faces = await fontFaces();
  const tokens = cutoutTokenCss(":root");
  const template = templateModule({ faces, tokens });
  const licenses = await Promise.all(
    embeddedLicenses.map(async (name) => ({ name, text: await Bun.file(path.join(fontsFolder, name)).text() })),
  );
  const folders = ["packages/hub/src/board/view", "skills/plan-with-review-page/assets/fonts", "skills/guided-pr-review/assets/fonts"];
  const favicon = await Bun.file(path.join(workspaceRoot, "packages/design/assets/favicon.svg")).text();
  return [
    { file: "packages/hub/src/board/view/fonts.css", text: `${faces}\n\n${tokens}` },
    { file: "packages/web/src/client/assets/favicon.svg", text: favicon },
    { file: "prototype/favicon.svg", text: favicon },
    { file: "skills/plan-with-review-page/assets/fonts/cutout.mjs", text: template },
    { file: "skills/guided-pr-review/assets/fonts/cutout.mjs", text: template },
    ...folders.flatMap((folder) => licenses.map((license) => ({ file: `${folder}/${license.name}`, text: license.text }))),
  ];
}
