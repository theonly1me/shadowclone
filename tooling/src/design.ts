import path from "node:path";
import { designOutputs, workspaceRoot } from "./design/outputs";

const write = process.argv.includes("--write");
const stale: string[] = [];

for (const output of await designOutputs()) {
  const target = path.join(workspaceRoot, output.file);
  const current = await Bun.file(target).text().catch(() => "");
  if (current === output.text) continue;
  if (write) await Bun.write(target, output.text);
  else stale.push(output.file);
}

if (stale.length) {
  console.error(`design: ${stale.length} generated files are stale. Run bun run design.\n${stale.join("\n")}`);
  process.exit(1);
}
console.log(write ? "design: wrote the generated look" : "design: the generated look matches the library");
