import { mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { seedSkillsDirectory } from "@shadowclone/core";

const renderer = path.join(await seedSkillsDirectory(), "plan-with-review-page", "scripts/render.mjs");
const fence = "```";

export const completePlan = `---
title: Keep edited skills during sync
status: draft
stage: build
updated: 2026-01-01 09:00
---

## For you

### Summary

Sync keeps a skill copy that the user edited, and lists it.

### The problem

Sync replaces a skill copy that the user edited.

### What happened

| Fact | Source | Label |
| --- | --- | --- |
| Sync replaced an edited copy. | \`bun test sync.test.ts\` | measured |

### Why it happened

\`C1\`: sync compares the file name, not the fingerprint, at \`src/sync.ts:42\`.

### The fix

\`F1\` compares fingerprints before a write.

${fence}mermaid
flowchart LR
  sync --> compare --> keep
${fence}

### Alternatives considered

- **Always save a backup.** It keeps data but still changes the active copy.

### Risks

- \`R1\`: an old copy looks edited. Accept each recorded fingerprint.

### Decisions

${fence}decision D1
Edited copies?
- Keep and list (recommended): Edits are user work.
- Replace and back up: The active copy changes.
chosen: Keep and list
${fence}

${fence}decision D2
Show the list in the summary?
- Yes (recommended): Users see what sync kept.
- No: The summary stays short.
${fence}

### Steps

- [x] Compare fingerprints.
- [ ] Add the test.

## For the next agent

### Resume here

- **Branch:** \`fix/sync-edits\`

### Files changed

${fence}files
src/sync.ts | +12 -3 | Compares fingerprints before a write.
${fence}

### Commands run

- \`bun test sync.test.ts\`: 4 pass.
`;

export async function renderPlan(source: string) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "plan-render-"));
  const planPath = path.join(directory, "plan.md");
  const pagePath = path.join(directory, "index.html");
  await writeFile(planPath, source);
  const result = Bun.spawnSync([process.execPath, renderer, planPath, pagePath], { stdout: "pipe", stderr: "pipe" });
  const page = (await Bun.file(pagePath).exists()) ? await Bun.file(pagePath).text() : null;
  return { exitCode: result.exitCode, output: result.stdout.toString(), error: result.stderr.toString(), page };
}
