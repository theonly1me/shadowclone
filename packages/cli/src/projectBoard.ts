import { checkoutProject, claimStep, listProjects, projectBoard, projectStore, releaseStep } from "@shadowclone/projects";

export const boardUsage =
  "Project board: project board [project] | project claim <step> [--plan <plan>] [--as <name>] [--project <project>] | project release <step> [--plan <plan>] [--project <project>]";

function flags(args: readonly string[]): { readonly positional: string[]; readonly named: ReadonlyMap<string, string> } {
  const positional: string[] = [];
  const named = new Map<string, string>();
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index] ?? "";
    if (!flag.startsWith("--")) {
      positional.push(flag);
      continue;
    }
    const value = args[index + 1];
    if (!["--plan", "--as", "--project"].includes(flag) || value === undefined) throw new Error(boardUsage);
    named.set(flag, value);
    index += 1;
  }
  return { positional, named };
}

function projectId(query: string | undefined): string {
  const store = projectStore();
  if (!query) {
    const view = checkoutProject({ ...store, cwd: process.cwd() });
    if (!view) throw new Error("No project links this repository. Name the project with --project.");
    return view.projectId;
  }
  const found = listProjects(store).find((project) => project.id === query || project.name.toLowerCase() === query.toLowerCase());
  if (!found) throw new Error(`No project is named "${query}".`);
  return found.id;
}

export function projectBoardCommand(args: readonly string[]): boolean {
  const [operation, ...rest] = args;
  if (operation !== "board" && operation !== "claim" && operation !== "release") return false;
  const { positional, named } = flags(rest);
  if (operation === "board") {
    if (positional.length > 1) throw new Error(boardUsage);
    const items = projectBoard({ ...projectStore(), projectId: projectId(positional[0]) });
    for (const item of items) {
      const state = item.done ? "done" : item.claim ? `claimed by ${item.claim.session}` : "open";
      console.log(`[${state}] ${item.step} (${item.plan})`);
    }
    if (!items.length) console.log("No plan steps yet.");
    return true;
  }
  const [step, ...extra] = positional;
  if (!step || extra.length) throw new Error(boardUsage);
  const target = { ...projectStore(), projectId: projectId(named.get("--project")), plan: named.get("--plan") ?? "", step };
  if (operation === "release") {
    const released = releaseStep(target);
    console.log(released.released ? `Released "${released.step}" in ${released.plan}.` : `"${released.step}" was not claimed.`);
    return true;
  }
  const session = named.get("--as") ?? process.env.SHADOWCLONE_SESSION_NAME;
  if (!session) throw new Error('Name your session with --as, for example --as "Codex in kitebird-api", so that other agents know who took the step.');
  const result = claimStep({ ...target, session });
  if (!result.claimed) throw new Error(`"${result.step}" is already claimed by ${result.by}. Choose another open step.`);
  console.log(`Claimed "${result.step}" in ${result.plan} as ${result.by}.`);
  return true;
}
