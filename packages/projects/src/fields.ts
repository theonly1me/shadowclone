import { z } from "zod";
export const projectRole = z.string().regex(/^(?:lead|worker(?:-[1-9][0-9]{0,3})?)$/, "Use lead, worker, or worker-<number>.");
export const projectEngine = z.enum(["claude", "codex", "mcp"]);
export const documentKind = z.enum(["designs", "plans", "decisions", "evidence"]);
export function isWorker(actor: string): boolean {
  return actor !== "lead" && actor !== "owner";
}
