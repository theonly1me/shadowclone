import { expect, test } from "bun:test";
import { mkdir, mkdtemp, realpath, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { z } from "zod";

const toolReply = z.object({ result: z.object({ content: z.array(z.object({ text: z.string() })) }) });

async function sandbox() {
  const home = await realpath(await mkdtemp(path.join(os.tmpdir(), "project-context-cli-")));
  const shop = path.join(home, "shop");
  const other = path.join(home, "other");
  await mkdir(shop);
  await mkdir(other);
  for (const [directory, origin] of [
    [shop, "git@github.com:Example/Shop.git"],
    [other, "https://github.com/example/other.git"],
  ] as const) {
    Bun.spawnSync(["git", "-C", directory, "init", "--quiet"]);
    Bun.spawnSync(["git", "-C", directory, "remote", "add", "origin", origin]);
  }
  async function command(options: { readonly cwd: string; readonly args: readonly string[]; readonly input?: string }) {
    const child = Bun.spawn([process.execPath, path.join(import.meta.dir, "main.ts"), ...options.args], {
      cwd: options.cwd,
      stdin: new Blob([options.input ?? ""]),
      env: { HOME: home, PATH: process.env.PATH, CODEX_HOME: path.join(home, ".codex"), CLAUDE_CONFIG_DIR: path.join(home, ".claude") },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [exitCode, output, error] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    return { exitCode, output: output.trim(), error: error.trim() };
  }
  return { home, shop, other, command, remove: () => rm(home, { recursive: true, force: true }) };
}

test("a new project links its checkout, and any agent there can resume it by path", async () => {
  const box = await sandbox();
  try {
    expect((await box.command({ cwd: box.shop, args: ["project", "create", "Shop", "Sell climbing gear"] })).exitCode).toBe(0);
    const here = await box.command({ cwd: box.shop, args: ["project", "here"] });
    const contextDirectory = path.join(box.home, ".shadowclone", "projects");
    expect(here.output).toContain('the shadowclone project "Shop"');
    expect(here.output).toContain(contextDirectory);
    expect(here.output).not.toContain("Sell climbing gear");
    expect((await box.command({ cwd: box.other, args: ["resume", "shop"] })).output).toBe(here.output);
    expect((await box.command({ cwd: box.shop, args: ["resume"] })).output).toBe(here.output);
  } finally {
    await box.remove();
  }
}, 30_000);

test("an unlinked checkout gets no pointer until the owner links it", async () => {
  const box = await sandbox();
  try {
    await box.command({ cwd: box.shop, args: ["project", "create", "Shop", "Sell climbing gear"] });
    expect((await box.command({ cwd: box.other, args: ["project", "here"] })).output).toBe(
      "No shadowclone project links this repository.",
    );
    const resume = await box.command({ cwd: box.other, args: ["resume"] });
    expect(resume.exitCode).not.toBe(0);
    expect(resume.error).toContain("No project links this repository");
    expect((await box.command({ cwd: box.other, args: ["project", "link", "Shop"] })).output).toBe(
      "Shop links: github.com/example/other, github.com/example/shop",
    );
    expect((await box.command({ cwd: box.other, args: ["project", "here"] })).output).toContain('"Shop"');
    expect((await box.command({ cwd: box.other, args: ["project", "unlink", "Shop", "github.com/example/other"] })).output).toBe(
      "Shop links: github.com/example/shop",
    );
  } finally {
    await box.remove();
  }
}, 30_000);

test("a sandboxed agent reads the linked project's files through MCP", async () => {
  const box = await sandbox();
  try {
    await box.command({ cwd: box.shop, args: ["project", "create", "Shop", "Sell climbing gear"] });
    const call = async (input: unknown) => {
      const request = { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "shadowclone_project_context", arguments: input } };
      const { output } = await box.command({ cwd: box.shop, args: ["mcp"], input: `${JSON.stringify(request)}\n` });
      const reply = toolReply.parse(JSON.parse(output.split("\n")[0] ?? "{}"));
      return reply.result.content.map((entry) => entry.text).join("\n");
    };
    expect(await call({ operation: "here" })).toContain("decisions.md");
    expect(await call({ operation: "read", file: "project.md" })).toContain("Sell climbing gear");
    expect(await call({ operation: "read", file: "../catalog.sqlite" })).toContain("inside the project context");
  } finally {
    await box.remove();
  }
}, 30_000);
