import path from "node:path";

type BuildOutcome = Awaited<ReturnType<typeof Bun.build>>;

function requireSuccess(options: { readonly outcome: BuildOutcome; readonly entry: string }): void {
  if (options.outcome.success) return;
  const messages = options.outcome.logs.map((log) => log.message).join("\n");
  throw new Error(`website: could not bundle ${options.entry}\n${messages}`);
}

export async function bundleCode(options: {
  readonly sourceDirectory: string;
  readonly outputDirectory: string;
}): Promise<void> {
  const assetsDirectory = path.join(options.outputDirectory, "assets");
  const styleEntry = path.join(options.sourceDirectory, "styles", "site.css");
  const scriptEntry = path.join(options.sourceDirectory, "main.ts");

  const styles = await Bun.build({
    entrypoints: [styleEntry],
    outdir: assetsDirectory,
    minify: true,
    external: ["*.woff2"],
    naming: "[name].[ext]",
  });
  requireSuccess({ outcome: styles, entry: styleEntry });

  const scripts = await Bun.build({
    entrypoints: [scriptEntry],
    outdir: assetsDirectory,
    minify: true,
    target: "browser",
    splitting: true,
    naming: { entry: "[name].[ext]", chunk: "[name]-[hash].[ext]" },
  });
  requireSuccess({ outcome: scripts, entry: scriptEntry });
}
