import { withPairLock } from "./pairing/lock";
import path from "node:path";
import { noop } from "@shadowclone/core";
import { changeFor, hookInputSchema, type HookContext, type HookInput } from "./hookChange";
import { activePairs } from "./pairs";
import { withOpenQuestion } from "./questionHook";
import { liveId, surfaceFrom, type LiveRecord } from "./record";
import { liveInboxText } from "./messages";
import { readRecord, writeRecord, takeInbox } from "./store";
import { recordPrompt } from "./task";
import { typeInbox } from "./typing";

export type { HookContext };

function appendProjectNotice(options: {
  output: Readonly<Record<string, unknown>> | null;
  event: string;
  notice: string;
}) {
  const { output, event, notice } = options;
  if (event === "Stop") {
    return {
      ...output,
      decision: "block",
      reason: [output?.reason, notice].filter(Boolean).join("\n\n"),
    };
  }
  const previous = output?.hookSpecificOutput;
  const prior =
    typeof previous === "object" && previous !== null && "additionalContext" in previous
      ? previous.additionalContext
      : null;
  return {
    ...output,
    hookSpecificOutput: {
      hookEventName: event,
      additionalContext: [prior, notice].filter(Boolean).join("\n\n"),
    },
  };
}

type TaskEvent = {
  readonly context: HookContext;
  readonly input: HookInput;
  readonly record: LiveRecord;
};

async function recordTaskEvent(options: TaskEvent): Promise<void> {
  const { context, input, record } = options;

  if (context.taskBriefs === undefined || input.agent_id !== undefined) {
    return;
  }

  if (input.hook_event_name === "UserPromptSubmit" && typeof input.prompt === "string") {
    await recordPrompt({
      paths: context.paths,
      id: record.id,
      prompt: input.prompt,
      now: context.now,
    });
  } else if (input.hook_event_name === "Stop" && record.state === "idle" && record.summary !== "") {
    context.taskBriefs.startWriter(record.id);
  }
}

function followTask(options: TaskEvent): Promise<void> {
  return recordTaskEvent(options).catch(noop);
}

function parseInput(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export async function handleLiveHook(options: {
  readonly context: HookContext;
  readonly input: string;
}): Promise<Readonly<Record<string, unknown>> | null> {
  const { context } = options;
  const input = hookInputSchema.safeParse(parseInput(options.input));

  if (!input.success) {
    return null;
  }

  const id = liveId({ engine: context.engine, sessionId: input.data.session_id });
  const change = await changeFor({ context, input: input.data, id });

  if (change === null) {
    return null;
  }

  const existing = await readRecord({ paths: context.paths, id });
  const cwd = input.data.cwd ?? context.paths.home;
  const facts =
    existing === null || input.data.hook_event_name === "SessionStart"
      ? await context.gitFacts(cwd)
      : null;
  const now = context.now.toISOString();
  const base: LiveRecord = existing ?? {
    id,
    engine: context.engine,
    repository: path.basename(cwd),
    branch: null,
    folder: path.basename(cwd),
    state: "idle",
    startedAt: now,
    updatedAt: now,
    summary: "",
    attention: null,
    surface: surfaceFrom(context.environment),
  };

  const record = await withOpenQuestion({
    paths: context.paths,
    record: {
      ...base,
      ...(facts === null
        ? {}
        : { repository: facts.repository ?? path.basename(cwd), branch: facts.branch }),
      ...change.record,
      updatedAt: now,
    },
    event: input.data.hook_event_name,
    now: context.now,
  });

  await writeRecord({ paths: context.paths, record });
  await followTask({ context, input: input.data, record });

  if (record.state === "ended") {
    await withPairLock({ paths: context.paths, run: () => activePairs(context.paths) });
  }

  if (change.typeWaiting === true && record.surface !== null) {
    await typeInbox({
      paths: context.paths,
      id,
      surface: record.surface,
      typeText: context.typeText,
      now: context.now,
    });
  }

  let output = change.output;
  const event = input.data.hook_event_name;
  if (input.data.agent_id === undefined) {
    if (["SessionStart", "UserPromptSubmit", "PostToolUse", "Stop"].includes(event)) {
      const notes = await takeInbox({ paths: context.paths, id, hookOnly: true });
      if (notes.length)
        output = appendProjectNotice({ output, event, notice: liveInboxText(notes) });
    }
    try {
      const notice = context.projectNotice?.({ record, event, cwd });
      if (notice) output = appendProjectNotice({ output, event, notice });
    } catch {
      return output;
    }
  }
  return output;
}

export async function runLiveHook(options: {
  readonly enabled: () => Promise<boolean>;
  readonly context: HookContext;
  readonly input: string;
}): Promise<Readonly<Record<string, unknown>> | null> {
  if (!(await options.enabled().catch(() => false))) {
    return null;
  }

  return handleLiveHook(options).catch(() => null);
}
