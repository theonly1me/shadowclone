import { expect, test } from "bun:test";
import { liveSessionsFor } from "./liveMatch";

const session = (repository: string) => ({
  id: repository,
  engine: "codex" as const,
  folder: "kitebird-api",
  state: "working",
  repository,
  branch: null,
  startedAt: "2026-12-02T10:00:00Z",
  updatedAt: "2026-12-02T10:05:00Z",
  host: null,
});

test("a live session in a linked repository shows on its project, and others do not", () => {
  const sessions = [session("Example/Kitebird-API"), session("example/ledgerline"), session("kitebird-api")];
  const matched = liveSessionsFor({ remotes: ["github.com/example/kitebird-api"], sessions });
  expect(matched.map((entry) => entry.repository)).toEqual(["Example/Kitebird-API"]);
});
