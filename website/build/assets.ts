import { cp, mkdir } from "node:fs/promises";
import path from "node:path";

const productScreenshots = ["projects-home.jpg", "project-plan.jpg", "project-board.jpg", "agent-builds.jpg"] as const;

export async function copyStaticFiles(options: {
  readonly rootDirectory: string;
  readonly outputDirectory: string;
}): Promise<void> {
  const imagesDirectory = path.join(options.outputDirectory, "images");
  await mkdir(imagesDirectory, { recursive: true });

  for (const screenshot of productScreenshots) {
    await cp(path.join(options.rootDirectory, "docs", "assets", screenshot), path.join(imagesDirectory, screenshot));
  }

  await cp(
    path.join(options.rootDirectory, "packages", "design", "fonts"),
    path.join(options.outputDirectory, "fonts"),
    { recursive: true },
  );

  await cp(
    path.join(options.rootDirectory, "packages", "web", "src", "client", "assets", "shadowclone-mark.svg"),
    path.join(options.outputDirectory, "favicon.svg"),
  );
}
