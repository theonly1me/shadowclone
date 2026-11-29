# Work with two agents in one project

Open Projects from the skill editor or run `shadowclone project open`. A project keeps one conversation with your lead. The lead can give your worker a step and report the result. Both sessions run on this machine.

![A completed worker thread, the owner decision, and the accepted plan revision](../assets/local-projects.png)

## Start a project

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
