import { expect, test } from "bun:test";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { documentView } from "./browser";
import { projectFixture } from "./fixtures";

test("published documents and local edit previews redact generated credentials", async () => {
  const f = projectFixture();
  try {
    const google = "AIza" + randomBytes(20).toString("hex").slice(0, 35);
    const model = "sk-" + randomBytes(24).toString("hex");
    const { invitation, key } = await f.handle("lead").enroll();
    const document = documentView.parse(
      await f.owner({
        operation: "publish",
        title: "Example",
        kind: "evidence",
        content: [google, model, invitation, key].join("\n"),
        requestId: randomUUID(),
      }),
    );
    const file = path.join(f.context.directory, f.project.id, document.file);
    const saved = readFileSync(file, "utf8");
    for (const value of [google, model, invitation, key]) expect(saved).not.toContain(value);
    expect(saved).toContain("[redacted:project-credential]");
    writeFileSync(file, model);
    const preview = await f.work({
      key,
      action: { operation: "document", documentId: document.id },
    });
    expect(preview).toMatchObject({ modified: true, content: "sk-...[redacted:llm-api-key]" });
    expect(readFileSync(file, "utf8")).toBe(model);
  } finally {
    f.remove();
  }
});

test("a different byte sequence that decodes to the same text counts as a local edit", async () => {
  const f = projectFixture();
  try {
    const document = documentView.parse(
      await f.owner({
        operation: "publish",
        title: "Encoding",
        kind: "evidence",
        content: "\uFFFD",
        requestId: randomUUID(),
      }),
    );
    const file = path.join(f.context.directory, f.project.id, document.file);
    writeFileSync(file, Buffer.from([0xff]));
    expect(await f.owner({ operation: "document", documentId: document.id })).toMatchObject({
      modified: true,
    });
    await f.owner({ operation: "archive" });
    await expect(f.owner({ operation: "remove", confirm: f.project.id })).rejects.toThrow("edited");
    expect([...readFileSync(file)]).toEqual([0xff]);
  } finally {
    f.remove();
  }
});
