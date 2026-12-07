import path from "node:path";
import type { EnvironmentArtifact } from "@shadowclone/environment";
import { fingerprint, readLocalFile } from "@shadowclone/core";
import { isBundledVersion } from "@shadowclone/skills";

type InstalledFile = {
  readonly artifact: EnvironmentArtifact;
  readonly bundledFile: string | null;
  readonly text: string | null;
};

export async function installedFiles(options: {
  readonly copies: readonly EnvironmentArtifact[];
  readonly resources: readonly EnvironmentArtifact[];
}): Promise<readonly InstalledFile[]> {
  const directories = options.copies.map((copy) => path.dirname(copy.filePath));

  return Promise.all(
    [...options.copies, ...options.resources].map(async (artifact) => {
      const directory = directories.find((candidate) =>
        artifact.filePath.startsWith(`${candidate}${path.sep}`),
      );

      return {
        artifact,
        bundledFile:
          artifact.kind === "skill"
            ? "SKILL.md"
            : directory === undefined
              ? null
              : path.relative(directory, artifact.filePath).split(path.sep).join("/"),
        text: await readLocalFile({
          filePath: artifact.filePath,
          encoding: artifact.kind === "resource" ? "base64" : "utf8",
        }),
      };
    }),
  );
}

export function changedOutsideBundle(options: {
  readonly skill: string;
  readonly file: InstalledFile;
}): boolean {
  const { bundledFile, text } = options.file;

  return (
    text !== null &&
    (bundledFile === null ||
      !isBundledVersion({
        skill: options.skill,
        file: bundledFile,
        fingerprint: fingerprint(text),
      }))
  );
}
