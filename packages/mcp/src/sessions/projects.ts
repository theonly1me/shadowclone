import { listProjects, projectBoard, summarizeContext } from "@shadowclone/projects";

export const projectsMetaKey = "shadowclone/projects";

export type BoardProject = {
  readonly id: string;
  readonly name: string;
  readonly open: readonly string[];
  readonly openCount: number;
  readonly taken: readonly { readonly step: string; readonly session: string }[];
  readonly decisions: number;
};

export function boardProjects(directory: string): BoardProject[] {
  const store = { directory };
  return listProjects(store)
    .filter((project) => !project.archived)
    .map((project) => {
      const items = projectBoard({ ...store, projectId: project.id });
      const summary = summarizeContext({ ...store, projectId: project.id });
      const open = items.filter((item) => !item.done && !item.claim);
      return {
        id: project.id,
        name: project.name,
        open: open.slice(0, 5).map((item) => item.step),
        openCount: open.length,
        taken: items.flatMap((item) => (!item.done && item.claim ? [{ step: item.step, session: item.claim.session }] : [])),
        decisions: summary.plans.reduce((total, plan) => total + plan.openDecisions.length, 0),
      };
    });
}
