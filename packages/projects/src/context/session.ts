import type { Engine } from "../browser";
import type { Store } from "../database";
import { joinCheckout } from "../members";
import { checkoutPointer, recordHandoff } from "./index";
import { recordSighting } from "./sightings";

export type SessionMember = {
  readonly liveId: string;
  readonly started: string;
  readonly engine: Exclude<Engine, "mcp">;
};

export function projectSessionNotice(
  options: Store & {
    readonly event: string;
    readonly cwd: string;
    readonly session: string;
    readonly member?: SessionMember;
  },
): string | null {
  if (options.event === "SessionStart") {
    const pointer = checkoutPointer(options);
    if (!pointer) {
      recordSighting(options);
      return null;
    }
    const joined = options.member ? joinCheckout({ ...options, ...options.member }) : null;
    return joined ? `${pointer}\n\n${joined}` : pointer;
  }
  if (options.event === "Stop" || options.event === "SessionEnd") recordHandoff(options);
  return null;
}
