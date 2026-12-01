import { expect, test } from "bun:test";
import { answerDecision, renderBlock } from "./blocks";
import { splitBlocks } from "./markdown";
import { visible } from "./view";

const fence = "```";
const plan = `---
title: Limits
---

## For you

Each key gets 600 requests.

${fence}decision D1
Redis down?
- Let through (recommended): Stay up.

- Reject: Hold limits.
chosen: Reject
${fence}

## For the next agent

### Resume here
`;

test("a plan splits into blocks that keep its front matter and fenced blocks whole", () => {
  const blocks = splitBlocks(plan);
  expect(blocks[0]).toBe("---\ntitle: Limits\n---");
  expect(blocks.find((block) => block.startsWith(`${fence}decision`))).toContain(
    "- Reject: Hold limits.\nchosen: Reject",
  );
  expect(blocks.join("\n\n")).toContain("### Resume here");
});

test("each tab shows only its own part of the plan", () => {
  const blocks = splitBlocks(plan);
  const shown = (section: "you" | "agent") =>
    visible({ blocks, section }).map((index) => blocks[index]);
  expect(shown("you")).toEqual([
    "Each key gets 600 requests.",
    expect.stringContaining("decision D1"),
  ]);
  expect(shown("agent")).toEqual(["### Resume here"]);
});

test("an answer replaces the earlier answer in the decision block", () => {
  const block = splitBlocks(plan).find((entry) => entry.startsWith(`${fence}decision`)) ?? "";
  const answered = answerDecision({ block, answer: "Let through" });
  expect(answered.match(/^chosen: /gm)).toHaveLength(1);
  expect(answered).toEndWith(`chosen: Let through\n${fence}`);
});

test("text from a context file cannot inject markup", () => {
  const html = renderBlock({
    block: 'Hello <img src=x onerror="alert(1)"> [link](javascript:alert(1))',
    index: 0,
  });
  expect(html).not.toContain("<img");
  expect(html).not.toContain('href="javascript');
});
