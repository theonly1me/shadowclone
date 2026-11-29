import { redactSecrets } from "@shadowclone/redact";

export function projectText(text: string): string {
  return redactSecrets({ text, homeDirectory: "" });
}
