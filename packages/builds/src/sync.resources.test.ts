import { expect, test } from "bun:test";
import { cp, mkdtemp, realpath } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { seedSkillsDirectory } from "@shadowclone/core";
import { publishEnvironmentRevision } from "@shadowclone/environment";
import { renderBuildSkillSync, syncBuildSkills } from "./sync";
import { addedLine, copyPath, installedBuild, skillRoots } from "./syncFixtures";

async function packageWithNewScript(): Promise<string> {
  const directory = await realpath(await mkdtemp(path.join(os.tmpdir(), "shadowclone-package-")));
  const otherSkill = path.join(directory, "scope-confirmed-changes/SKILL.md");

  await cp(await seedSkillsDirectory(), directory, { recursive: true });
  await Bun.write(path.join(directory, "verify-and-review/scripts/check.mjs"), "export {};\n");
  await Bun.write(otherSkill, (await Bun.file(otherSkill).text()) + addedLine);

  return directory;
}

test("a script copy that shadowclone did not write is kept and named, and other skills still update", async () => {
  const setup = await installedBuild({
    choices: { "verify-and-review": true, "scope-confirmed-changes": true },
  });
  const foreignScript = path.join(setup.home, ".claude/skills/verify-and-review/scripts/check.mjs");

  await Bun.write(foreignScript, "export const mine = true;\n");

  const synced = await syncBuildSkills({
    state: setup.state,
    packagedSkillsDirectory: await packageWithNewScript(),
  });

  expect(renderBuildSkillSync(synced)).toEqual([
    "Updated scope-confirmed-changes to the bundled version (3 copies).",
    `Kept your edited copy of verify-and-review at ${foreignScript}. Review it in shadowclone wizard.`,
  ]);
  expect(synced.updates.some((update) => update.filePath.includes("verify-and-review"))).toBeFalse();
  expect(await Bun.file(foreignScript).text()).toBe("export const mine = true;\n");
});

test("an edited SKILL.md is kept, and a fixed script still reaches every copy", async () => {
  const setup = await installedBuild();
  const packaged = await packageWithNewScript();
  const editedCopies = skillRoots.map((root) => copyPath({ home: setup.home, root }));

  for (const copy of editedCopies) {
    await Bun.write(copy, `${await Bun.file(copy).text()}\nMy own rule.\n`);
  }

  const synced = await syncBuildSkills({ state: setup.state, packagedSkillsDirectory: packaged });

  await publishEnvironmentRevision({ paths: setup.paths, updates: synced.updates, state: synced.state });

  for (const root of skillRoots) {
    expect(await Bun.file(path.join(setup.home, root, "verify-and-review/scripts/check.mjs")).text()).toBe(
      "export {};\n",
    );
    expect(await Bun.file(copyPath({ home: setup.home, root })).text()).toEndWith("\nMy own rule.\n");
  }

  expect(renderBuildSkillSync(synced)).toEqual([
    "Updated the files you did not edit in verify-and-review to the bundled version (3 copies).",
    ...editedCopies.map(
      (copy) => `Kept your edited copy of verify-and-review at ${copy}. Review it in shadowclone wizard.`,
    ),
  ]);
});
