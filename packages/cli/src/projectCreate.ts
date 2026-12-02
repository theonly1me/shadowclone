import type { createLocalProject } from "@shadowclone/projects";
import { type Engine, projectEngine } from "@shadowclone/projects/browser";

const valueFlags = ["--root", "--lead", "--worker"];

const engineNames: Record<Engine, string> = { claude: "Claude Code", codex: "Codex", mcp: "an IDE agent" };

export function createFlags(args: readonly string[]) {
  const flags = new Map<string, string>();
  let allowStart = false;
  for (let index = 0; index < args.length; index++) {
    const flag = args[index];
    if (flag === "--allow-start" || flag === "--json") {
      allowStart ||= flag === "--allow-start";
      continue;
    }
    const next = args[++index];
    if (!flag || !valueFlags.includes(flag) || !next || next.startsWith("--")) return null;
    flags.set(flag, next);
  }
  const lead = projectEngine.parse(flags.get("--lead") ?? "claude");
  const worker = projectEngine.parse(flags.get("--worker") ?? (lead === "claude" ? "codex" : "claude"));
  return { root: flags.get("--root") ?? process.cwd(), lead, worker, allowStart };
}

export function createdSummary(created: ReturnType<typeof createLocalProject>): string {
  const seat = (role: string): string => {
    const engine = projectEngine.safeParse(created.seats.find((entry) => entry.role === role)?.engine);
    return engine.success ? engineNames[engine.data] : "none";
  };
  return [
    `Created the project "${created.project.name}" (${created.project.id}).`,
    `Lead: ${seat("lead")}. Worker: ${seat("worker")}.`,
    `Open it with: shadowclone project open ${created.project.id}`,
    ...("linkNote" in created && created.linkNote ? [created.linkNote] : []),
  ].join("\n");
}
