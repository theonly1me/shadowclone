import path from "node:path";
import type { FileUpdate } from "@shadowclone/changes";
import { type EnvironmentState, skillResourceChanges } from "@shadowclone/environment";
import { fingerprint, seedSkillsDirectory } from "@shadowclone/core";
import { parseSkillDocument, loadSeedLibrary } from "@shadowclone/skills";
import { skillClassification } from "./classification";
import { changedOutsideBundle, installedFiles } from "./installedFiles";

type UpdatedSkill = {
  readonly name: string;
  readonly copies: number;
  readonly files: "all" | "unedited";
};

export type BuildSkillSyncReport = {
  readonly updated: readonly UpdatedSkill[];
  readonly kept: readonly { readonly name: string; readonly filePath: string }[];
};

type BuildSkillSync = BuildSkillSyncReport & {
  readonly state: EnvironmentState;
  readonly updates: readonly FileUpdate[];
};

export async function syncBuildSkills(options: {
  readonly state: EnvironmentState;
  readonly packagedSkillsDirectory?: string;
}): Promise<BuildSkillSync> {
  const packagedDirectory = options.packagedSkillsDirectory ?? (await seedSkillsDirectory());
  const packagedIds = new Set((await loadSeedLibrary()).skills.map((skill) => skill.id));
  const updates: FileUpdate[] = [];
  const updated: UpdatedSkill[] = [];
  const kept: { name: string; filePath: string }[] = [];
  let artifacts = [...options.state.artifacts];

  for (const build of options.state.builds) {
    const groups = Map.groupBy(
      options.state.artifacts.filter(
        (artifact) =>
          artifact.buildId === build.id &&
          artifact.kind === "skill" &&
          packagedIds.has(artifact.buildEntryId ?? "") &&
          build.edits[artifact.buildEntryId ?? ""] === undefined,
      ),
      (artifact) => artifact.buildEntryId ?? "",
    );

    for (const [entryId, copies] of groups) {
      const files = await installedFiles({
        copies,
        resources: options.state.artifacts.filter(
          (artifact) =>
            artifact.buildId === build.id &&
            artifact.kind === "resource" &&
            artifact.buildEntryId === entryId,
        ),
      });
      const changed = files
        .filter((file) => changedOutsideBundle({ skill: entryId, file }))
        .map(({ artifact }) => ({ kind: artifact.kind, name: artifact.name, filePath: artifact.filePath }));
      const editedSkillFiles = changed.filter((file) => file.kind === "skill");

      if (changed.length > editedSkillFiles.length) {
        kept.push(...changed.map(({ name, filePath }) => ({ name, filePath })));

        continue;
      }

      kept.push(...editedSkillFiles.map(({ name, filePath }) => ({ name, filePath })));

      const keepsSkillFile = editedSkillFiles.length > 0;

      const packagedText = await Bun.file(path.join(packagedDirectory, entryId, "SKILL.md")).text();
      const resources = await skillResourceChanges({
        source: path.join(packagedDirectory, entryId),
        destinations: copies.map((artifact) => artifact.filePath),
        state: { ...options.state, artifacts },
        scope: build.id,
        name: entryId,
      });

      if (resources.conflicts.length > 0) {
        kept.push(...resources.conflicts.map((filePath) => ({ name: entryId, filePath })));

        continue;
      }
      const entryUpdates = [
        ...files
          .filter(
            (file) =>
              !keepsSkillFile && file.artifact.kind === "skill" && file.text !== packagedText,
          )
          .map((file) => ({
            filePath: file.artifact.filePath,
            previous: file.text,
            next: packagedText,
          })),
        ...resources.updates.filter((update) => update.previous !== update.next),
      ];
      const description = parseSkillDocument(packagedText).metadata.description;
      const appliesWhen = skillClassification(packagedText).appliesWhen ?? undefined;

      artifacts = artifacts.map((artifact) =>
        !keepsSkillFile && copies.includes(artifact)
          ? { ...artifact, fingerprint: fingerprint(packagedText), description, appliesWhen }
          : artifact,
      );

      for (const resource of resources.artifacts) {
        const tracked = { ...resource, buildId: build.id, buildEntryId: entryId };
        const index = artifacts.findIndex((artifact) => artifact.filePath === resource.filePath);

        artifacts = index < 0 ? [...artifacts, tracked] : artifacts.with(index, tracked);
      }

      if (entryUpdates.length > 0) {
        updates.push(...entryUpdates);
        updated.push({
          name: entryId,
          copies: copies.filter((copy) =>
            entryUpdates.some(
              (update) =>
                update.filePath === copy.filePath ||
                update.filePath.startsWith(`${path.dirname(copy.filePath)}${path.sep}`),
            ),
          ).length,
          files: keepsSkillFile ? "unedited" : "all",
        });
      }
    }
  }

  return { state: { ...options.state, artifacts }, updates, updated, kept };
}

export function renderBuildSkillSync(report: BuildSkillSyncReport): readonly string[] {
  return [
    ...report.updated.map((entry) => {
      const copies = `${entry.copies} cop${entry.copies === 1 ? "y" : "ies"}`;

      return entry.files === "all"
        ? `Updated ${entry.name} to the bundled version (${copies}).`
        : `Updated the files you did not edit in ${entry.name} to the bundled version (${copies}).`;
    }),
    ...report.kept.map(
      (entry) =>
        `Kept your edited copy of ${entry.name} at ${entry.filePath}. Review it in shadowclone wizard.`,
    ),
  ];
}
