import type { projectIndex } from "@shadowclone/projects/browser";
import type { z } from "zod";

type LiveSession = z.infer<typeof projectIndex>["sessions"][number];

export function liveSessionsFor(options: {
  readonly remotes: readonly string[];
  readonly sessions: readonly LiveSession[];
}): readonly LiveSession[] {
  const remotes = options.remotes.map((remote) => remote.toLowerCase());
  return options.sessions.filter((session) => {
    const repository = session.repository.toLowerCase();
    return repository.includes("/") && remotes.some((remote) => remote === repository || remote.endsWith(`/${repository}`));
  });
}
