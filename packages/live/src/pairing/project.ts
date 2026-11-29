import { withPairLock } from "./lock";
import { activePairs, removePair } from "../pairs";
import { createPair } from "./create";
import type { LivePaths } from "../paths";

export async function reconcileProjectPair(options: {
  paths: LivePaths;
  project: string;
  sessions: (pairs: readonly (readonly string[])[]) => readonly string[];
  enabled: () => Promise<boolean>;
}): Promise<void> {
  await withPairLock({
    paths: options.paths,
    run: async () => {
      const pairs = await activePairs(options.paths);
      const sessions = options.sessions(
        pairs.map((pair) => pair.sides.map((side) => side.session)),
      );
      const exact = pairs.find((pair) =>
        pair.sides.every((side) => sessions.includes(side.session)),
      );
      for (const pair of pairs.filter((p) => p.project === options.project && p.id !== exact?.id))
        await removePair({ paths: options.paths, id: pair.id });
      const [first, second] = sessions;
      if (!first || !second || exact) return;
      if (!(await options.enabled())) throw new Error("Live sessions are off.");
      const result = await createPair({
        first,
        second,
        project: options.project,
        context: {
          paths: options.paths,
          enabled: options.enabled,
          now: () => new Date(),
          typeText: async () => false,
        },
      });
      if (result.kind === "refused") throw new Error(result.reason);
    },
  });
}
