import { expect, test } from "bun:test";
import { completePlan, renderPlan } from "./planFixture.js";

test("a complete plan renders one page with a part for the person and a part for the next agent", async () => {
  const result = await renderPlan(completePlan);
  expect(result).toMatchObject({ exitCode: 0, error: "" });
  expect(result.output).toStartWith("render: 0 errors, wrote ");
  const page = result.page ?? "";
  expect(page).toContain("<h1>Keep edited skills during sync</h1>");
  expect(page).toContain('data-panel="you"');
  expect(page).toContain('data-panel="agent" hidden');
  expect(page).toContain("1 decision waits for you");
  expect(page).toContain('<span class="mark is-chosen">Chosen</span>');
  expect(page).toContain("<code>src/sync.ts</code>");
  expect(page).toContain("data:font/woff2;base64,");
  expect(page).toContain('<li class="is-current"><span class="dot"></span>Build</li>');
});

test("the page loads nothing from the network unless the plan has a diagram", async () => {
  const withDiagram = (await renderPlan(completePlan)).page ?? "";
  const withoutDiagram = (await renderPlan(completePlan.replace(/```mermaid[\s\S]*?```\n/, ""))).page ?? "";
  const sources = (page: string) => [...page.matchAll(/\b(?:src|href)="(https?:[^"]+)"/g)].map((match) => match[1]);
  expect(sources(withDiagram)).toEqual(["https://cdn.jsdelivr.net/npm/mermaid@12.1.0/dist/mermaid.min.js"]);
  expect(sources(withoutDiagram)).toEqual([]);
});

test("a plan without the agent part or a required heading writes no page", async () => {
  const source = completePlan.replace("### Risks", "### Concerns").split("## For the next agent")[0] ?? "";
  const result = await renderPlan(source);
  expect(result.exitCode).toBe(1);
  expect(result.page).toBeNull();
  expect(result.error).toContain('The plan has no "## For the next agent" section.');
  expect(result.error).toContain('"## For you" has no "### Risks" heading.');
  expect(result.error).toContain("render: 2 errors, no page written");
});

test("a decision answer must be one of its options", async () => {
  const result = await renderPlan(completePlan.replace("chosen: Keep and list", "chosen: Keep forever"));
  expect(result.exitCode).toBe(1);
  expect(result.error).toContain('Decision D1 chose "Keep forever", which is not an option.');
});

test("a plan with an em dash writes no page", async () => {
  const result = await renderPlan(completePlan.replace("Sync keeps", `Sync ${String.fromCharCode(0x2014)} keeps`));
  expect(result.exitCode).toBe(1);
  expect(result.error).toContain("em dash");
});
