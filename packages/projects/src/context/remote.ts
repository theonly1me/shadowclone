const maximumRemoteLength = 2000;
const hostName = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const scpHost = /^(?:[^@/\s]+@)?([^:/\s]+)$/;

function cleanPath(value: string): string {
  const segments = value.split("/").filter(Boolean);
  const last = segments.pop() ?? "";
  const name = last.toLowerCase().endsWith(".git") ? last.slice(0, -4) : last;
  return [...segments, name].filter(Boolean).join("/");
}

function joined(options: { readonly host: string; readonly path: string }): string | null {
  const cleaned = cleanPath(options.path);
  return cleaned.includes("/") && !/\s/.test(cleaned) ? `${options.host}/${cleaned}`.toLowerCase() : null;
}

export function normalizeRemote(remote: string): string | null {
  const trimmed = remote.trim();
  if (!trimmed || trimmed.length > maximumRemoteLength) return null;
  if (trimmed.includes("://")) {
    if (!/^[a-z+]+:\/\//i.test(trimmed)) return null;
    const url = URL.parse(trimmed);
    if (!url?.hostname || url.protocol === "file:") return null;
    return joined({ host: url.hostname, path: decodeURIComponent(url.pathname) });
  }
  const colon = trimmed.indexOf(":");
  if (colon > 0 && trimmed[colon + 1] !== "/") {
    const host = scpHost.exec(trimmed.slice(0, colon))?.[1];
    return host ? joined({ host, path: trimmed.slice(colon + 1) }) : null;
  }
  const slash = trimmed.indexOf("/");
  const host = trimmed.slice(0, slash);
  return slash > 0 && hostName.test(host) ? joined({ host, path: trimmed.slice(slash + 1) }) : null;
}

export function readOriginRemote(directory: string): string | null {
  const result = Bun.spawnSync(["git", "-C", directory, "remote", "get-url", "origin"], {
    stdout: "pipe",
    stderr: "ignore",
  });
  if (result.exitCode !== 0) return null;
  return normalizeRemote(result.stdout.toString());
}
