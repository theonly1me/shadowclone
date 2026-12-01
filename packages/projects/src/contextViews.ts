import { z } from "zod";

const openDecision = z.object({ id: z.string(), question: z.string() });

export const planSummary = z.object({
  file: z.string(),
  title: z.string(),
  status: z.string(),
  stage: z.string(),
  updated: z.string(),
  openDecisions: z.array(openDecision),
});

export const handoffSummary = z.object({
  file: z.string(),
  title: z.string(),
  excerpt: z.string(),
  modified: z.string(),
});

export const contextSummary = z.object({
  projectId: z.uuid(),
  name: z.string(),
  goal: z.string(),
  directory: z.string(),
  pointer: z.string(),
  state: z.string().nullable(),
  remotes: z.array(z.string()),
  plans: z.array(planSummary),
  handoffs: z.array(handoffSummary),
  files: z.array(z.string()),
});

export const contextFile = z.object({ file: z.string(), text: z.string() });
export const contextWrite = z.union([
  z.object({ file: z.string(), commit: z.string().nullable() }),
  z.object({ file: z.string(), conflict: z.literal(true), current: z.string() }),
]);

export const boardItem = z.object({
  plan: z.string(),
  planTitle: z.string(),
  step: z.string(),
  done: z.boolean(),
  claim: z.object({ session: z.string(), claimed: z.string() }).nullable(),
});
export const claimResult = z.object({ claimed: z.boolean(), plan: z.string(), step: z.string(), by: z.string() });

export type BoardItem = z.infer<typeof boardItem>;
export type PlanSummary = z.infer<typeof planSummary>;
export type HandoffSummary = z.infer<typeof handoffSummary>;
export type ContextSummary = z.infer<typeof contextSummary>;
