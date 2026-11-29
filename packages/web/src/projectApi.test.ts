import { expect, test } from "bun:test";
import { projectSnapshot } from "@shadowclone/projects/browser";
import { browserFixture } from "./fixtures";

test("a project survives a browser restart and requires the local owner token", async () => {
  const f = await browserFixture(),
    handler = f.createHandler(),
    path = "/api/projects";
  const create = () =>
    f.request({
      path,
      body: {
        name: "Demo",
        goal: "Test checkout",
        root: f.context.cwd,
        lead: "codex",
        worker: "claude",
      },
    });
  const foreign = create();
  foreign.headers.set("origin", "https://example.invalid");
  expect((await handler(foreign)).status).toBe(403);
  const view = projectSnapshot.parse(await (await handler(create())).json());
  const route = path + "/" + view.project.id;
  expect((await handler(new Request(f.origin + route))).status).toBe(403);
  const reply = await handler(
    f.request({
      path: route,
      body: {
        operation: "message",
        text: "Read the plan.",
        threadId: view.project.id,
        requestId: crypto.randomUUID(),
      },
    }),
  );
  expect(reply.status).toBe(200);
  const reopened = projectSnapshot.parse(
    await (await f.createHandler()(f.request({ path: route }))).json(),
  );
  expect(reopened.events.at(-1)?.text).toBe("Read the plan.");
});
