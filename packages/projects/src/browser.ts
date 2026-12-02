import { z } from "zod";

import { projectRole, projectEngine, documentKind } from "./fields";
export { projectRole, projectEngine, documentKind, isWorker } from "./fields";
export * from "./views";
const title = z.string().trim().min(1).max(160);
const text = z.string().trim().min(1).max(8000);
const id = z.uuid();
const request = { requestId: id };
const thread = { threadId: id };
const document = {
  kind: documentKind,
  title,
  content: z.string().min(1).max(1_000_000),
  documentId: id.optional(),
  revision: z.number().int().positive().optional(),
};
const documents = z
  .array(z.strictObject({ id, revision: z.number().int().positive() }))
  .max(12)
  .optional();
const note = { ...thread, text, ...request };
const operations = [
  z.strictObject({ operation: z.literal("read") }),
  z.strictObject({
    operation: z.literal("history"),
    ...thread,
    before: z.number().int().positive().optional(),
  }),
  z.strictObject({ operation: z.literal("source"), eventId: id }),
  z.strictObject({
    operation: z.literal("events"),
    ...thread,
    after: z.number().int().nonnegative().default(0),
  }),
  z.strictObject({ operation: z.literal("share"), ...note, source: id }),
  z.strictObject({ operation: z.literal("thread"), title, recipient: projectRole, ...request }),
  z.strictObject({ operation: z.literal("message"), ...note, replyTo: id.optional() }),
  z.strictObject({
    operation: z.literal("assign"),
    title,
    text,
    recipient: projectRole.optional(),
    documents,
    revision: z.number().int().positive().optional(),
    ...request,
  }),
  z.strictObject({
    operation: z.literal("claim"),
    attempt: z.number().int().positive().default(1),
    ...thread,
    ...request,
  }),
  z.strictObject({
    operation: z.literal("report"),
    attempt: z.number().int().positive().default(1),
    ...note,
    documents,
    failed: z.boolean().optional(),
  }),
  z.strictObject({
    operation: z.literal("ask"),
    ...note,
    options: z.array(title).max(4).default([]),
  }),
  z.strictObject({ operation: z.literal("publish"), ...document, ...request }),
  z.strictObject({ operation: z.literal("takeStep"), plan: z.string().max(240).default(""), step: z.string().min(1).max(400) }),
  z.strictObject({ operation: z.literal("giveBackStep"), plan: z.string().max(240).default(""), step: z.string().min(1).max(400) }),
  z.strictObject({
    operation: z.literal("document"),
    documentId: id,
    revision: z.number().int().positive().optional(),
  }),
] as const;

export const workAction = z.discriminatedUnion("operation", operations);
const contextFile = z.string().min(1).max(240);
export const contextActions = [
  z.strictObject({ operation: z.literal("context") }),
  z.strictObject({ operation: z.literal("link"), remote: z.string().min(1).max(400) }),
  z.strictObject({ operation: z.literal("unlink"), remote: z.string().min(1).max(400) }),
  z.strictObject({ operation: z.literal("readFile"), file: contextFile }),
  z.strictObject({
    operation: z.literal("writeFile"),
    file: contextFile,
    text: z.string().max(256_000),
    base: z.string().max(256_000).optional(),
  }),
  z.strictObject({ operation: z.literal("overview") }),
  z.strictObject({ operation: z.literal("board") }),
  z.strictObject({ operation: z.literal("claimStep"), plan: z.string().max(240), step: z.string().min(1).max(400) }),
  z.strictObject({ operation: z.literal("releaseStep"), plan: z.string().max(240), step: z.string().min(1).max(400) }),
] as const;
export const ownerAction = z.discriminatedUnion("operation", [
  ...operations,
  ...contextActions,
  z.strictObject({ operation: z.literal("invite"), role: projectRole }),
  z.strictObject({
    operation: z.literal("accept"),
    documentId: id,
    revision: z.number().int().positive(),
    ...request,
  }),
  z.strictObject({
    operation: z.literal("scope"),
    goal: text,
    revision: z.number().int().positive(),
    ...request,
  }),
  z.strictObject({
    operation: z.literal("attach"),
    role: projectRole,
    liveId: z.string().regex(/^live-[a-f0-9]{8}$/),
  }),
  z.strictObject({
    operation: z.literal("pair"),
    lead: z.string().regex(/^live-[a-f0-9]{8}$/),
    worker: z.string().regex(/^live-[a-f0-9]{8}$/),
  }),
  z.strictObject({ operation: z.literal("detach"), role: projectRole }),
  z.strictObject({ operation: z.literal("addWorker"), engine: projectEngine }),
  z.strictObject({ operation: z.literal("removeWorker"), role: projectRole }),
  z.strictObject({ operation: z.literal("start"), requestId: id.optional(), role: projectRole }),
  z.strictObject({ operation: z.literal("answer"), decisionId: id, text, ...request }),
  z.strictObject({ operation: z.literal("reassign"), ...thread, ...request }),
  z.strictObject({ operation: z.literal("cancel"), ...thread, ...request }),
  z.strictObject({ operation: z.literal("rename"), name: title }),
  z.strictObject({ operation: z.literal("archive") }),
  z.strictObject({ operation: z.literal("remove"), confirm: id }),
]);
export const createInput = z.strictObject({
  name: title,
  goal: text,
  root: z.string().min(1),
  lead: projectEngine,
  worker: projectEngine,
  allowStart: z.boolean().default(false),
});
export type Role = z.infer<typeof projectRole>;
export type Actor = Role | "owner";
export type Engine = z.infer<typeof projectEngine>;
export type Action = z.infer<typeof ownerAction>;
export type CreateInput = z.input<typeof createInput>;
export * from "./contextViews";
