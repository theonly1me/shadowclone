import { expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { contextSummary } from "../contextViews";
import { projectFixture } from "../fixtures";

const handoff = `# Limiter and tests

- **Done:** added the \`slidingWindow\` limiter and its tests. See [the plan](plans/rate-limits.md).
`;

test("a handoff excerpt reads as plain text, without Markdown marks", async () => {
  const f = projectFixture();
  try {
    const { directory } = contextSummary.parse(await f.owner({ operation: "overview" }));
    writeFileSync(path.join(directory, "sessions/limiter.md"), handoff);
    const [latest] = contextSummary.parse(await f.owner({ operation: "overview" })).handoffs;
    expect(latest?.excerpt).toBe("Done: added the slidingWindow limiter and its tests. See the plan.");
  } finally {
    f.remove();
  }
});

test("a new project shows its latest handoff until an agent writes where it is now", async () => {
  const f = projectFixture();
  try {
    const before = contextSummary.parse(await f.owner({ operation: "overview" }));
    expect(before.state).toBe("No session has written a handoff yet.");
    writeFileSync(path.join(before.directory, "sessions/limiter.md"), handoff);
    const after = contextSummary.parse(await f.owner({ operation: "overview" }));
    expect(after.state).toBe("Done: added the slidingWindow limiter and its tests. See the plan.");
  } finally {
    f.remove();
  }
});
