import { expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { projectFixture } from "../fixtures";
import { openContext } from "./index";
import { projectSessionNotice } from "./session";

test("a linked session gets the pointer at start and commits its handoff at stop", async () => {
  const f = projectFixture();
  try {
    for (const args of [["init", "--quiet"], ["remote", "add", "origin", "git@github.com:example/shop.git"]])
      Bun.spawnSync(["git", "-C", f.root, ...args]);
    await f.owner({ operation: "link", remote: "github.com/example/shop" });
    const notice = (event: string) =>
      projectSessionNotice({ ...f.context, event, cwd: f.root, session: "Codex session live-1234abcd" });
    expect(notice("SessionStart")).toContain("Read project.md first");
    expect(notice("UserPromptSubmit")).toBeNull();
    const { directory } = openContext({ ...f.context, projectId: f.project.id });
    writeFileSync(path.join(directory, "sessions/handoff.md"), "Next: totals.\n");
    expect(notice("Stop")).toBeNull();
    const subject = Bun.spawnSync(["git", "-C", directory, "log", "-1", "--format=%s"]).stdout.toString().trim();
    expect(subject).toBe("Handoff from Codex session live-1234abcd");
  } finally {
    f.remove();
  }
});
