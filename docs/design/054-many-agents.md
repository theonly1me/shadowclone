# Many agents in one project

## Problem

[051](051-local-projects.md) gave each project exactly one lead seat and one worker seat. A third agent can read the context and take board steps from [053](053-project-board.md), but it cannot join the project. The lead cannot send it a thread, hear from it, or pass it the owner's context.

The goal of projects is many agents at once, across Claude Code, Codex, Cursor and other MCP clients.

## Decision

### One lead and any number of workers

A seat now belongs to a member. The member id is `lead`, `worker`, or `worker-<n>`. The `lead` id is the lead. Every other id is a worker. The `seats` table keeps its key `(projectId, role)`, and the `role` column holds the member id. Existing projects keep their lead and their first worker with no migration. There is no limit on the number of workers.

### How a worker joins

- With live sessions on, a Claude Code or Codex session that starts in a checkout of a linked repository joins as a worker. It fills the empty first worker seat, or else gets a new seat. If the session misses the invitation, its next prompt brings a new one. Its seat records the checkout folder, so a worker can work in another checkout or worktree of the repository.
- The owner adds an MCP worker on the Sessions page or with `shadowclone project add-worker`, then gives its one-time code to Cursor or another MCP client.
- If the lead seat is empty, the first session of the lead's engine joins as the lead. The owner can also attach a session, start one, or give the code to an IDE agent.

A worker that ends its session leaves the project and gives back the board steps that it claimed with its role. Its threads and events stay.

### How work and context move

- Workers take steps from the board with their member key, so the claim holds their role. The board shows the role and the engine, such as `worker-3 (Codex)`. The lead can also send a thread to one named worker.
- Each worker sends updates to the lead without a request. An update goes when the worker takes a step, gives a step back, finishes a step, or ends its session. Each update is one short line in the project chat.
- The owner sends context and messages to the lead only. The lead passes to each worker the context that it needs.
- The lead does not poll the workers unless the owner asks.
- A question from a worker stays in its own thread and goes to the lead once. The owner answers it on the Sessions page.
- A worker can report its result while its question is still open. The question stays open for the owner, and the answer goes to the worker and the lead.

### Live pairing

A live pair connects two sessions directly. It stays between the lead and the first worker. Other workers use project threads.

### Working copies

shadowclone does not create a worktree or a branch for a worker. The owner decides how workers share the repository. Claims stop two agents from taking the same step, but not from editing the same files.

## Consequences

A project can hold as many agents as the owner starts. Each one uses its own subscription. The lead hears from each worker at its next hook event, with no polling. A session in a linked repository joins without a step from the owner. The Sessions page lists each member, and the owner can remove a worker.

## Verification

Join three hook workers and one MCP worker to one project. Send a thread to each worker and check that each sees only its own thread. Take, give back, and finish board steps, and check that the lead gets one update for each. Check that the owner cannot send a message to a worker, and that an existing project keeps its lead and worker.
