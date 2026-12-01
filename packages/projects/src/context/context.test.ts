import { expect, test } from "bun:test";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import { createLocalProject } from "../service";
import { projectFixture } from "../fixtures";
import { changeRemote, checkoutPointer, recordHandoff } from "./index";

const contextView = z.object({ directory: z.string(), remotes: z.array(z.string()), files: z.array(z.string()) });

function gitRepository(options: { readonly directory: string; readonly origin: string }) {
  for (const args of [["init", "--quiet"], ["remote", "add", "origin", options.origin]])
    Bun.spawnSync(["git", "-C", options.directory, ...args]);
}

function lastCommit(directory: string): string {
  return Bun.spawnSync(["git", "-C", directory, "log", "-1", "--format=%s"]).stdout.toString().trim();
}

test("a session in a linked checkout gets the context path and none of the context text", async () => {
  const f = projectFixture();
  try {
    gitRepository({ directory: f.root, origin: "git@github.com:Example/Shop.git" });
    expect(await f.owner({ operation: "link", remote: "https://github.com/example/shop" })).toEqual({
      remotes: ["github.com/example/shop"],
    });
    const view = contextView.parse(await f.owner({ operation: "context" }));
    expect(view.files).toEqual(["decisions.md", "instructions.md", "project.md"]);
    const pointer = checkoutPointer({ ...f.context, cwd: f.root });
    expect(pointer).toContain(view.directory);
    expect(pointer).toContain('"Shop"');
    expect(pointer).not.toContain(f.input.goal);
  } finally {
    f.remove();
  }
});

test("a checkout without a linked remote gets no pointer", async () => {
  const f = projectFixture();
  try {
    gitRepository({ directory: f.root, origin: "git@github.com:example/other.git" });
    expect(checkoutPointer({ ...f.context, cwd: f.root })).toBeNull();
  } finally {
    f.remove();
  }
});

test("a remote links to one project at a time", async () => {
  const f = projectFixture();
  try {
    await f.owner({ operation: "link", remote: "github.com/example/shop" });
    const second = realpathSync(mkdtempSync(path.join(os.tmpdir(), "projects-second-")));
    const other = createLocalProject({ ...f.context, input: { ...f.input, name: "Shop admin", root: second } });
    expect(() =>
      changeRemote({ ...f.context, projectId: other.project.id, remote: "git@github.com:example/shop.git", linked: true }),
    ).toThrow('linked to the project "Shop"');
  } finally {
    f.remove();
  }
});

test("an owner edit is redacted and committed, and a handoff commits what the agent wrote", async () => {
  const f = projectFixture();
  try {
    gitRepository({ directory: f.root, origin: "git@github.com:example/shop.git" });
    await f.owner({ operation: "link", remote: "github.com/example/shop" });
    const secret = "sk-" + randomBytes(24).toString("hex");
    await f.owner({ operation: "writeFile", file: "plans/cart.md", text: `# Cart\n\nKey: ${secret}\n` });
    const view = contextView.parse(await f.owner({ operation: "context" }));
    expect(readFileSync(path.join(view.directory, "plans/cart.md"), "utf8")).not.toContain(secret);
    expect(lastCommit(view.directory)).toBe("The owner edited plans/cart.md");
    writeFileSync(path.join(view.directory, "sessions/2026-12-02-claude.md"), `Next: the totals. ${secret}\n`);
    expect(recordHandoff({ ...f.context, cwd: f.root, session: "Claude Code" })).toMatch(/^[0-9a-f]{40}$/);
    expect(lastCommit(view.directory)).toBe("Handoff from Claude Code");
    expect(readFileSync(path.join(view.directory, "sessions/2026-12-02-claude.md"), "utf8")).not.toContain(secret);
    expect(recordHandoff({ ...f.context, cwd: f.root, session: "Claude Code" })).toBeNull();
  } finally {
    f.remove();
  }
});

test("the owner cannot read or write outside the project context", async () => {
  const f = projectFixture();
  try {
    for (const file of ["../project.sqlite", ".git/config", "/etc/hosts"])
      await expect(f.owner({ operation: "readFile", file })).rejects.toThrow("inside the project context");
    await expect(f.owner({ operation: "writeFile", file: "../escape.md", text: "x" })).rejects.toThrow(
      "inside the project context",
    );
  } finally {
    f.remove();
  }
});

test("removal keeps a context that has uncommitted edits", async () => {
  const f = projectFixture();
  try {
    const view = contextView.parse(await f.owner({ operation: "context" }));
    await f.owner({ operation: "archive" });
    writeFileSync(path.join(view.directory, "plans/draft.md"), "# Draft\n");
    await expect(f.owner({ operation: "remove", confirm: f.project.id })).rejects.toThrow("uncommitted edits");
    Bun.spawnSync(["git", "-C", view.directory, "clean", "-fdq"]);
    expect(await f.owner({ operation: "remove", confirm: f.project.id })).toEqual({ removed: f.project.id });
  } finally {
    f.remove();
  }
});

test("a link inside the context cannot reach a file outside it", async () => {
  const f = projectFixture();
  try {
    const view = contextView.parse(await f.owner({ operation: "context" }));
    const outsideFile = path.join(f.root, "outside.md");
    writeFileSync(outsideFile, "Outside text\n");
    symlinkSync(outsideFile, path.join(view.directory, "files/link.md"));
    await expect(f.owner({ operation: "readFile", file: "files/link.md" })).rejects.toThrow("inside the project context");
    await expect(f.owner({ operation: "writeFile", file: "files/link.md", text: "x" })).rejects.toThrow("inside the project context");
  } finally {
    f.remove();
  }
});

test("a handoff commit redacts secrets in every text file, not only Markdown", async () => {
  const f = projectFixture();
  try {
    gitRepository({ directory: f.root, origin: "git@github.com:example/shop.git" });
    await f.owner({ operation: "link", remote: "github.com/example/shop" });
    const view = contextView.parse(await f.owner({ operation: "context" }));
    const secret = "sk-" + randomBytes(24).toString("hex");
    writeFileSync(path.join(view.directory, "files/notes.txt"), `Key ${secret}\n`);
    recordHandoff({ ...f.context, cwd: f.root, session: "Codex" });
    const committed = Bun.spawnSync(["git", "-C", view.directory, "show", "HEAD:files/notes.txt"]).stdout.toString();
    expect(committed).not.toContain(secret);
  } finally {
    f.remove();
  }
});
