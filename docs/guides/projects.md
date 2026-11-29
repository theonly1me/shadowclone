# Work with two agents in one project

Open Projects from the skill editor or run `shadowclone project open`. A project keeps one conversation with your lead. The lead can give your worker a step and report the result. Both sessions run on this machine.

![A completed worker thread, the owner decision, and the accepted plan revision](../assets/local-projects.png)

## Stay in your IDE

Ask your agent, “Use shadowclone Projects and have Codex check the cart calculation.” The Projects skill ships with the plugin and with every agent build.

1. In a project, select **IDE agent (MCP)** for any role that uses an existing IDE thread.
2. On the same machine, configure that agent to run the local MCP server with command `shadowclone` and argument `mcp`.
3. Select **Get join code** on the intended seat. Paste the instruction into that agent's private session. It expires after five minutes.
4. Keep talking in the same IDE. The lead assigns the step. The worker uses its inbox, claims the step and reports the result.

You can also run `shadowclone project invite <id> <lead|worker>` in your terminal. Issuing another code replaces the unused code. Detaching the seat revokes its member key. This connection works with live session capture off. The selected agent and its provider can see the code you give them.

| Host | Start or reuse your agent |
| --- | --- |
| Rex | Use the current terminal, or run `rex new --cwd "$PWD" -- codex` for a new Codex session. Use `claude` to start Claude Code. [Rex CLI](https://www.superlogical.com/rex/docs/reference/cli) |
| cmux | Use the current surface, or run `cmux new-surface --type terminal --working-directory "$PWD" --command codex` inside the workspace. [cmux CLI](https://github.com/manaflow-ai/cmux/blob/main/docs/cli-contract.md) |
| T3 Code | Open a thread with your chosen provider. An authorized external lead can use T3 Code's own MCP tools to launch a supported provider thread. The new agent needs the local shadowclone MCP server to join. [T3 Code outside agents](https://github.com/pingdotgg/t3code/blob/main/docs/user/outside-agents.md) |
| Other MCP clients | Start the agent in its own host. Give its thread access to the local server and a code for the selected seat. |

If the IDE shows a tool approval, approve the requested Projects operation in that IDE. A remote-only client needs access to an MCP server on the project machine. Project messages never use the hub.

## Attach or launch native sessions

1. Install the shadowclone MCP plugin in Claude Code and Codex.
2. Run `shadowclone live enable`. Live hooks record session status and the last agent message. Your connected hub can already read these summaries.
3. Start or restart the two native sessions in the same directory. If you use Codex, approve the installed hooks.
4. Run `shadowclone project open` in that directory. Select **New project**. Enter a name and a task, such as “Find the checkout delay and test the fix.”
5. Choose the lead and worker engines. Either engine can lead. To start a missing session, select **Allow local agent launches**.
6. Select **Create project**. For each role, choose the intended session and select **Attach session**. Or select **Start here** to run that engine in tmux.
7. Send “Read my project inbox” in each attached native session. Its next top-level hook gives that agent a private invitation. Keep the invitation in that session.
8. Message the lead in **Project chat**. Ask it to investigate the delay and assign the reproduction to the worker. Give each agent separate files if both will edit.

The lead can assign steps under your goal. A change of scope needs your decision. Native permission and login prompts stay in the original terminal. A project-launched agent uses its own provider account.

## Follow a thread

Select a thread to see its recipient, messages, and assignment state. **Talk to the worker** opens a separate topic with the same worker. A worker report links back to its source from project chat. An idle native session receives queued messages on its next hook or inbox poll. Return to that session to start another turn.

Answer a project decision in **Decisions** or in the terminal view. Opening another view preserves the lead and the conversation. Select a file to read its saved revision. Project files live in `~/.shadowclone/projects/<project-id>/library/`.

## Use the terminal or native chat

- Run `shadowclone project tui` to create or choose a project with the keyboard. Enter `refresh` to see new replies. Enter `quit` to leave both agents running.
- Run `shadowclone project list` for local projects and available sessions. Run `shadowclone project status <id> --json` for a saved snapshot.
- Ask your enrolled native agent to read the project, inspect a worker thread, publish a plan, or ask you for a decision. The agent uses the local shadowclone MCP tools.
- To inspect a launched agent, use the tmux command shown under its role. Detaching from a project revokes the member credential. Reattach a replacement and explicitly reassign its unfinished work.

## Keep or remove a project

Archive a project with `shadowclone project action <id> '{"operation":"archive"}'`. Archive keeps history and revokes both memberships. To remove an archived project, use `shadowclone project action <id> '{"operation":"remove","confirm":"<id>"}'`. Replace both placeholders with the project ID.

Copy locally edited documents and extra files to a safe location before removal. The removal command refuses to delete them. The project store stays separate from learning and from the hub.

Open a plan in **Project files** and select **Accept this plan**. The project keeps that exact revision until you accept another. Select **Edit revision** to save a correction. The previous revision stays readable.
