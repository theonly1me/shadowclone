import type { Store } from "../database";
import { checkoutPointer, recordHandoff } from "./index";

export function projectSessionNotice(
  options: Store & { readonly event: string; readonly cwd: string; readonly session: string },
): string | null {
  if (options.event === "SessionStart") return checkoutPointer(options);
  if (options.event === "Stop" || options.event === "SessionEnd") recordHandoff(options);
  return null;
}
