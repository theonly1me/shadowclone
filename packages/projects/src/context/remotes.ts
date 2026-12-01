import type { Database } from "bun:sqlite";
import { normalizeRemote } from "./remote";

export function linkedRemotes(options: { readonly db: Database; readonly projectId: string }): string[] {
  return options.db
    .query<{ remote: string }, [string]>("SELECT remote FROM remotes WHERE projectId=? ORDER BY remote")
    .all(options.projectId)
    .map((row) => row.remote);
}

export function linkRemote(options: { readonly db: Database; readonly projectId: string; readonly remote: string }): string {
  const remote = normalizeRemote(options.remote);
  if (!remote) throw new Error("Give a remote such as github.com/owner/repository.");
  const owner = options.db
    .query<{ projectId: string; name: string }, [string]>(
      "SELECT remotes.projectId, projects.name FROM remotes JOIN projects ON projects.id=remotes.projectId WHERE remote=?",
    )
    .get(remote);
  if (owner && owner.projectId !== options.projectId)
    throw new Error(`${remote} is linked to the project "${owner.name}". Unlink it there first.`);
  options.db.query("INSERT OR IGNORE INTO remotes(remote,projectId) VALUES(?,?)").run(remote, options.projectId);
  return remote;
}

export function unlinkRemote(options: { readonly db: Database; readonly projectId: string; readonly remote: string }): void {
  const remote = normalizeRemote(options.remote) ?? options.remote;
  options.db.query("DELETE FROM remotes WHERE remote=? AND projectId=?").run(remote, options.projectId);
}

export function projectForRemote(options: { readonly db: Database; readonly remote: string }) {
  return options.db
    .query<{ id: string; name: string }, [string]>(
      "SELECT projects.id, projects.name FROM remotes JOIN projects ON projects.id=remotes.projectId WHERE remote=? AND archived=0",
    )
    .get(options.remote);
}
