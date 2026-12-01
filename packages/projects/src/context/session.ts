import type { Store } from "../database";
import { checkoutPointer, recordHandoff } from "./index";
import { recordSighting } from "./sightings";

export function projectSessionNotice(
  options: Store & { readonly event: string; readonly cwd: string; readonly session: string },
): string | null {
  if (options.event === "SessionStart") {
    const pointer = checkoutPointer(options);
    if (!pointer) recordSighting(options);
    return pointer;
  }
  if (options.event === "Stop" || options.event === "SessionEnd") recordHandoff(options);
  return null;
}
