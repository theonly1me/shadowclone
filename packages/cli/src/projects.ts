import {
  createLocalProject,
  indexProjects,
  localProjects,
  ownerProject,
} from "@shadowclone/projects";
import { projectEngine, projectRole } from "@shadowclone/projects/browser";
import { z } from "zod";
import { runWebWizard } from "./webWizard";
import { projectTerminal } from "./projectTerminal";
import { contextUsage, projectContextCommand } from "./projectContext";
import { boardUsage, projectBoardCommand } from "./projectBoard";

export const projectsUsage =
  `${contextUsage}\n${boardUsage}\nProjects: project open [id] [--no-open] | tui [id] | list | create <name> <goal> [--root <directory>] [--lead claude|codex|mcp] [--worker claude|codex|mcp] [--allow-start] | invite <id> <lead|worker|worker-<n>> | add-worker <id> <claude|codex|mcp> | status <id> --json | action <id> <json>`;
export async function projectCommand(args: readonly string[]) {
  const [operation = "open", id, value, ...argsLeft] = args;
  if (projectContextCommand(args) || projectBoardCommand(args)) return;
  const context = localProjects();
  switch (operation) {
    case "open": {
      const positional = args.slice(1).filter((arg) => arg !== "--no-open");
      if (positional.length > 1) throw new Error(projectsUsage);
      const projectId = positional[0] ? z.uuid().parse(positional[0]) : undefined;
      return runWebWizard({ projects: true, projectId, open: !args.includes("--no-open") });
    }
    case "tui":
      return projectTerminal(id);
    case "list":
      console.log(
        JSON.stringify(await indexProjects({ ...context, root: process.cwd() }), null, 2),
      );
      return;
    case "create": {
      if (!id || !value) throw new Error(projectsUsage);
      const flags = new Map<string, string>();
      let allowStart = false;
      for (let i = 0; i < argsLeft.length; i++) {
        const flag = argsLeft[i];
        if (flag === "--allow-start") {
          allowStart = true;
          continue;
        }
        const next = argsLeft[++i];
        if (
          !flag ||
          !["--root", "--lead", "--worker"].includes(flag) ||
          !next ||
          next.startsWith("--")
        )
          throw new Error(projectsUsage);
        flags.set(flag, next);
      }
      const lead = projectEngine.parse(flags.get("--lead") ?? "claude");
      const worker = projectEngine.parse(
        flags.get("--worker") ?? (lead === "claude" ? "codex" : "claude"),
      );
      console.log(
        JSON.stringify(
          createLocalProject({
            ...context,
            input: {
              name: id,
              goal: value,
              root: flags.get("--root") ?? process.cwd(),
              lead,
              worker,
              allowStart,
            },
          }),
          null,
          2,
        ),
      );
      return;
    }
    case "invite": {
      if (!id || argsLeft.length) throw new Error(projectsUsage);
      console.log(
        JSON.stringify(
          await ownerProject({
            ...context,
            id,
            input: { operation: "invite", role: projectRole.parse(value) },
          }),
        ),
      );
      return;
    }
    case "add-worker": {
      if (!id || !value || argsLeft.length) throw new Error(projectsUsage);
      const engine = projectEngine.parse(value);
      const { role } = z
        .object({ role: projectRole })
        .parse(await ownerProject({ ...context, id, input: { operation: "addWorker", engine } }));
      if (engine !== "mcp") {
        console.log(`Added ${role}. Attach a running ${engine === "claude" ? "Claude Code" : "Codex"} session to it, or start one, on the Sessions page. A new session in a linked repository joins as its own worker without this step.`);
        return;
      }
      const invite = z
        .object({ invitation: z.string() })
        .parse(await ownerProject({ ...context, id, input: { operation: "invite", role } }));
      console.log(`Added ${role}. Give this one-time code to the IDE agent within 5 minutes: ${invite.invitation}`);
      return;
    }
    case "status":
    case "show":
    case "action": {
      if (
        !id ||
        (operation === "status" && value && value !== "--json") ||
        argsLeft.length ||
        (operation === "action" && !value)
      )
        throw new Error(projectsUsage);
      const input: unknown =
        operation !== "action" ? { operation: "read" } : JSON.parse(value ?? "");
      console.log(JSON.stringify(await ownerProject({ ...context, id, input }), null, 2));
      return;
    }
    default:
      throw new Error(projectsUsage);
  }
}
