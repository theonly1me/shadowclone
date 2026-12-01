import { expect, test } from "bun:test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { indexProjects } from "../service";
import { projectFixture } from "../fixtures";
import { dismissSighting, openSightings } from "./sightings";
import { projectSessionNotice } from "./session";

function checkout(options: { readonly root: string; readonly name: string; readonly origin: string }): string {
  const directory = path.join(options.root, options.name);
  mkdirSync(directory);
  for (const args of [["init", "--quiet"], ["remote", "add", "origin", options.origin]]) Bun.spawnSync(["git", "-C", directory, ...args]);
  return directory;
}

test("a session in an unlinked checkout becomes one suggestion until the owner links or dismisses it", async () => {
  const f = projectFixture();
  try {
    const cwd = checkout({ root: f.root, name: "atlas", origin: "git@github.com:example/atlas.git" });
    const start = () => projectSessionNotice({ ...f.context, event: "SessionStart", cwd, session: "Codex" });
    expect(start()).toBeNull();
    start();
    expect(openSightings(f.context)).toEqual(["github.com/example/atlas"]);
    expect((await indexProjects({ ...f.context, root: f.root })).suggestions).toEqual(["github.com/example/atlas"]);
    await f.owner({ operation: "link", remote: "github.com/example/atlas" });
    expect(openSightings(f.context)).toEqual([]);
    const other = checkout({ root: f.root, name: "ledger", origin: "git@github.com:example/ledger.git" });
    projectSessionNotice({ ...f.context, event: "SessionStart", cwd: other, session: "Codex" });
    dismissSighting({ ...f.context, remote: "github.com/example/ledger" });
    projectSessionNotice({ ...f.context, event: "SessionStart", cwd: other, session: "Codex" });
    expect(openSightings(f.context)).toEqual([]);
  } finally {
    f.remove();
  }
});
