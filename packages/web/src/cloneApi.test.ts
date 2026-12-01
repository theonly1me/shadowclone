import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createProjectPaths } from "@shadowclone/core";
import { cloneApi } from "./cloneApi";
import { cloneItems } from "./cloneProtocol";

async function run(options: {
  readonly home: string;
  readonly id: string;
  readonly record: Record<string, unknown>;
}) {
  const folder = path.join(options.home, ".shadowclone", "clones", "runs", options.id);
  await mkdir(folder, { recursive: true });
  const request = {
    version: 1,
    id: options.id,
    repository: "example/shop",
    createdAt: new Date().toISOString(),
    kind: "work",
    task: "Fix the cart total",
    target: { kind: "new" },
  };
  const record = {
    branch: null,
    pull: null,
    engine: "claude",
    startedAt: null,
    updatedAt: new Date().toISOString(),
    detail: "",
    events: [],
    questions: [],
    summary: null,
    ...options.record,
  };
  await writeFile(path.join(folder, "request.json"), JSON.stringify(request));
  await writeFile(path.join(folder, "record.json"), JSON.stringify(record));
  return folder;
}

test("the queue lists an open clone question and a finished clone pull request, and answers the question", async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), "clone-api-"));
  try {
    const question = {
      id: "qabc123",
      text: "Cap the cache at 100 MB or 250 MB?",
      options: ["100 MB", "250 MB"],
      recommended: "100 MB",
      askedAt: new Date().toISOString(),
      status: "open",
      answer: null,
    };
    await run({ home, id: "aaaa1111", record: { state: "waiting", questions: [question] } });
    await run({ home, id: "bbbb2222", record: { state: "done", pull: 48 } });
    await run({ home, id: "cccc3333", record: { state: "failed" } });
    const context = {
      paths: createProjectPaths({ homeDirectory: home, platform: "linux" }),
      cwd: home,
    };
    const call = (options: {
      readonly method: string;
      readonly pathname: string;
      readonly body?: unknown;
    }) =>
      cloneApi({
        context,
        pathname: options.pathname,
        request: new Request(`http://127.0.0.1${options.pathname}`, {
          method: options.method,
          headers: { "content-type": "application/json" },
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
        }),
      });
    const listed = cloneItems.parse(
      await (await call({ method: "GET", pathname: "/api/clones" }))?.json(),
    );
    expect(listed.items.map((item) => [item.kind, item.id])).toEqual([
      ["question", "aaaa1111"],
      ["pull", "bbbb2222"],
    ]);
    expect(listed.items[1]).toMatchObject({ url: "https://github.com/example/shop/pull/48" });
    const answered = await call({
      method: "POST",
      pathname: "/api/clones/answer",
      body: { id: "aaaa1111", question: "qabc123", text: "250 MB" },
    });
    expect(answered?.status).toBe(200);
    expect(await answered?.json()).toMatchObject({ kind: "sent" });
    const refused = await call({
      method: "POST",
      pathname: "/api/clones/answer",
      body: { id: "cccc3333", question: "qabc123", text: "250 MB" },
    });
    expect(await refused?.json()).toMatchObject({ kind: "refused" });
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});
