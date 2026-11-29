import { expect, test } from "bun:test";
import { unlinkSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { projectFixture } from "./fixtures";
import { documentView } from "./browser";
import { createLocalProject, ownerProject } from "./service";
import type { Launcher } from "./launcher";

test("a document has immutable revisions and guarded deletion", async () => {
  const f = projectFixture();
  try {
    const input = {
      operation: "publish",
      title: "Plan",
      kind: "plans",
      content: "Baseline",
      requestId: crypto.randomUUID(),
    };
    const first = documentView.parse(await f.owner(input));
    await f.owner({
      ...input,
      documentId: first.id,
      revision: 1,
      content: "Correction",
      requestId: crypto.randomUUID(),
    });
    await expect(
      f.owner({ ...input, documentId: first.id, revision: 1, requestId: crypto.randomUUID() }),
    ).rejects.toThrow("Reload");
    expect(
      await f.owner({ operation: "document", documentId: first.id, revision: 1 }),
    ).toMatchObject({ content: "Baseline" });
    await f.owner({
      operation: "accept",
      documentId: first.id,
      revision: 1,
      requestId: crypto.randomUUID(),
    });
    expect(await f.owner({ operation: "read" })).toMatchObject({
      acceptedPlan: { id: first.id, revision: 1 },
    });
    const file = path.join(f.context.directory, f.project.id, first.file);
    writeFileSync(file, "Manual edit");
    await f.owner({ operation: "archive" });
    await expect(f.owner({ operation: "remove", confirm: f.project.id })).rejects.toThrow("edited");
    expect(readFileSync(file, "utf8")).toBe("Manual edit");
    writeFileSync(file, "Baseline");
    await f.owner({ operation: "remove", confirm: f.project.id });
    expect(existsSync(file)).toBe(false);
  } finally {
    f.remove();
  }
});
test("one reservation survives concurrent starts, launch failure and reopening", async () => {
  const f = projectFixture();
  try {
    let starts = 0;
    const launch: Launcher = async () => {
      starts++;
      throw new Error("Missing terminal");
    };
    const start = () =>
      ownerProject({
        ...f.context,
        launch,
        id: f.project.id,
        input: { operation: "start", role: "worker" },
      });
    const result = await Promise.allSettled([start(), start()]);
    expect(result.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(starts).toBe(1);
    await start();
    expect(starts).toBe(1);
    const disabled = createLocalProject({
      ...f.context,
      input: { ...f.input, allowStart: false },
    }).project;
    await expect(
      ownerProject({
        ...f.context,
        launch,
        id: disabled.id,
        input: { operation: "start", role: "worker" },
      }),
    ).rejects.toThrow("allow local launch");
    expect(starts).toBe(1);
  } finally {
    f.remove();
  }
});

test("a missing or empty catalog cannot replace saved history", async () => {
  const f = projectFixture();
  try {
    const catalog = path.join(f.context.directory, "catalog.sqlite");
    writeFileSync(catalog, "");
    expect(() => createLocalProject({ ...f.context, input: f.input })).toThrow("catalog is empty");
    unlinkSync(catalog);
    expect(() => createLocalProject({ ...f.context, input: f.input })).toThrow(
      "catalog is missing",
    );
    expect(existsSync(path.join(f.context.directory, f.project.id, "project.sqlite"))).toBe(true);
  } finally {
    f.remove();
  }
});
