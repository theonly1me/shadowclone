import { z } from "zod";
import { checkoutProject, contextPointer, readContext, type ProjectContext } from "@shadowclone/projects";

export const projectContextInput = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("here") }),
  z.strictObject({ operation: z.literal("read"), file: z.string().min(1).max(240) }),
]);

export const projectContextTool = {
  name: "shadowclone_project_context",
  description:
    "Find the shadowclone project that this repository belongs to. Use here for its context path and file list. Use read with a relative file, such as project.md or plans/rate-limits.md, when your sandbox blocks the path.",
  inputSchema: z.toJSONSchema(projectContextInput, { io: "input" }),
};

export function runProjectContext(options: { readonly context: ProjectContext; readonly input: unknown; readonly cwd: string }) {
  const input = projectContextInput.parse(options.input);
  const view = checkoutProject({ ...options.context, cwd: options.cwd });
  if (!view) return { project: null, message: "No shadowclone project links this repository." };
  if (input.operation === "here")
    return { project: view.name, pointer: contextPointer({ name: view.name, directory: view.directory }), files: view.files };
  return { project: view.name, file: input.file, text: readContext({ ...options.context, projectId: view.projectId, file: input.file }) };
}
