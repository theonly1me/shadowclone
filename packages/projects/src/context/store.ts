import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { projectText } from "../content";
import { noHandoffYet } from "./plainText";
import { changedFiles, commitAll, runGit } from "./git";
import { redactChangedFiles } from "./files";

export function contextDirectory(options: { readonly directory: string; readonly projectId: string }): string {
  return path.join(options.directory, options.projectId, "context");
}

function seedFiles(project: { readonly name: string; readonly goal: string }): Readonly<Record<string, string>> {
  return {
    "project.md": `# ${projectText(project.name)}\n\n${projectText(project.goal)}\n\n## Where it is now\n\n${noHandoffYet}\n`,
    "instructions.md": "# Instructions\n\nRules that every agent follows in this project.\n",
    "decisions.md": "# Decisions\n\nNewest first. Each entry has its date and its reason.\n",
    "plans/.gitkeep": "",
    "sessions/.gitkeep": "",
    "files/.gitkeep": "",
  };
}

export function ensureContext(options: {
  readonly directory: string;
  readonly project: { readonly name: string; readonly goal: string };
}): string {
  if (existsSync(path.join(options.directory, ".git"))) return options.directory;
  mkdirSync(options.directory, { recursive: true, mode: 0o700 });
  for (const [file, text] of Object.entries(seedFiles(options.project))) {
    const target = path.join(options.directory, file);
    mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
    if (!existsSync(target)) writeFileSync(target, text, { mode: 0o600 });
  }
  runGit({ directory: options.directory, args: ["init", "--quiet", "--initial-branch=main"] });
  commitAll({ directory: options.directory, message: "Start the project context" });
  return options.directory;
}

export function commitContext(options: { readonly directory: string; readonly message: string }): string | null {
  if (!existsSync(path.join(options.directory, ".git"))) return null;
  redactChangedFiles({ directory: options.directory, files: changedFiles(options.directory) });
  return commitAll(options);
}
