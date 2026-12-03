import { z } from "zod";
import {
  checkoutProject,
  claimStep,
  contextPointer,
  projectBoard,
  readContext,
  releaseStep,
  type ProjectContext,
} from "@shadowclone/projects";

export const projectContextInput = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("here") }),
  z.strictObject({ operation: z.literal("read"), file: z.string().min(1).max(240) }),
  z.strictObject({ operation: z.literal("board") }),
  z.strictObject({
    operation: z.literal("claim"),
    step: z.string().min(1).max(400),
    plan: z.string().max(240).default(""),
    session: z.string().min(1).max(120),
  }),
  z.strictObject({ operation: z.literal("release"), step: z.string().min(1).max(400), plan: z.string().max(240).default("") }),
]);

const advertisedProjectContextInput = z.strictObject({
  operation: z.enum(["here", "read", "board", "claim", "release"]),
  file: z.string().min(1).max(240).optional(),
  step: z.string().min(1).max(400).optional(),
  plan: z.string().max(240).optional(),
  session: z.string().min(1).max(120).optional(),
});

export const projectContextTool = {
  name: "shadowclone_project_context",
  description:
    "Find the shadowclone project that this repository belongs to. Use here for its context path and file list. Use read with a relative file, such as project.md or plans/rate-limits.md, when your sandbox blocks the path. Use board to see the plan steps that are open, claimed, or done. Before you start an open step, claim it with the start of its text and your session name, so that no other agent starts it. Release a step that you stop.",
  inputSchema: z.toJSONSchema(advertisedProjectContextInput, { io: "input" }),
};

export function runProjectContext(options: { readonly context: ProjectContext; readonly input: unknown; readonly cwd: string }) {
  const input = projectContextInput.parse(options.input);
  const view = checkoutProject({ ...options.context, cwd: options.cwd });
  if (!view) return { project: null, message: "No shadowclone project links this repository." };
  const target = { ...options.context, projectId: view.projectId };
  if (input.operation === "here")
    return { project: view.name, pointer: contextPointer({ name: view.name, directory: view.directory }), files: view.files };
  if (input.operation === "board") return { project: view.name, board: projectBoard(target) };
  if (input.operation === "claim") return claimStep({ ...target, plan: input.plan, step: input.step, session: input.session });
  if (input.operation === "release") return releaseStep({ ...target, plan: input.plan, step: input.step });
  return { project: view.name, file: input.file, text: readContext({ ...options.context, projectId: view.projectId, file: input.file }) };
}
