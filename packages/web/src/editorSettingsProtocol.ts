import { z } from "zod";

export const editorSettingsSchema = z.strictObject({ buildNaming: z.boolean() });
export type EditorSettings = z.infer<typeof editorSettingsSchema>;
