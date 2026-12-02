import { expect, test } from "bun:test";
import { browserFixture } from "./fixtures";
import { editorSettingsSchema } from "./editorSettingsProtocol";

test("turning build naming off holds when the editor opens again", async () => {
  const fixture = await browserFixture();
  const read = async (handler: ReturnType<typeof fixture.createHandler>) =>
    editorSettingsSchema.parse(await (await handler(fixture.request({ path: "/api/editor-settings" }))).json());

  expect(await read(fixture.createHandler())).toEqual({ buildNaming: true });
  const saved = await fixture.createHandler()(fixture.request({ path: "/api/editor-settings", body: { buildNaming: false } }));
  expect(saved.status).toBe(200);
  expect(await read(fixture.createHandler())).toEqual({ buildNaming: false });
});

test("a setting outside the schema is refused and changes nothing", async () => {
  const fixture = await browserFixture();
  const handler = fixture.createHandler();
  const refused = await handler(fixture.request({ path: "/api/editor-settings", body: { buildNaming: "off" } }));

  expect(refused.status).toBe(400);
  expect(editorSettingsSchema.parse(await (await handler(fixture.request({ path: "/api/editor-settings" }))).json())).toEqual({ buildNaming: true });
});
