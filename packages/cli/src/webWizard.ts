import { canonicalPath, projectPaths } from "@shadowclone/core";
import { serveBuildWizard } from "@shadowclone/web";

export async function runWebWizard(
  options: {
    readonly repository?: boolean;
    readonly projects?: boolean;
    readonly projectId?: string;
    readonly open?: boolean;
  } = {},
): Promise<void> {
  const wizard = serveBuildWizard({
    paths: projectPaths,
    cwd: canonicalPath(process.cwd()),
    projects: options.projects,
    projectId: options.projectId,
    scope: options.repository ? "private" : "global",
  });

  console.log(`Open your local ${options.projects ? "projects" : "skill tree"}: ${wizard.url}`);
  console.log("Keep this terminal open. Press Ctrl+C to close the editor.");

  const stop = () => {
    wizard.stop();
    process.exit(0);
  };

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  if (options.open === false) {
    return;
  }

  const command = process.platform === "darwin" ? "open" : "xdg-open";
  const executable = Bun.which(command);

  if (executable) {
    const child = Bun.spawn([executable, wizard.url], {
      stdout: "ignore",
      stderr: "ignore",
    });

    await child.exited;
  }
}
