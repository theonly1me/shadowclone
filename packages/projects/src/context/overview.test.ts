import { expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { contextSummary, contextWrite } from "../contextViews";
import { projectFixture } from "../fixtures";

const fence = "```";
const plan = `---
title: Rate limits
status: draft
stage: build
updated: 2026-12-02
---

## For you

${fence}decision D1
What happens when Redis is down?
- Let requests through (recommended): The API stays up.
- Reject with 503: Limits always hold.
chosen: Let requests through
${fence}

${fence}decision D2
Do staff calls count?
- Partner keys only (recommended): Staff traffic is small.
- Every caller: One rule.
${fence}
`;

test("the overview lists plans with their open decisions and the newest handoffs", async () => {
  const f = projectFixture();
  try {
    await f.owner({ operation: "writeFile", file: "plans/rate-limits.md", text: plan });
    await f.owner({ operation: "writeFile", file: "project.md", text: "# Shop\n\nCart.\n\n## Where it is now\n\nThe cart is live.\nTotals are next.\n" });
    const { directory } = contextSummary.parse(await f.owner({ operation: "overview" }));
    writeFileSync(path.join(directory, "sessions/handoff.md"), "# Totals\n\nAdded totals. Next: tax.\n");
    const overview = contextSummary.parse(await f.owner({ operation: "overview" }));
    expect(overview.state).toBe("The cart is live. Totals are next.");
    expect(overview.plans).toEqual([
      {
        file: "plans/rate-limits.md",
        title: "Rate limits",
        status: "draft",
        stage: "build",
        updated: "2026-12-02",
        openDecisions: [{ id: "D2", question: "Do staff calls count?" }],
      },
    ]);
    expect(overview.handoffs.map((entry) => [entry.title, entry.excerpt])).toEqual([["Totals", "Added totals. Next: tax."]]);
  } finally {
    f.remove();
  }
});

test("an owner save over an agent edit returns both versions and writes nothing", async () => {
  const f = projectFixture();
  try {
    await f.owner({ operation: "writeFile", file: "plans/cart.md", text: "Version 1\n" });
    const { directory } = contextSummary.parse(await f.owner({ operation: "overview" }));
    writeFileSync(path.join(directory, "plans/cart.md"), "Agent version\n");
    const result = contextWrite.parse(
      await f.owner({ operation: "writeFile", file: "plans/cart.md", text: "Owner version\n", base: "Version 1\n" }),
    );
    expect(result).toEqual({ file: "plans/cart.md", conflict: true, current: "Agent version\n" });
    const saved = contextWrite.parse(
      await f.owner({ operation: "writeFile", file: "plans/cart.md", text: "Owner version\n", base: "Agent version\n" }),
    );
    expect(saved).toMatchObject({ file: "plans/cart.md" });
    expect("conflict" in saved).toBe(false);
  } finally {
    f.remove();
  }
});
