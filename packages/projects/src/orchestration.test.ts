import { expect, test } from "bun:test";
import { z } from "zod";
import { projectFixture } from "./fixtures";
import { projectSnapshot } from "./browser";
const threadResult = z.object({ threadId: z.uuid() });
const eventResult = z.object({ id: z.uuid() });
for (const engine of ["claude", "codex"] as const) {
  test(engine + " leads a scoped assignment and two worker conversations", async () => {
    const f = projectFixture(engine);
    try {
      const lead = f.handle("lead"),
        worker = f.handle("worker");
      const leadMember = await lead.enroll(),
        workerMember = await worker.enroll();
      const work = (action: unknown) => f.work({ key: workerMember.key, action });
      const assign = {
        operation: "assign",
        requestId: crypto.randomUUID(),
        title: "Cart",
        text: "Test a clear cart",
      };
      const { threadId } = threadResult.parse(
        await f.work({ key: leadMember.key, action: assign }),
      );
      expect(await f.work({ key: leadMember.key, action: assign })).toEqual({ threadId });
      await expect(
        f.work({ key: leadMember.key, action: { ...assign, text: "Other work" } }),
      ).rejects.toThrow("different action");
      const timing = {
        operation: "thread",
        requestId: crypto.randomUUID(),
        title: "Timing",
        recipient: "worker",
      };
      await expect(f.owner(timing)).rejects.toThrow("Send work and context to the lead");
      const second = threadResult.parse(await f.work({ key: leadMember.key, action: timing }));
      const step = eventResult.parse(
        await f.session({ operation: "inbox", key: workerMember.key, projectId: f.project.id }),
      );
      await f.session({
        operation: "ack",
        key: workerMember.key,
        projectId: f.project.id,
        eventId: step.id,
      });
      await work({ operation: "claim", threadId, requestId: crypto.randomUUID() });
      await expect(
        work({
          operation: "message",
          threadId: second.threadId,
          text: "Wrong topic",
          replyTo: step.id,
          requestId: crypto.randomUUID(),
        }),
      ).rejects.toThrow("original message");
      await work({
        operation: "message",
        threadId: second.threadId,
        text: "Measure warm starts.",
        requestId: crypto.randomUUID(),
      });
      const question = z.object({ decisionId: z.uuid() }).parse(
        await work({
          operation: "ask",
          threadId,
          text: "Keep current behavior?",
          requestId: crypto.randomUUID(),
        }),
      );
      const report = {
        operation: "report",
        threadId,
        text: "Cart is empty.",
        requestId: crypto.randomUUID(),
      };
      await work(report);
      const leadView = z
        .object({ events: z.array(z.object({ kind: z.string(), text: z.string() })) })
        .parse(await f.work({ key: leadMember.key, action: { operation: "read" } }));
      expect(leadView.events.filter((e) => e.kind === "question").map((e) => e.text)).toEqual([
        "Keep current behavior?",
      ]);
      await expect(
        work({ operation: "answer", ...question, text: "Yes", requestId: crypto.randomUUID() }),
      ).rejects.toThrow();
      await f.owner({
        operation: "answer",
        ...question,
        text: "Keep it",
        requestId: crypto.randomUUID(),
      });
      await work(report);
      await work(report);
      const view = projectSnapshot.parse(await f.owner({ operation: "read" }));
      expect(view.events.filter((e) => e.kind === "result")).toHaveLength(1);
      expect(view.events.find((e) => e.text === "Measure warm starts.")?.threadId).toBe(
        second.threadId,
      );
      expect(view.threads.find((t) => t.id === threadId)?.state).toBe("completed");
      expect(await f.context.live.pairs()).toHaveLength(1);
      await expect(
        f.session({
          operation: "join",
          projectId: f.project.id,
          invitation: workerMember.invitation,
        }),
      ).rejects.toThrow();
      expect(JSON.stringify(view)).not.toContain(workerMember.key);
      await f.owner({ operation: "detach", role: "worker" });
      await expect(work({ operation: "read" })).rejects.toThrow("membership");
      expect(await f.context.live.pairs()).toHaveLength(0);
    } finally {
      f.remove();
    }
  });
}
test("session hooks require the selected session, project root and a top-level event", async () => {
  const f = projectFixture();
  try {
    const lead = f.handle("lead");
    await lead.hook("SessionStart");
    await f.owner({ operation: "attach", role: "lead", liveId: lead.id });
    expect(await lead.hook("UserPromptSubmit", { agent_id: "child" })).toBeNull();
    expect(await lead.hook("UserPromptSubmit", { cwd: os.tmpdir() })).toBeNull();
    expect(await f.handle("lead").hook("SessionStart")).toBeNull();
    expect(await lead.hook("UserPromptSubmit")).not.toBeNull();
  } finally {
    f.remove();
  }
});
import os from "node:os";

test("scope changes and reassignment keep stale results out of the current attempt", async () => {
  const f = projectFixture();
  try {
    const lead = await f.handle("lead").enroll();
    const { key } = await f.handle("worker").enroll();
    const work = (action: unknown) => f.work({ key, action });
    const { threadId } = threadResult.parse(
      await f.work({
        key: lead.key,
        action: { operation: "assign", title: "Cart", text: "Test empty cart", requestId: crypto.randomUUID() },
      }),
    );
    await work({ operation: "claim", threadId, requestId: crypto.randomUUID() });
    await f.owner({
      operation: "scope",
      goal: "Test a full cart",
      revision: 1,
      requestId: crypto.randomUUID(),
    });
    await f.owner({ operation: "reassign", threadId, requestId: crypto.randomUUID() });
    await work({ operation: "claim", threadId, attempt: 2, requestId: crypto.randomUUID() });
    expect(
      await work({
        operation: "report",
        threadId,
        attempt: 1,
        text: "Old result",
        requestId: crypto.randomUUID(),
      }),
    ).toMatchObject({ stale: true });
    const view = projectSnapshot.parse(await f.owner({ operation: "read" }));
    expect(view.threads.find((t) => t.id === threadId)?.state).toBe("working");
    expect(view.events.some((e) => e.kind === "stale result")).toBe(true);
    await work({
      operation: "report",
      threadId,
      attempt: 2,
      text: "New result",
      requestId: crypto.randomUUID(),
    });
  } finally {
    f.remove();
  }
});

test("two sessions already in a live pair must be selected together", async () => {
  const f = projectFixture();
  try {
    const lead = f.handle("lead"),
      worker = f.handle("worker");
    await lead.hook("SessionStart");
    await worker.hook("SessionStart");
    const paired = await f.context.live.pair({ first: lead.id, second: worker.id });
    expect(paired.kind).toBe("paired");
    await expect(
      f.owner({ operation: "attach", role: "worker", liveId: worker.id }),
    ).rejects.toThrow("both members");
    await f.owner({ operation: "pair", lead: lead.id, worker: worker.id });
    await f.owner({ operation: "detach", role: "worker" });
    expect(await f.context.live.pairs()).toHaveLength(1);
  } finally {
    f.remove();
  }
});
