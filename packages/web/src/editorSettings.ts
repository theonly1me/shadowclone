import { readFile } from "node:fs/promises";
import path from "node:path";
import { ownedWrite, type ProjectPaths } from "@shadowclone/core";
import { type EditorSettings, editorSettingsSchema } from "./editorSettingsProtocol";

const defaultSettings: EditorSettings = { buildNaming: true };

function settingsFile(paths: ProjectPaths): string {
  return path.join(paths.shadowcloneDirectory, "editor.json");
}

function parsedSettings(text: string): EditorSettings {
  try {
    return editorSettingsSchema.parse(JSON.parse(text));
  } catch {
    return defaultSettings;
  }
}

export async function readEditorSettings(paths: ProjectPaths): Promise<EditorSettings> {
  const text = await readFile(settingsFile(paths), "utf8").catch(() => null);
  return text === null ? defaultSettings : parsedSettings(text);
}

export async function saveEditorSettings(options: {
  readonly paths: ProjectPaths;
  readonly input: unknown;
}): Promise<EditorSettings> {
  const settings = editorSettingsSchema.parse(options.input);
  await ownedWrite({ path: settingsFile(options.paths), content: `${JSON.stringify(settings)}\n` });
  return settings;
}
