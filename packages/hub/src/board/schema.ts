import { z } from "zod";
import { boardPairSchema, boardSessionSchema } from "@shadowclone/live/board";

const nodeName = z.string().min(1);

export const fleetNodeSchema = z.discriminatedUnion("status", [
  z.strictObject({
    name: nodeName,
    status: z.literal("online"),
    live: z.enum(["on", "off"]),
    ended: z.number().int().nonnegative(),
    clones: z.number().int().nonnegative(),
  }),
  z.strictObject({ name: nodeName, status: z.literal("text"), text: z.string() }),
  z.strictObject({ name: nodeName, status: z.literal("failed"), text: z.string() }),
  z.strictObject({
    name: nodeName,
    status: z.literal("offline"),
    lastSeenAt: z.string().nullable(),
  }),
]);

export type FleetNode = z.infer<typeof fleetNodeSchema>;

export const fleetSessionSchema = boardSessionSchema.extend({ node: nodeName });

export type FleetSession = z.infer<typeof fleetSessionSchema>;

export const fleetPairSchema = boardPairSchema.extend({ node: nodeName });

export type FleetPair = z.infer<typeof fleetPairSchema>;

export const boardProjectSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  open: z.array(z.string()),
  openCount: z.number().int().nonnegative(),
  taken: z.array(z.strictObject({ step: z.string(), session: z.string() })),
  decisions: z.number().int().nonnegative(),
});

export const fleetProjectSchema = boardProjectSchema.extend({ node: nodeName });

export type FleetProject = z.infer<typeof fleetProjectSchema>;

export const fleetBoardSchema = z.strictObject({
  kind: z.literal("fleet"),
  hub: nodeName,
  nodes: z.array(fleetNodeSchema),
  sessions: z.array(fleetSessionSchema),
  pairs: z.array(fleetPairSchema),
  projects: z.array(fleetProjectSchema).default([]),
});

export type FleetBoard = z.infer<typeof fleetBoardSchema>;
