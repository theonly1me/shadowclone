import { projectSessionNotice, projectStore, projectHook, revokeBindings } from "@shadowclone/projects";
import {
  briefCommand,
  detachedBriefWriter,
  liveListLines,
  showCommand,
  taskBriefsCommand,
} from "./liveBriefs";
import {
  handleLiveHook,
  livePaths,
  livePairLines,
  livePairText,
  liveConsent,
  liveUnpairText,
  machineLive,
  readGitFacts,
  switchLiveSessions,
  terminalTyper,
  type LiveEngine,
} from "@shadowclone/live";

export const liveUsage =
  "Live sessions: live enable|disable|status|list; live show <live-id>; live briefs enable|disable; live pair <live-id> <live-id>; live unpair <pair-id>; live pairs; live hook claude|codex and live brief <live-id> (run by the agent hooks)";

function engineOf(value: string | undefined): LiveEngine | null {
  return value === "claude" || value === "codex" ? value : null;
}

function projectTerminalName(pane: string): string | undefined {
  if (!/^%[0-9]+$/.test(pane)) return undefined;
  const tmux = Bun.which("tmux");
  if (!tmux) return undefined;
  const result = Bun.spawnSync([tmux, "display-message", "-p", "-t", pane, "#{session_name}"], {
    timeout: 1000,
  });
  return result.exitCode === 0 ? result.stdout.toString().trim() : undefined;
}

async function hook(arguments_: readonly string[]): Promise<void> {
  const engine = engineOf(arguments_[0]);
  const consent = await liveConsent().catch(() => null);

  if (engine === null || consent?.liveSessions !== true) {
    return;
  }

  const output = await handleLiveHook({
    context: {
      paths: livePaths(),
      engine,
      now: new Date(),
      environment: process.env,
      gitFacts: readGitFacts,
      typeText: terminalTyper(),
      projectNotice: ({ record, event, cwd }) =>
        projectHook({
          ...projectStore(),
          liveId: record.id,
          started: record.startedAt,
          engine: record.engine,
          event,
          cwd,
          nonce: process.env.SHADOWCLONE_PROJECT_LAUNCH,
          terminal:
            process.env.SHADOWCLONE_PROJECT_LAUNCH &&
            event === "SessionStart" &&
            record.surface?.kind === "tmux"
              ? projectTerminalName(record.surface.pane)
              : undefined,
        }) ??
        projectSessionNotice({
          ...projectStore(),
          event,
          cwd,
          session: `${record.engine === "claude" ? "Claude Code" : "Codex"} session ${record.id}`,
          member: { liveId: record.id, started: record.startedAt, engine: record.engine },
        }),
      ...(consent.taskBriefs ? { taskBriefs: detachedBriefWriter } : {}),
    },
    input: await Bun.stdin.text(),
  }).catch(() => null);

  if (output !== null) {
    console.log(JSON.stringify(output));
  }
}

async function switchTo(enabled: boolean): Promise<void> {
  if (!enabled) revokeBindings(projectStore());
  const { changed, skipped } = await switchLiveSessions({ paths: livePaths(), enabled });

  console.log(
    [
      enabled
        ? "Live sessions are on. The hub lists your Claude Code and Codex sessions with their last message, and can send them your messages."
        : "Live sessions are off. shadowclone removed its hooks and the saved session state.",
      ...changed.map((file) => `Changed ${file}.`),
      ...skipped.map((file) => `Skipped ${file}, because the agent is not installed.`),
      ...(enabled && changed.some((file) => file.includes(".codex"))
        ? ["Codex asks you to review and trust the new hooks when it starts."]
        : []),
      ...(enabled ? ["Start a new agent session so that the hooks load."] : []),
    ].join("\n"),
  );
}

const operations: Readonly<Record<string, (arguments_: readonly string[]) => Promise<void>>> = {
  enable: () => switchTo(true),
  disable: () => switchTo(false),
  status: async () => {
    const consent = await liveConsent();

    console.log(
      [
        `Live sessions: ${consent.liveSessions ? "on" : "off"}`,
        ...(consent.taskBriefs ? ["Task briefs: on"] : []),
      ].join("\n"),
    );
  },
  briefs: taskBriefsCommand,
  brief: briefCommand,
  show: showCommand,
  list: async () => {
    const live = machineLive();
    const records = await live.list();
    const pairs = await live.pairs();

    console.log(
      [
        ...(records.length === 0 ? ["No live sessions."] : await liveListLines(records)),
        ...(pairs.length === 0 ? [] : ["Pairs:", ...livePairLines(pairs)]),
      ].join("\n"),
    );
  },
  pair: async (arguments_) => {
    const [first, second] = arguments_;

    if (first === undefined || second === undefined || arguments_.length !== 2) {
      console.log("Usage: shadowclone live pair <live-id> <live-id>");
      process.exitCode = 1;
      return;
    }

    const outcome = await machineLive().pair({ first, second });

    console.log(livePairText(outcome));
    process.exitCode = outcome.kind === "refused" ? 1 : 0;
  },
  unpair: async (arguments_) => {
    const [pair] = arguments_;

    if (pair === undefined || arguments_.length !== 1) {
      console.log("Usage: shadowclone live unpair <pair-id>");
      process.exitCode = 1;
      return;
    }

    const outcome = await machineLive().unpair(pair);

    console.log(liveUnpairText(outcome));
    process.exitCode = outcome.kind === "refused" ? 1 : 0;
  },
  pairs: async () => {
    const pairs = await machineLive().pairs();

    console.log(pairs.length === 0 ? "No open pairs." : livePairLines(pairs).join("\n"));
  },
  hook,
};

export async function liveCommand(arguments_: readonly string[]): Promise<void> {
  const [operation = "", ...rest] = arguments_;
  const handler = operations[operation];

  if (handler === undefined) {
    console.log(liveUsage);
    process.exitCode = operation === "" ? 0 : 1;
    return;
  }

  await handler(rest);
}
