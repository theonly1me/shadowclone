import { expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { existsSync, renameSync } from "node:fs";
import path from "node:path";
import { documentView } from "../browser";
import { withWorkspace } from "../database";
import { projectFixture } from "../fixtures";

test("a published document lands in the context folder, and an old library moves there once", async () => {
  const f = projectFixture();
  try {
    const document = documentView.parse(
      await f.owner({ operation: "publish", title: "Plan", kind: "plans", content: "# Plan\n", requestId: randomUUID() }),
    );
    const folder = path.join(f.context.directory, f.project.id);
    expect(document.file).toStartWith(path.join("context", "files", "library", "plans"));
    const subject = Bun.spawnSync(["git", "-C", path.join(folder, "context"), "log", "-1", "--format=%s"]).stdout.toString().trim();
    expect(subject).toBe("Published Plan, revision 1");
    renameSync(path.join(folder, "context", "files", "library"), path.join(folder, "library"));
    withWorkspace({
      ...f.context,
      id: f.project.id,
      run: (work) => work.db.query("UPDATE work.documents SET file=substr(file, 15)").run(),
    });
    expect(await f.owner({ operation: "document", documentId: document.id })).toMatchObject({ content: "# Plan\n", modified: false });
    expect(existsSync(path.join(folder, "library"))).toBe(false);
    expect(existsSync(path.join(folder, document.file))).toBe(true);
  } finally {
    f.remove();
  }
});
