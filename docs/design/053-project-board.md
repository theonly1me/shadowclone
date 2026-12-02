# Project board and the rest of shared projects

## Problem

[052](052-shared-projects.md) gave each project a shared context, but the owner and the agents still lacked a shared view of open work. An agent in one harness cannot see that an agent in another harness already started a step, so two agents can do the same work.

Five smaller gaps remained after 052:

- A session in a repository that no project links leaves no trace for the next agent, and the owner is not told.
- The queue on the local page shows plan decisions and live session questions, but not clone questions or finished clone pull requests.
- Live sessions publish documents to a separate library, outside the context folder that agents read.
- The local page shows the source of a diagram, not the diagram.
- The hub board on the phone has an older style and shows no project work.

## Decision

### The board is a view of plan steps

The board shows work that already exists. It adds no separate list that someone must keep up to date.

- **Open:** each unchecked step (`- [ ]`) in a plan of the project.
- **In progress:** each open step that a session claimed.
- **Done:** each checked step (`- [x]`).

A step is identified by its plan file and its text. The project database stores each claim with the step, the session name, and the time. A claim lasts until the session releases it, the step is checked, or 24 hours pass. Two sessions cannot claim the same step, because the database accepts one claim for each step.

Agents claim and release steps through `shadowclone project claim`, `shadowclone project release`, and the `shadowclone_project_context` MCP tool. An agent checks the step in the plan when the work is done. The owner sees the board on the project page and on the hub board.

### Unlinked repositories

When a session starts in a checkout with a remote that no project links, shadowclone records the remote once in the project catalog. The live SessionStart hook and `shadowclone project here` record it. The queue on the local page then asks the owner to link the repository to a project or to dismiss the suggestion. Shadowclone never links a repository on its own.

### Clone items in the queue

The web package reads the local clone records. An open clone question appears in the queue with its options, and the owner answers it there. A finished clone with a pull request appears with a link to the pull request on GitHub. This adds the dependency from `web` to `clones`.

### Documents in the context folder

The live layer writes each published document revision to `files/library/<kind>/<id>/<revision>.md` inside the context folder, and commits it. Revisions stay immutable, and the edit check stays the same. The first time a project reads or writes a document, shadowclone moves an existing `library/` folder into that place once.

### Diagrams on the local page

The web package bundles Mermaid and loads it only when a plan shows a `mermaid` block. The page keeps its security policy, because the script comes from the local server.

### The hub board

The hub board uses the palette of the local pages. For each project of a node, it shows the open work, the claimed steps, and the open decisions. The data comes through the existing session tool of the MCP server, so the hub gains no dependency.

### A design skill for contributors

`.claude/skills/ui-design` records the visual language of the local pages: the palette, the type, the four button kinds, the layout, and the motion rules. Contributors and agents read it before they change a page. The motion rules adapt the MIT-licensed skills of Emil Kowalski, with attribution.

## Consequences

- An agent that ignores the board can still start a claimed step. The board makes the claim visible but does not lock the code.
- Changing the text of a step ends its claim, because the text identifies the step.
- The installed CLI grows by the size of Mermaid. The browser loads it only for a plan with a diagram.
- Published documents now enter the Git history of the context folder.
- The recorded remotes of unlinked repositories stay in the local catalog until the owner links or dismisses them.

## Verification

1. Claim a step from two sessions at once. Check that one claim succeeds and the other names the first session.
2. Check the step in the plan, and check that the board moves it to Done and drops the claim.
3. Start a session in an unlinked checkout. Check for one queue item, then link it from the queue.
4. Answer a clone question from the queue, and check the clone record.
5. Publish a document from a live session. Check that it is in the context folder, and that an old `library/` folder moved.
6. Open a plan with a diagram on the local page, and check that it draws.
7. Open the hub board with a project that has open work, and check the project section.
