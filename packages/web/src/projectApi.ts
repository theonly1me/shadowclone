import {
  createLocalProject,
  dismissSighting,
  indexProjects,
  localProjects,
  ownerProject,
} from "@shadowclone/projects";
import { createInput } from "@shadowclone/projects/browser";
import { z } from "zod";

const dismissInput = z.strictObject({ operation: z.literal("dismissSuggestion"), remote: z.string().min(1).max(400) });
import type { BuildContext } from "@shadowclone/environment";
import { browserJson } from "./security";

export async function projectApi(options: {
  context: BuildContext;
  request: Request;
  pathname: string;
}) {
  const segments = options.pathname.split("/");
  if (segments[1] !== "api" || segments[2] !== "projects") return null;
  const projects = localProjects(options.context.paths);
  const id = segments[3];
  if (segments.length > 4)
    return browserJson({ status: 404, body: { error: "Unknown project action." } });
  if (options.request.method === "GET") {
    const body = id
      ? await ownerProject({ ...projects, id, input: { operation: "read" } })
      : await indexProjects({ ...projects, root: options.context.cwd });
    return browserJson({ body });
  }
  if (
    options.request.method !== "POST" ||
    options.request.headers.get("content-type") !== "application/json"
  )
    return browserJson({ status: 415, body: { error: "Expected a JSON project action." } });
  const input: unknown = await options.request.json();
  const dismissal = dismissInput.safeParse(input);
  if (!id && dismissal.success) {
    dismissSighting({ ...projects, remote: dismissal.data.remote });
    return browserJson({ body: { dismissed: dismissal.data.remote } });
  }
  return browserJson({
    body: id
      ? await ownerProject({ ...projects, id, input })
      : createLocalProject({ ...projects, input: createInput.parse(input) }),
  });
}
