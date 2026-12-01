# Documentation

Start with the [README](../README.md) to install shadowclone and pick your first skills.

## Guides

- [Projects](guides/projects.md) connects a lead and a worker on this machine.
- [Agent builds](guides/agent-builds.md): pick skills and a build scope.
- [Learning](guides/learning.md): run deep or background learning, or record a rule.
- [Skill maintenance](guides/skills.md): review updates and conflicts, and undo a change.
- [Repository setup](guides/repositories.md): share checks and skills with a repository.
- [Pi setup](guides/pi.md): use Pi models, including local models.
- [OpenCode setup](guides/opencode.md): use shadowclone with OpenCode 1.x and 2.x.
- [Delegated work](guides/delegated-work.md): take a change to a verified merge.
- [Actions bot](guides/actions-bot.md): set up a GitHub bot on a provider API key.
- [Hub](guides/hub.md): reach your clones from the Claude app or any MCP client.
- [Clones](guides/clones.md): run Claude Code or Codex as you on a machine that you own, with your own subscription.
- [Reviews](guides/reviews.md): follow a guided review, or review a PR locally or in the cloud.
- [MCP server](guides/mcp.md): give a connected agent the shadowclone tools.
- [Command reference](guides/commands.md): find every command.
- [Enterprise controls](guides/enterprise.md): set scope and managed policy.
- [Comparison](guides/comparison.md): compare shadowclone with related tools.

## Privacy and results

- [Privacy](../PRIVACY.md), [data handling](data-handling.md), and [security](../SECURITY.md): what shadowclone reads, sends, stores, and removes, and how to report a vulnerability.
- [Evaluation results](../evals.md): preference adherence for five setups and four models.

## Understand and contribute

- [Motivation](motivation.md): why the project exists.
- [Architecture](architecture/README.md): packages, dependencies, data flow, and trust boundaries.
- [Design records](design/README.md): the decisions behind current behavior.
- [Design prototype](../prototype/README.md): a clickable prototype of the local pages, with synthetic data.
- [Evaluations](../evals/README.md): the suites and paid runs.
- [Contributing](../CONTRIBUTING.md): setup, checks, new packages, and pull requests.

Coding assistants start with [AGENTS.md](../AGENTS.md). Each package also has an `AGENTS.md`.

## Open work

- Test setup, conflict recovery, and removal on real installations with explicit source consent.
- Qualify the Actions bot on a live repository for each provider.
- Measure whether maintained guidance reduces the effort of repeated tasks. Preference scores do not measure productivity.
- Add a model runner for Antigravity, which has capture and native guidance only. No API or local-endpoint engine exists.
- Define evidence and action boundaries for merge outcomes, issue-tracker intake, and concurrent clones. The learning workflow excludes them.
