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
import { createdSummary, createFlags } from "./projectCreate";

export const projectsUsage =
  `${contextUsage}\n${boardUsage}\nProjects: project open [id] [--no-open] | tui [id] | list | create <name> <goal> [--root <directory>] [--lead claude|codex|mcp] [--worker claude|codex|mcp] [--allow-start] [--json] | invite <id> <lead|worker|worker-<n>> | add-worker <id> <claude|codex|mcp> | status <id> --json | action <id> <json>`;
export async function projectCommand(args: readonly string[]) {
  const [operation = "open", id, value, ...argsLeft] = args;
  if (projectContextCommand(args) || projectBoardCommand(args)) return;
  const context = localProjects();
  switch (operation) {
    case "open": {
      const unknownFlag = args.slice(1).find((arg) => arg.startsWith("--") && arg !== "--no-open");
      if (unknownFlag) throw new Error(`Unknown flag ${unknownFlag}. To start the server without a browser, use --no-open.`);
      const positional = args.slice(1).filter((arg) => arg !== "--no-open");
      if (positional.length > 1) throw new Error(projectsUsage);
      const [requested] = positional;
      if (requested && !z.uuid().safeParse(requested).success)
        throw new Error(`"${requested}" is not a project ID. Run shadowclone project list to see your project IDs.`);
      return runWebWizard({ projects: true, projectId: requested, open: !args.includes("--no-open") });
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
      const flags = createFlags(argsLeft);
      if (!flags) throw new Error(projectsUsage);
      const created = createLocalProject({ ...context, input: { name: id, goal: value, ...flags } });
      console.log(argsLeft.includes("--json") ? JSON.stringify(created, null, 2) : createdSummary(created));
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
