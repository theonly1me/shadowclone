const identity = [
  "-c",
  "user.name=shadowclone",
  "-c",
  "user.email=projects@shadowclone.invalid",
  "-c",
  "commit.gpgsign=false",
] as const;

export function runGit(options: { readonly directory: string; readonly args: readonly string[] }): string {
  const result = Bun.spawnSync(["git", ...identity, "-C", options.directory, ...options.args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  if (result.exitCode !== 0)
    throw new Error(`git ${options.args[0] ?? ""} failed in the project context: ${result.stderr.toString().trim()}`);
  return result.stdout.toString();
}

export function changedFiles(directory: string): readonly string[] {
  return runGit({ directory, args: ["status", "--porcelain", "--untracked-files=all", "-z"] })
    .split("\0")
    .filter(Boolean)
    .map((entry) => entry.slice(3));
}

export function commitAll(options: { readonly directory: string; readonly message: string }): string | null {
  if (changedFiles(options.directory).length === 0) return null;
  runGit({ directory: options.directory, args: ["add", "--all"] });
  runGit({ directory: options.directory, args: ["commit", "--quiet", "--no-verify", "-m", options.message] });
  return runGit({ directory: options.directory, args: ["rev-parse", "HEAD"] }).trim();
}
