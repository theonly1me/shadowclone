import { z } from "zod";
export const projectRole = z.enum(["lead", "worker"]);
export const projectEngine = z.enum(["claude", "codex", "mcp"]);
export const documentKind = z.enum(["designs", "plans", "decisions", "evidence"]);
