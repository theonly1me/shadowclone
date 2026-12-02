# shadowclone plugin

Teach one agent, and every agent knows. Correct one agent, and every agent learns. Switch agents, and the work picks up where it stopped.

This plugin includes setup, clones and local Projects. Ask “Use shadowclone Projects and have Codex check my work.” The Projects skill uses the agent in your current IDE. [Projects guide](https://github.com/theonly1me/shadowclone/blob/main/docs/guides/projects.md).

## Use

Install the plugin, start a new session, and say:

```text
Set up shadowclone.
```

The `setup-shadowclone` skill does these steps:

1. It installs or upgrades the CLI, with no elevated privileges.
2. It asks three separate consent questions in chat, and keeps existing consent settings.
3. It sets up the agents that it detects, opens the skill wizard, and learns from past sessions if you agreed.

The bundled MCP configuration starts `shadowclone mcp` on your machine after you install the CLI. It needs no shadowclone credentials. See the [MCP guide](https://github.com/theonly1me/shadowclone/blob/main/docs/guides/mcp.md).

Read the [privacy](https://github.com/theonly1me/shadowclone/blob/main/PRIVACY.md) and [security](https://github.com/theonly1me/shadowclone/blob/main/SECURITY.md) policies.
