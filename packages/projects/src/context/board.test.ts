import { expect, test } from "bun:test";
import { z } from "zod";
import { boardItem, claimResult } from "../contextViews";
import { projectFixture } from "../fixtures";
import { claimStep, projectBoard, releaseStep } from "./board";

const plan = "---\ntitle: Rate limits\n---\n\n## For you\n\n### Steps\n\n- [x] Add the limiter.\n- [ ] Return Retry-After.\n- [ ] Return the limit headers.\n";

async function withPlan() {
  const f = projectFixture();
  await f.owner({ operation: "writeFile", file: "plans/rate-limits.md", text: plan });
  return f;
}

test("two sessions cannot claim the same step", async () => {
  const f = await withPlan();
  try {
    const claim = (session: string) =>
      claimStep({ ...f.context, projectId: f.project.id, plan: "", step: "Return Retry", session });
    expect(claim("Claude Code")).toEqual({ claimed: true, plan: "plans/rate-limits.md", step: "Return Retry-After.", by: "Claude Code" });
    expect(claim("Codex")).toEqual({ claimed: false, plan: "plans/rate-limits.md", step: "Return Retry-After.", by: "Claude Code" });
    const board = z.array(boardItem).parse(await f.owner({ operation: "board" }));
    expect(board.map((item) => [item.step, item.done, item.claim?.session ?? null])).toEqual([
      ["Add the limiter.", true, null],
      ["Return Retry-After.", false, "Claude Code"],
      ["Return the limit headers.", false, null],
    ]);
  } finally {
    f.remove();
  }
});

test("a released step is free, and a checked step has no claim", async () => {
  const f = await withPlan();
  try {
    claimStep({ ...f.context, projectId: f.project.id, plan: "Rate limits", step: "Return the limit", session: "Codex" });
    releaseStep({ ...f.context, projectId: f.project.id, plan: "", step: "Return the limit" });
    expect(claimResult.parse(await f.owner({ operation: "claimStep", plan: "", step: "Return the limit" })).by).toBe("The owner");
    await f.owner({ operation: "writeFile", file: "plans/rate-limits.md", text: plan.replace("- [ ] Return the limit", "- [x] Return the limit") });
    const done = projectBoard({ ...f.context, projectId: f.project.id }).find((item) => item.step === "Return the limit headers.");
    expect(done).toMatchObject({ done: true, claim: null });
  } finally {
    f.remove();
  }
});

test("a step text that matches two steps asks for more text", async () => {
  const f = await withPlan();
  try {
    expect(() => claimStep({ ...f.context, projectId: f.project.id, plan: "", step: "Return", session: "Codex" })).toThrow("matches 2 open steps");
    expect(() => claimStep({ ...f.context, projectId: f.project.id, plan: "", step: "Add the limiter", session: "Codex" })).toThrow("No open step");
  } finally {
    f.remove();
  }
});
