import path from "node:path";
import { acquireLocalLock } from "@shadowclone/core";
import { ensureDirectory } from "../files";
import type { LivePaths } from "../paths";

export async function withPairLock<T>(options: {
  paths: LivePaths;
  run: () => Promise<T>;
}): Promise<T> {
  await ensureDirectory(options.paths);
  const file = path.join(path.dirname(options.paths.directory), "locks", "live-pairing.sqlite");
  const expires = Date.now() + 5000;
  for (;;) {
    const lock = await acquireLocalLock(file);
    if (lock) {
      try {
        return await options.run();
      } finally {
        lock.release();
      }
    }
    if (Date.now() >= expires)
      throw new Error("Another session is updating live pairs. Retry the action.");
    await Bun.sleep(25);
  }
}
