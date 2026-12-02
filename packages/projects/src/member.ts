import { digest } from "./digest";
import { z } from "zod";
import { withWorkspace } from "./database";
import { acknowledge, authenticate, join, nextEvent } from "./membership";
import { startSession } from "./launcher";
import { synchronizePair } from "./binding";
import { requireActive, requireLive, type ProjectContext } from "./service";
import { workAction } from "./browser";
import { runWork } from "./work";
import { projectRole } from "./fields";

const projectId = z.uuid();
const key = z.string().regex(/^scproject_[a-f0-9]{64}$/);
const member = { projectId, key };
export const memberToolSchema = z.strictObject({
  operation: z.enum(["open", "join", "inbox", "ack", "wait", "start"]),
  projectId: projectId.optional(),
  key: key.optional(),
  invitation: key.optional(),
  eventId: z.uuid().optional(),
  requestId: z.uuid().optional(),
  seconds: z.number().int().min(1).max(45).optional(),
});
export const memberInput = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("open") }),
  z.strictObject({ operation: z.literal("join"), projectId, invitation: key }),
  z.strictObject({ operation: z.literal("inbox"), ...member }),
  z.strictObject({
    operation: z.literal("wait"),
    ...member,
    seconds: z.number().int().min(1).max(45).default(30),
  }),
  z.strictObject({ operation: z.literal("ack"), ...member, eventId: z.uuid() }),
  z.strictObject({ operation: z.literal("start"), requestId: z.uuid().optional(), role: projectRole.refine((role) => role !== "lead", "Start a worker role.").default("worker"), ...member }),
]);
export const participantWork = z.strictObject({ ...member, action: workAction });
export async function projectWork(options: ProjectContext & { input: unknown }) {
  const input = participantWork.parse(options.input);
  const liveEnabled = await options.live.enabled();
  return withWorkspace({
    ...options,
    id: input.projectId,
    run: (work) =>
      work.db
        .transaction(() => {
          requireActive(work);
          const identity = authenticate({ work, key: input.key, liveEnabled });
          return runWork({ work: { ...work, ...identity }, action: input.action });
        })
        .immediate(),
  });
}
export async function projectSession(
  options: ProjectContext & { input: unknown },
): Promise<unknown> {
  const input = memberInput.parse(options.input);
  if (input.operation === "open")
    return {
      instructions:
        "Open Projects with shadowclone project open or shadowclone project tui. Attach Claude Code or Codex by its session hook. For another local MCP client, select an IDE agent seat and ask the owner for its one-time join code.",
    };
  let liveEnabled = await options.live.enabled();
  const id = input.projectId;
  if (input.operation === "start") {
    await requireLive(options);
    return startSession({
      ...options,
      id,
      role: input.role,
      requestId: input.requestId,
      authorize: (work) => {
        requireActive(work);
        if (authenticate({ work, key: input.key, liveEnabled }).actor !== "lead")
          throw new Error("Only the project lead can start a worker.");
      },
    });
  }
  if (input.operation === "join") {
    const valid = withWorkspace({
      ...options,
      id,
      run: (work) =>
        work.db
          .query<{ engine: string }, [string, string, number]>(
            "SELECT engine FROM seats WHERE projectId=? AND invitation=? AND expires>=? AND state='invited'",
          )
          .get(id, digest(input.invitation), Date.now()),
    });
    if (!valid) throw new Error("Invalid or expired project invitation.");
    if (valid.engine !== "mcp") {
      await requireLive(options);
      await synchronizePair({ ...options, id });
    }
  }
  const deadline = Date.now() + (input.operation === "wait" ? input.seconds * 1000 : 0);
  for (;;) {
    const result = withWorkspace({
      ...options,
      id,
      run: (work) =>
        work.db
          .transaction(() => {
            requireActive(work);
            if (input.operation === "join") return join({ work, invitation: input.invitation });
            const { actor: role, generation } = authenticate({ work, key: input.key, liveEnabled });
            return input.operation === "ack"
              ? acknowledge({ work, role, generation, id: input.eventId })
              : nextEvent({ work, role, generation });
          })
          .immediate(),
    });
    if (result !== null || input.operation !== "wait" || Date.now() >= deadline) return result;
    await Bun.sleep(Math.min(500, Math.max(0, deadline - Date.now())));
    liveEnabled = await options.live.enabled();
  }
}
