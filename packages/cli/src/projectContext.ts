import {
  changeRemote,
  checkoutPointer,
  contextPointer,
  listProjects,
  openContext,
  projectStore,
  readOriginRemote,
  recordSighting,
} from "@shadowclone/projects";

export const contextUsage =
  "Project context: resume [project] | project here | project link <project> [remote] | project unlink <project> <remote> | project context <project>";

function findProject(query: string) {
  const projects = listProjects(projectStore()).filter((project) => !project.archived);
  const found =
    projects.find((project) => project.id === query) ??
    projects.find((project) => project.name.toLowerCase() === query.toLowerCase());
  if (found) return found;
  const names = projects.map((project) => `"${project.name}"`).join(", ");
  throw new Error(names ? `No project is named "${query}". Projects: ${names}.` : "There are no projects yet.");
}

export function resumeCommand(args: readonly string[]): void {
  const [query, ...extra] = args;
  if (extra.length) throw new Error(contextUsage);
  if (!query) {
    const pointer = checkoutPointer({ ...projectStore(), cwd: process.cwd() });
    if (!pointer)
      throw new Error("No project links this repository. Run shadowclone resume <project>, or shadowclone project link <project> here.");
    console.log(pointer);
    return;
  }
  const project = findProject(query);
  const view = openContext({ ...projectStore(), projectId: project.id });
  console.log(contextPointer({ name: view.name, directory: view.directory }));
}

export function projectContextCommand(args: readonly string[]): boolean {
  const [operation, query, value, ...extra] = args;
  if (operation === "here") {
    if (query) throw new Error(contextUsage);
    const pointer = checkoutPointer({ ...projectStore(), cwd: process.cwd() });
    if (!pointer) recordSighting({ ...projectStore(), cwd: process.cwd() });
    console.log(pointer ?? "No shadowclone project links this repository.");
    return true;
  }
  if (operation !== "link" && operation !== "unlink" && operation !== "context") return false;
  if (!query || extra.length) throw new Error(contextUsage);
  const project = findProject(query);
  const store = { ...projectStore(), projectId: project.id };
  if (operation === "context") {
    console.log(JSON.stringify(openContext(store), null, 2));
    return true;
  }
  const remote = value ?? readOriginRemote(process.cwd());
  if (!remote) throw new Error(`Give the remote to ${operation}, or run this inside a checkout that has an origin remote.`);
  const remotes = changeRemote({ ...store, remote, linked: operation === "link" });
  console.log(remotes.length ? `${project.name} links: ${remotes.join(", ")}` : `${project.name} links no repositories.`);
  return true;
}
