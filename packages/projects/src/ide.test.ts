import { expect, test } from "bun:test";
import { z } from "zod";
import { withWorkspace } from "./database";
import { projectFixture } from "./fixtures";
import { projectSession, projectWork } from "./member";
import { createLocalProject, ownerProject } from "./service";

test("the owner connects two IDE agents without live capture and can revoke each seat", async () => {
  const f = projectFixture();
  try {
    const context = { ...f.context, live: { ...f.context.live, enabled: async () => false } };
    const project = createLocalProject({
      ...context,
      input: { ...f.input, lead: "mcp", worker: "mcp" },
    }).project;
    const owner = (input: unknown) => ownerProject({ ...context, id: project.id, input });
    const invite = async (role: "lead" | "worker") =>
      z.object({ invitation: z.string() }).parse(await owner({ operation: "invite", role }))
        .invitation;
    const join = (invitation: string, projectId = project.id) =>
      projectSession({ ...context, input: { operation: "join", invitation, projectId } });
    const work = (key: string, action: unknown) =>
      projectWork({ ...context, input: { projectId: project.id, key, action } });
    const expired = await invite("lead");
    withWorkspace({
      ...context,
      id: project.id,
      run: ({ db }) =>
        db.query("UPDATE seats SET expires=0 WHERE projectId=? AND role='lead'").run(project.id),
    });
    await expect(join(expired)).rejects.toThrow("expired");
    const first = await invite("lead"),
      latest = await invite("lead");
    await expect(join(first)).rejects.toThrow("invitation");
    await expect(join(latest, f.project.id)).rejects.toThrow("invitation");
    const member = z.object({ key: z.string() });
    const lead = member.parse(await join(latest)).key;
    await expect(join(latest)).rejects.toThrow("invitation");
    await expect(invite("lead")).rejects.toThrow("Detach");
    const workerCode = await invite("worker");
    const attempts = await Promise.allSettled([join(workerCode), join(workerCode)]);
    expect(attempts.filter((attempt) => attempt.status === "fulfilled")).toHaveLength(1);
    const result = attempts.find((attempt) => attempt.status === "fulfilled");
    const worker = member.parse(result?.value).key;
    const { threadId } = z
      .object({ threadId: z.uuid() })
      .parse(
        await work(lead, {
          operation: "assign",
          title: "Totals",
          text: "Check tax.",
          requestId: crypto.randomUUID(),
        }),
      );
    await work(worker, { operation: "claim", threadId, requestId: crypto.randomUUID() });
    await work(worker, {
      operation: "report",
      threadId,
      text: "Tax matches.",
      requestId: crypto.randomUUID(),
    });
    const history = JSON.stringify(await owner({ operation: "read" }));
    expect(history).toContain("Tax matches.");
    for (const secret of [latest, workerCode, lead, worker]) expect(history).not.toContain(secret);
    await expect(work(worker, { operation: "invite", role: "lead" })).rejects.toThrow();
    await owner({ operation: "detach", role: "worker" });
    await expect(work(worker, { operation: "read" })).rejects.toThrow("membership");
    await owner({ operation: "archive" });
    await expect(work(lead, { operation: "read" })).rejects.toThrow("archived");
    await expect(invite("worker")).rejects.toThrow("archived");
    await expect(f.owner({ operation: "invite", role: "lead" })).rejects.toThrow("IDE agent seat");
  } finally {
    f.remove();
  }
});
