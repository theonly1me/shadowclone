import { expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { projectSnapshot } from "./browser";
import { claimStep, projectBoard, releaseStep } from "./context/board";
import { contextSummary } from "./contextViews";
import { projectFixture } from "./fixtures";
import { joinCheckout } from "./members";
import { projectHook } from "./membership";

const member = z.object({ key: z.string() });
const threadResult = z.object({ threadId: z.uuid() });

function linkedFixture() {
  const f = projectFixture();
  Bun.spawnSync(["git", "-C", f.root, "init", "--quiet"]);
  Bun.spawnSync(["git", "-C", f.root, "remote", "add", "origin", "git@github.com:example/shop.git"]);
  const join = async (index: number) => {
    const note = joinCheckout({
      ...f.context,
      cwd: f.root,
      liveId: `live-0000000${index}`,
      started: "2026-12-02T10:00:00Z",
      engine: index % 2 ? "codex" : "claude",
    });
    const invitation = /invitation (scproject_[0-9a-f]{64})/.exec(note ?? "")?.[1];
    if (!invitation) throw new Error("Missing invitation.");
    return member.parse(await f.session({ operation: "join", projectId: f.project.id, invitation })).key;
  };
  return { f, join };
}

async function updates(f: ReturnType<typeof projectFixture>): Promise<string[]> {
  const view = projectSnapshot.parse(await f.owner({ operation: "read" }));
  return view.events.filter((entry) => entry.kind === "update").map((entry) => entry.text);
}

test("the first session of the lead engine becomes the lead, the others join as workers, and the lead hears each worker", async () => {
  const { f, join } = linkedFixture();
  try {
    await f.owner({ operation: "link", remote: "github.com/example/shop" });
    for (const index of [1, 2, 3]) await join(index);
    const view = projectSnapshot.parse(await f.owner({ operation: "read" }));
    expect(view.seats.map((seat) => [seat.role, seat.state])).toEqual([
      ["lead", "connected"],
      ["worker", "empty"],
      ["worker-2", "connected"],
      ["worker-3", "connected"],
    ]);
    expect(view.seats.find((seat) => seat.role === "lead")?.liveId).toBe("live-00000002");
    expect(await updates(f)).toHaveLength(2);
    expect(joinCheckout({ ...f.context, cwd: f.root, liveId: "live-00000001", started: "x", engine: "codex" })).toBeNull();
  } finally {
    f.remove();
  }
});

test("each worker sees only its own thread, and each report reaches the lead", async () => {
  const { f, join } = linkedFixture();
  try {
    await f.owner({ operation: "link", remote: "github.com/example/shop" });
    const lead = await f.handle("lead").enroll();
    const keys = [await join(1), await join(2), await join(3)];
    const roles = ["worker-2", "worker-3", "worker-4"];
    const threads: string[] = [];
    for (const recipient of roles) {
      const action = { operation: "assign", recipient, title: `Task for ${recipient}`, text: "Check it.", requestId: crypto.randomUUID() };
      threads.push(threadResult.parse(await f.work({ key: lead.key, action })).threadId);
    }
    for (const [index, key] of keys.entries()) {
      const view = projectSnapshot.parse(await f.work({ key, action: { operation: "read" } }));
      expect(view.threads.map((thread) => thread.title)).toEqual([`Task for ${roles[index]}`]);
      const threadId = threads[index];
      await f.work({ key, action: { operation: "claim", threadId, requestId: crypto.randomUUID() } });
      await f.work({ key, action: { operation: "report", threadId, text: `Done by ${roles[index]}`, requestId: crypto.randomUUID() } });
    }
    const [first] = keys;
    await expect(
      f.work({ key: first ?? "", action: { operation: "message", threadId: threads[1], text: "Hi", requestId: crypto.randomUUID() } }),
    ).rejects.toThrow("another member");
    const view = projectSnapshot.parse(await f.owner({ operation: "read" }));
    expect(view.events.filter((entry) => entry.kind === "result").map((entry) => entry.text)).toEqual(
      roles.map((role) => `Done by ${role}`),
    );
  } finally {
    f.remove();
  }
});

test("the lead gets an update when a worker takes, gives back, and finishes a board step", async () => {
  const f = projectFixture();
  try {
    const { directory } = contextSummary.parse(await f.owner({ operation: "overview" }));
    const plan = path.join(directory, "plans/cart.md");
    writeFileSync(plan, "---\ntitle: Cart\n---\n\n- [ ] Add totals\n- [ ] Add tax\n");
    const board = { ...f.context, projectId: f.project.id, plan: "" };
    claimStep({ ...board, step: "Add totals", session: "Codex in shop" });
    claimStep({ ...board, step: "Add tax", session: "Claude Code in shop" });
    releaseStep({ ...board, step: "Add tax" });
    writeFileSync(plan, "---\ntitle: Cart\n---\n\n- [x] Add totals\n- [ ] Add tax\n");
    expect(projectBoard({ ...f.context, projectId: f.project.id }).filter((item) => item.claim)).toEqual([]);
    expect(await updates(f)).toEqual([
      'Codex in shop took "Add totals" in Cart.',
      'Claude Code in shop took "Add tax" in Cart.',
      'Claude Code in shop gave back "Add tax".',
      'Codex in shop finished "Add totals".',
    ]);
  } finally {
    f.remove();
  }
});

test("a worker that ends its session gives back its steps, and a lead assign with no recipient names the ready workers", async () => {
  const { f, join } = linkedFixture();
  try {
    await f.owner({ operation: "link", remote: "github.com/example/shop" });
    const lead = await f.handle("lead").enroll();
    await join(1);
    const { directory } = contextSummary.parse(await f.owner({ operation: "overview" }));
    writeFileSync(path.join(directory, "plans/cart.md"), "- [ ] Add totals\n");
    claimStep({ ...f.context, projectId: f.project.id, plan: "", step: "Add totals", session: "worker-2" });
    projectHook({ ...f.context, liveId: "live-00000001", started: "2026-12-02T10:00:00Z", engine: "codex", cwd: f.root, event: "SessionEnd" });
    expect(projectBoard({ ...f.context, projectId: f.project.id }).map((item) => item.claim)).toEqual([null]);
    expect((await updates(f)).at(-1)).toBe('worker-2 ended its session and gave back "Add totals".');
    const assign = { operation: "assign", title: "Tax", text: "Check tax.", requestId: crypto.randomUUID() };
    await expect(f.work({ key: lead.key, action: assign })).rejects.toThrow("Attach or start the recipient first.");
    await join(3);
    await expect(f.work({ key: lead.key, action: { ...assign, requestId: crypto.randomUUID() } })).rejects.toThrow(
      "choose a recipient: worker-3",
    );
  } finally {
    f.remove();
  }
});
