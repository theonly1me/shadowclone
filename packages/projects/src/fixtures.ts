import { mkdtempSync, rmSync, realpathSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { z } from "zod";
import { createProjectPaths } from "@shadowclone/core";
import { localLive, livePaths, liveId, handleLiveHook } from "@shadowclone/live";
import { createLocalProject, localProjects, ownerProject } from "./service";
import { projectSession, projectWork } from "./member";
import { projectHook } from "./membership";
import type { Engine } from "./browser";

export function projectFixture(lead: Exclude<Engine, "mcp"> = "claude") {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "projects-fixture-")));
  const paths = livePaths(root);
  const context = {
    ...localProjects(createProjectPaths({ homeDirectory: root, platform: "linux" })),
    live: localLive({ paths, enabled: async () => true, typeText: async () => false }),
  };
  const input = {
    name: "Shop",
    goal: "Test the cart",
    root,
    lead,
    worker: lead === "claude" ? ("codex" as const) : ("claude" as const),
    allowStart: true,
  };
  const project = createLocalProject({ ...context, input }).project;
  const owner = (input: unknown) => ownerProject({ ...context, id: project.id, input });
  const session = (input: unknown) => projectSession({ ...context, input });
  const work = (options: { key: string; action: unknown }) =>
    projectWork({ ...context, input: { projectId: project.id, ...options } });
  function handle(role: "lead" | "worker") {
    const engine = input[role],
      sessionId = crypto.randomUUID(),
      id = liveId({ engine, sessionId });
    const hook = (event: string, extra: Record<string, unknown> = {}) =>
      handleLiveHook({
        input: JSON.stringify({
          hook_event_name: event,
          session_id: sessionId,
          cwd: root,
          ...extra,
        }),
        context: {
          paths,
          engine,
          now: new Date(),
          environment: {},
          typeText: async () => false,
          gitFacts: async () => ({ repository: "example/shop", branch: "main" }),
          projectNotice: ({ record, event, cwd }) =>
            projectHook({
              ...context,
              liveId: record.id,
              started: record.startedAt,
              engine,
              cwd,
              event,
            }),
        },
      });
    async function enroll() {
      await hook("SessionStart");
      await owner({ operation: "attach", role, liveId: id });
      const output = JSON.stringify(await hook("UserPromptSubmit"));
      const invitation = /invitation (scproject_[0-9a-f]{64})/.exec(output)?.[1];
      if (!invitation) throw new Error("Missing project invitation.");
      const { key } = z
        .object({ key: z.string() })
        .parse(await session({ operation: "join", projectId: project.id, invitation }));
      return { key, invitation };
    }
    return { id, hook, enroll };
  }
  return {
    context,
    project,
    root,
    input,
    handle,
    owner,
    session,
    work,
    remove: () => rmSync(root, { recursive: true, force: true }),
  };
}
