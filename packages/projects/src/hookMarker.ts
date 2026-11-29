import { constants, closeSync, existsSync, openSync, unlinkSync } from "node:fs";
import path from "node:path";
import type { Database } from "bun:sqlite";

export function updateHookMarker(options: { db: Database; directory: string }) {
  const marker = path.join(options.directory, "active");
  const needed = options.db
    .query(
      "SELECT 1 FROM seats WHERE engine!='mcp' AND state IN ('starting','attached','invited','connected') LIMIT 1",
    )
    .get();
  if (needed && !existsSync(marker))
    closeSync(
      openSync(marker, constants.O_WRONLY | constants.O_CREAT | constants.O_NOFOLLOW, 0o600),
    );
  if (!needed && existsSync(marker)) unlinkSync(marker);
}
