const scpRemote = /^(?:[^@/\s]+@)?([^:/\s]+):(?!\/)(.+)$/;
const bareRemote = /^([a-z0-9-]+(?:\.[a-z0-9-]+)+)\/([^\s]+\/[^\s]+)$/i;

function cleanPath(value: string): string {
  return value
    .replace(/^\/+/, "")
    .replace(/\/+$/, "")
    .replace(/\.git$/i, "");
}

export function normalizeRemote(remote: string): string | null {
  const trimmed = remote.trim();
  if (!trimmed) return null;
  const scp = scpRemote.exec(trimmed);
  if (scp && !trimmed.includes("://")) {
    const [, host = "", repositoryPath = ""] = scp;
    const cleaned = cleanPath(repositoryPath);
    return cleaned.includes("/") ? `${host}/${cleaned}`.toLowerCase() : null;
  }
  const bare = bareRemote.exec(trimmed);
  if (bare) return `${bare[1]}/${cleanPath(bare[2] ?? "")}`.toLowerCase();
  if (!/^[a-z+]+:\/\//i.test(trimmed)) return null;
  const url = URL.parse(trimmed);
  if (!url?.hostname || url.protocol === "file:") return null;
  const cleaned = cleanPath(decodeURIComponent(url.pathname));
  return cleaned.includes("/") ? `${url.hostname}/${cleaned}`.toLowerCase() : null;
}

export function readOriginRemote(directory: string): string | null {
  const result = Bun.spawnSync(["git", "-C", directory, "remote", "get-url", "origin"], {
    stdout: "pipe",
    stderr: "ignore",
  });
  if (result.exitCode !== 0) return null;
  return normalizeRemote(result.stdout.toString());
}
