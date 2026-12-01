# Shared projects

## Problem

A project from [051](051-local-projects.md) coordinates live sessions in one directory. It does not keep lasting context. When the owner moves from one agent to another, the next session does not know the plan, the decisions, or the reasons for them. It finds them again from the code or asks the owner.

Some work spans several repositories, for example an app and its API. No single place holds the context for that work.

The local pages show records that agents need. A person who opens them cannot see what each project is, what changed, or what needs an answer.

## Decision

A project is a lasting context space plus the live work of its sessions. It is like a Claude project, but any coding agent can use it. Shadowclone is not a harness. It does not show a chat or run a model. The owner keeps each agent in its own tool.

### Context store

Each project has one Git repository at `~/.shadowclone/projects/<project-id>/context/`. The project folder above it keeps the 051 databases, so the databases stay out of Git:

```text
project.md         what the project is, and where it is now
instructions.md    rules that every agent follows in this project
plans/<slug>.md    one file for each plan
decisions.md       each decision, with its date and its reason
sessions/          one handoff for each session, from any agent
files/             designs, images, and references
```

The files are plain Markdown, so every agent can read and edit them with its own file tools. Each owner edit and each session handoff is one commit. The commit history is the project history, and a revert is the undo.

The store is local. The owner can add a private remote to use the projects on another computer. Shadowclone pushes only to a remote that the owner configured. Shadowclone redacts recognized secrets before it writes a file.

### Linked repositories

A project lists the repositories that it links, by normalized remote URL, in the project catalog. A session in a checkout with a linked remote is project work, with no further step. A remote links to one project at a time. To move it, the owner unlinks it from the first project.

If the owner works in a repository that no project links, shadowclone suggests a link once in the owner's queue. It never links a repository without the owner.

### Context by reference

Shadowclone does not inject project context into a prompt. At the start of a session in a linked checkout, the SessionStart hook gives the agent three facts when live sessions are on. Without live sessions, the bundled `shadowclone-projects` skill tells the agent to run `shadowclone project here`, which prints the same facts:

1. The project name.
2. The absolute path of the context store.
3. One instruction: read the files that the task needs, starting with `project.md`.

`shadowclone resume <project-id>` prints the same pointer for an agent without hooks. The agent decides what to read. Prompts stay small, and the agent never works from a stale copy.

If a sandbox blocks the store path, the agent reads the same files through the local MCP project tools.

### What agents write

1. At each plan milestone, the agent updates the plan file.
2. When the agent stops, it writes a short handoff in `sessions/`. The handoff states what changed, what is next, and the files it read. Claude Code and Codex write it from the stop hook. Other agents follow the instruction in the installed skill.
3. When the agent needs an answer from the owner, it adds the question to the plan and to the owner's queue.

### Plans

A plan is one Markdown file with front matter for its title, stage, and repositories. It has two sections. "For you" explains the plan to a person: a summary, diagrams, decisions, trade-offs, and alternatives. "For the next agent" holds the changes for each file, the files already read, and the commands that ran.

Three fenced blocks render as interactive parts:

- `decision` shows the options as buttons and writes the owner's answer back into the block.
- `mermaid` shows a diagram.
- `files` shows the changed files and their diffs.

The local page shows the plan formatted and lets the owner edit it in place. The page saves Markdown. If the file bytes changed after the page loaded, the page shows both versions and the owner keeps one.

The `plan-with-review-page` skill writes the plan file first. Then it shows the plan to the owner in the surface that the agent has:

1. If the agent can publish an artifact, it publishes the plan as a private artifact and gives the owner the link. Claude with its Artifact tool is an example.
2. If the agent cannot publish an artifact, it writes one self-contained HTML page at `/tmp/agent-artifacts/<repo>/<date>-<slug>/index.html` and gives the owner the absolute path. The page has the same layout as the artifact: the "For you" tab and the "For the next agent" tab.

Both views come from the plan file. When the plan changes, the agent publishes or writes the view again. The plan file stays the record that other agents read, and the owner's answers on the local page go back into it.

### Skill pages

`plan-with-review-page` and `guided-pr-review` both show their page in the same way. If the agent can publish an artifact, the skill publishes a private artifact and gives the owner the link. If it cannot, the skill writes one self-contained HTML page outside the checkout and gives the owner the absolute path. Both views come from the same data, so a guided review looks the same in each place.

Both pages use the visual style of the local pages:

- The colors of the current local pages: background `#090a10`, panels `#10121b` and `#171923`, lines `#303246`, muted text `#929bb3`, and the accent `#b6a2ee`.
- Montserrat for headings and text. Each page embeds the font, which has the SIL Open Font License, so the page loads nothing from the network.
- Flat panels with thin lines, a faint starfield, and no gradients.
- Four button kinds: primary, regular, outline, and text only.
- A copy button for each command and each prompt.

### Live work

The live layer keeps the 051 sessions, threads, invitations, decisions, and document library. A live session in a linked checkout can join its project. The owner can send a session a task or a message, and one session can ask another. A later change can move the document library into the `files/` folder.

### Pages for people

The local pages have three sections:

1. **Projects** is the start page. It shows one queue of the items that need the owner across all projects, then one card for each project.
2. **Skills** keeps the current skill tree.
3. **Settings** shows what agents configured: agents, clones, phone access, privacy, and history.

A project page has four views. **Overview** shows where the project is, what needs the owner, and the live sessions. **Plans** lists the plans. **Sessions** shows live sessions with their threads and past sessions with their handoffs. **Knowledge** shows the instructions, decisions, files, and linked repositories.

### Sequence

1. Add the context store, the remote links, and the session pointer.
2. Add handoffs, `resume`, and the plan file format.
3. Connect the 051 live layer to the context store.
4. Rebuild the local pages around projects, and add the plan editor.
5. Change `plan-with-review-page` to write plan files. Give it and `guided-pr-review` the artifact or local page delivery and the new visual style.

## Consequences

- An agent that never reads the store works without project context. The pointer and `resume` make the reading easy, but they do not force it.
- The store is outside each repository, so collaborators on a repository do not see the project unless the owner shares a remote.
- A private remote holds project text. Redaction runs before each write, so the remote receives redacted files only.
- A plan artifact goes to the provider that already runs the agent. It starts private, and the skill never shares it. A host that cannot publish an artifact keeps the plan on the local machine.
- One commit for each handoff and each owner edit keeps the history readable. Agent edits between handoffs land in the handoff commit.
- Existing 051 projects keep their threads and their document library. Each one gets a context folder the next time it opens.
- The local page shows the source of a `mermaid` block, because its security policy loads no script from the network. The plan artifact and the skill page draw the diagram.
- Settings shows the command or the agent prompt for each setting that an agent configures. The page changes only the learning model and the writing voice itself.

## Verification

Use synthetic repositories and synthetic sessions:

1. Create a project that links two repositories. Start a session in each checkout, and check that each session gets the pointer and no injected context.
2. Run `shadowclone resume` and check the pointer text.
3. Change a plan from an agent while the page has it open. Check that the page shows both versions.
4. Answer a `decision` block on the page, and check the Markdown that the page saved.
5. Run `plan-with-review-page` and `guided-pr-review` in an agent with an Artifact tool and in one without it. Check for a private artifact link in the first and a local page path in the second. Check that each page loads nothing from the network.
6. Work in a repository that no project links, and check for one suggestion in the queue.
7. Run the 051 thread and invitation tests unchanged.
