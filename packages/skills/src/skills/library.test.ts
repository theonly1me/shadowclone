import { expect, test } from "bun:test";
import { loadSeedLibrary } from "./library";

test("the bundled library includes project orchestration and plain English in every build", async () => {
  const library = await loadSeedLibrary();

  expect(library.skills.filter((skill) => skill.alwaysOn).map((skill) => skill.id)).toEqual([
    "shadowclone-projects",
    "write-plain-english",
  ]);
});

test("the standalone plugin ships the same Projects skill as the CLI", async () => {
  const directory = new URL("../../../../", import.meta.url);
  const skill = "skills/shadowclone-projects/SKILL.md";
  expect(await Bun.file(new URL("plugins/shadowclone/" + skill, directory)).text()).toBe(
    await Bun.file(new URL(skill, directory)).text(),
  );
});
