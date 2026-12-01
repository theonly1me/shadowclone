import { z } from "zod";

export const cloneItem = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("question"),
    id: z.string(),
    repository: z.string(),
    task: z.string(),
    question: z.object({
      id: z.string(),
      text: z.string(),
      options: z.array(z.string()),
      recommended: z.string().nullable(),
    }),
  }),
  z.object({
    kind: z.literal("pull"),
    id: z.string(),
    repository: z.string(),
    task: z.string(),
    pull: z.number(),
    url: z.string(),
  }),
]);
export const cloneItems = z.object({ items: z.array(cloneItem) });
export const cloneAnswer = z.strictObject({
  id: z.string().max(40),
  question: z.string().max(40),
  text: z.string().min(1).max(4000),
});

export type CloneItem = z.infer<typeof cloneItem>;
