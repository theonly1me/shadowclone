import { expect, test } from "bun:test";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createProjectPaths } from "@shadowclone/core";
import { createLocalProject, localProjects, ownerProject } from "@shadowclone/projects";
import { boardProjects } from "./projects";

test("the board lists each project's open steps, claims, and open decisions", async () => {
  const home = realpathSync(mkdtempSync(path.join(os.tmpdir(), "mcp-projects-")));
  try {
    const context = localProjects(createProjectPaths({ homeDirectory: home, platform: "linux" }));
    const { project } = createLocalProject({ ...context, input: { name: "Kitebird", goal: "Gyms", root: home, lead: "claude", worker: "codex", allowStart: false } });
    const fence = "```";
    const plan = `---\ntitle: Limits\n---\n\n${fence}decision D1\nRedis down?\n- Through (recommended): Up.\n- Reject: Hold.\n${fence}\n\n- [x] Add the limiter.\n- [ ] Return Retry-After.\n- [ ] Add the header test.\n`;
    await ownerProject({ ...context, id: project.id, input: { operation: "writeFile", file: "plans/limits.md", text: plan } });
    await ownerProject({ ...context, id: project.id, input: { operation: "claimStep", plan: "", step: "Return Retry" } });
    expect(boardProjects(context.directory)).toEqual([
      { id: project.id, name: "Kitebird", open: ["Add the header test."], openCount: 1, taken: [{ step: "Return Retry-After.", session: "The owner" }], decisions: 1 },
    ]);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
