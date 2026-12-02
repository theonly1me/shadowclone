import { expect, test } from "bun:test";
import { fleetBoard } from "./fleet/board";

const list = { kind: "list", live: "on", sessions: [], pairs: [], ended: 0, clones: 0 };
const project = { id: "p1", name: "Kitebird", open: ["Add the header test."], openCount: 1, taken: [{ step: "Return Retry-After.", session: "Codex" }], decisions: 2 };

test("the fleet board carries each node's projects, and a node without project data adds none", () => {
  const board = fleetBoard({
    hub: "studio",
    answers: [
      { name: "studio", kind: "answered", result: { content: [{ type: "text", text: "ok" }], isError: false, structuredContent: list, _meta: { "shadowclone/projects": [project] } } },
      { name: "laptop", kind: "answered", result: { content: [{ type: "text", text: "ok" }], isError: false, structuredContent: list } },
    ],
  });
  expect(board.projects).toEqual([{ ...project, node: "studio" }]);
});
