import { test, expect } from "bun:test";
import { mkdtemp, mkdir, rm, realpath } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import { createProjectPaths } from "@shadowclone/core";
import { liveId } from "@shadowclone/live";
import { projectSnapshot } from "@shadowclone/projects/browser";
import { serveBuildWizard } from "@shadowclone/web";

test("a worker thread crosses the owner board, native hooks, MCP and the CLI", async () => {
  const home = await realpath(await mkdtemp(path.join(os.tmpdir(), "project-cli-")));
  const cwd = path.join(home, "shop");
  const environment = {
    HOME: home,
    PATH: process.env.PATH,
    CODEX_HOME: path.join(home, ".codex"),
    CLAUDE_CONFIG_DIR: path.join(home, ".claude"),
  };
  const paths = createProjectPaths({ homeDirectory: home, platform: "linux" });
  await mkdir(cwd);
  const board = serveBuildWizard({ cwd, paths, projects: true });
  async function command(args: string[], input = "") {
    const child = Bun.spawn([process.execPath, path.join(import.meta.dir, "main.ts"), ...args], {
      cwd,
      env: environment,
      stdin: new Blob([input]),
      stdout: "pipe",
      stderr: "pipe",
    });
    const [exitCode, output, error] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    if (exitCode !== 0) throw new Error(error);
    return output;
  }
  async function action(options: { route: string; body: unknown }) {
    const response = await fetch(board.origin + options.route, {
      method: "POST",
      headers: {
        Origin: board.origin,
        Authorization: "Bearer " + board.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(options.body),
    });
    expect(response.status).toBe(200);
    const result: unknown = await response.json();
    return result;
  }
  async function call(options: { name: string; input: unknown }): Promise<unknown> {
    const rpc = {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: options.name, arguments: options.input },
    };
    const raw = await command(["mcp"], JSON.stringify(rpc) + "\n");
    const parsed = z
      .object({
        result: z.object({
          isError: z.literal(false),
          content: z.tuple([z.object({ text: z.string() })]),
        }),
      })
      .parse(JSON.parse(raw));
    return JSON.parse(parsed.result.content[0].text);
  }
  try {
    await command(["live", "enable"]);
    const view = projectSnapshot.parse(
      await action({
        route: "/api/projects",
        body: { name: "Store", goal: "Test the cart", root: cwd, lead: "claude", worker: "codex" },
      }),
    );
    const projectId = view.project.id,
      route = "/api/projects/" + projectId;
    const sessions = [
      { engine: "claude", role: "lead" },
      { engine: "codex", role: "worker" },
    ] as const;
    const keys = new Map<string, string>();
    for (const { engine, role } of sessions) {
      const sessionId = crypto.randomUUID();
      const hook = (event: string) =>
        command(
          ["live", "hook", engine],
          JSON.stringify({ session_id: sessionId, hook_event_name: event, cwd }),
        );
      await hook("SessionStart");
      await action({
        route,
        body: { operation: "attach", role, liveId: liveId({ engine, sessionId }) },
      });
      const invitation = /invitation (scproject_[a-f0-9]{64})/.exec(
        await hook("UserPromptSubmit"),
      )?.[1];
      expect(invitation).toBeDefined();
      const member = z.object({ key: z.string() }).parse(
        await call({
          name: "shadowclone_project",
          input: { operation: "join", projectId, invitation },
        }),
      );
      keys.set(role, member.key);
    }
    const work = (role: string, action: unknown) =>
      call({ name: "shadowclone_project_work", input: { projectId, key: keys.get(role), action } });
    const { threadId } = z.object({ threadId: z.uuid() }).parse(
      await work("lead", {
        operation: "assign",
        requestId: crypto.randomUUID(),
        title: "Totals",
        text: "Check duplicate items.",
      }),
    );
    await work("worker", { operation: "claim", threadId, requestId: crypto.randomUUID() });
    await work("worker", {
      operation: "report",
      threadId,
      text: "The cart combines both items.",
      requestId: crypto.randomUUID(),
    });
    const saved = projectSnapshot.parse(
      JSON.parse(await command(["project", "status", projectId, "--json"])),
    );
    expect(saved.threads.find((thread) => thread.id === threadId)?.state).toBe("completed");
    expect(
      saved.events
        .filter((e) => e.threadId === projectId && e.kind === "result")
        .map((e) => e.text),
    ).toEqual(["The cart combines both items."]);
  } finally {
    board.stop();
    await rm(home, { recursive: true, force: true });
  }
}, 30_000);
