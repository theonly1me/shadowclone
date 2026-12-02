import type { FleetBoard, FleetProject } from "../schema";
import { element, section } from "./elements";

function plural(options: { readonly value: number; readonly one: string; readonly many: string }): string {
  return `${options.value} ${options.value === 1 ? options.one : options.many}`;
}

function projectSummary(project: FleetProject): string {
  return [
    plural({ value: project.openCount, one: "open step", many: "open steps" }),
    plural({ value: project.taken.length, one: "step in progress", many: "steps in progress" }),
    ...(project.decisions ? [plural({ value: project.decisions, one: "decision waits", many: "decisions wait" })] : []),
  ].join(" · ");
}

function projectCard(options: { readonly project: FleetProject; readonly showNode: boolean }): HTMLElement {
  const { project } = options;
  const card = element({ tag: "article", className: "project" });
  const title = element({ tag: "h3", text: options.showNode ? `${project.name} · ${project.node}` : project.name });
  const lines = [
    ...project.taken.map((entry) => element({ tag: "li", className: "taken", text: `${entry.session}: ${entry.step}` })),
    ...project.open.map((step) => element({ tag: "li", text: step })),
  ];
  const list = element({ tag: "ul", className: "steps" });
  list.append(...lines);
  card.append(title, element({ tag: "p", className: "quiet", text: projectSummary(project) }), ...(lines.length ? [list] : []));
  return card;
}

export function projectsSection(board: FleetBoard): HTMLElement[] {
  if (!board.projects.length) return [];
  const showNode = board.nodes.length > 1;
  return [section({ title: "Projects", children: board.projects.map((project) => projectCard({ project, showNode })) })];
}

export function projectsHeadline(board: FleetBoard): HTMLElement[] {
  const open = board.projects.reduce((total, project) => total + project.openCount, 0);
  const decisions = board.projects.reduce((total, project) => total + project.decisions, 0);
  if (!board.projects.length) return [];
  const text = `${plural({ value: board.projects.length, one: "project", many: "projects" })}: ${plural({ value: open, one: "open step", many: "open steps" })}${decisions ? `, ${plural({ value: decisions, one: "decision waits", many: "decisions wait" })}` : ""}.`;
  return [element({ tag: "p", className: "quiet", text })];
}
