# Local Projects

## Problem

A live pair can exchange notes. Its work has no lasting project conversation. A Docker clone runs a separate repository workflow.

## Decision

A project belongs to one local directory. The owner selects a lead session and a worker session. Either role can use Claude Code or Codex. Each participant can handle several named threads.

An owner can also select an IDE agent for either seat. The owner issues a one-time invitation from the local board or CLI. Any agent with the local MCP tools can redeem it. The IDE starts the agent and keeps its conversation. Shadowclone records the seat and the work.

The Projects package owns project storage, membership, delivery and the document library. It uses the live package for session discovery. The CLI connects native hooks and local terminal launch. The local MCP server and web package call Projects directly. The hub does not receive project records.

A private SQLite catalog reserves each live session for one project. Each project keeps its history in a separate database and its documents in a local library. Transactions bind a task, its thread, the intended recipient and the event. Immutable message IDs connect replies and reports to their source.

The owner grants a task and a working directory. The lead can delegate within that task. A member joins with a short-lived invitation delivered by a top-level native hook. Member credentials expire on detach. Owner actions come from the local CLI or the authenticated loopback page.

The machine generates each invitation and member key from 32 random bytes. A project redacts recognized secrets before it saves a document. It checks the saved file bytes to detect local edits. It redacts local edits before it displays them to a participant.

Implement storage and thread routing first. Then connect local hooks, the launcher and MCP. Add the browser and terminal views against the same operations. Keep nested teams and additional harness adapters as separate milestones.

## Consequences

An owner can inspect either conversation and reopen the project after a session ends. Native transcripts stay outside project history. An idle session without a verified terminal waits for a hook or a project poll. Launching an agent can contact its configured provider.

## Verification

Use synthetic sessions in both engine orders. Reopen a project, send to two threads, reject a stale member, repeat a request and answer a decision. Inspect the packaged browser and terminal entry points.
