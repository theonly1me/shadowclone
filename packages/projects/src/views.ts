import { z } from "zod";
import { documentKind, projectEngine, projectRole } from "./fields";

export const projectView = z.object({
  id: z.uuid(),
  name: z.string(),
  goal: z.string(),
  root: z.string(),
  archived: z.number(),
  allowStart: z.number(),
  revision: z.number(),
});
const seat = z.object({
  role: projectRole,
  engine: projectEngine,
  liveId: z.string().nullable(),
  generation: z.number(),
  state: z.string(),
  terminal: z.string().nullable(),
});
const thread = z.object({
  id: z.uuid(),
  title: z.string(),
  recipient: projectRole,
  state: z.string(),
  generation: z.number(),
  attempt: z.number().int().positive(),
});
export const projectEvent = z.object({
  sequence: z.number(),
  id: z.uuid(),
  threadId: z.uuid(),
  author: z.enum(["lead", "worker", "owner"]),
  kind: z.string(),
  text: z.string(),
  source: z.string().nullable(),
  created: z.string(),
});
const decision = z.object({
  id: z.uuid(),
  threadId: z.uuid(),
  question: z.string(),
  choices: z.string(),
  answer: z.string().nullable(),
});
export const documentView = z.object({
  id: z.uuid(),
  kind: documentKind,
  title: z.string(),
  revision: z.number().int().positive(),
  file: z.string(),
});
export const projectSnapshot = z.object({
  project: projectView,
  seats: seat.array(),
  threads: thread.array(),
  events: projectEvent.array(),
  decisions: decision.array(),
  documents: documentView.array(),
  acceptedPlan: documentView.nullable(),
});
export const projectIndex = z.object({
  suggestions: z.array(z.string()).default([]),
  projects: projectView.array(),
  pairs: z.array(z.object({ id: z.string(), sessions: z.tuple([z.string(), z.string()]) })),
  root: z.string(),
  enabled: z.boolean(),
  sessions: z.array(
    z.object({
      id: z.string(),
      engine: projectEngine,
      folder: z.string(),
      state: z.string(),
      repository: z.string(),
      branch: z.string().nullable(),
      startedAt: z.string(),
      updatedAt: z.string(),
      host: z.string().nullable(),
    }),
  ),
});

export type Project = z.infer<typeof projectView>;
export type Seat = z.infer<typeof seat>;
export type Thread = z.infer<typeof thread>;
export type Event = z.infer<typeof projectEvent>;
export type Decision = z.infer<typeof decision>;
export type Document = z.infer<typeof documentView>;
export type Snapshot = z.infer<typeof projectSnapshot>;
