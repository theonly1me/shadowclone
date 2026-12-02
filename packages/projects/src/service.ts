import { reconcileTerminals } from "./terminalStatus";
import { attachSessions, synchronizePair } from "./binding";
import path from "node:path";
import { projectPaths, type ProjectPaths } from "@shadowclone/core";
import { localLive, liveSessionsEnabled, livePaths, type LiveSessions } from "@shadowclone/live";
import { ownerAction, type CreateInput } from "./browser";
import { createProject, listProjects, readProject, snapshot } from "./catalog";
import { withWorkspace, type Store, type Workspace } from "./database";
import { startSession, launchLocal, type Launcher } from "./launcher";
import { disconnect, inviteIde } from "./membership";
import { addWorker, removeWorker } from "./members";
import { runWork } from "./work";
import { projectText } from "./content";
import { removeProject } from "./remove";
import { openSightings } from "./context/sightings";
import { contextOwnerAction, startContext } from "./contextActions";

export function projectStore(paths: ProjectPaths = projectPaths): Store {
  return { directory: path.join(paths.shadowcloneDirectory, "projects") };
}
export type ProjectContext = Store & { live: LiveSessions; launch: Launcher };
export function localProjects(paths: ProjectPaths = projectPaths): ProjectContext {
  const live = localLive({
    paths: livePaths(path.dirname(paths.shadowcloneDirectory)),
    enabled: () =>
      liveSessionsEnabled({
        configPath: paths.configFile,
        managedConfigPath: paths.managedConfigFile,
      }),
    typeText: async () => false,
  });
  return { ...projectStore(paths), live, launch: launchLocal };
}
export function requireActive(work: Workspace): void {
  if (readProject(work).archived) throw new Error("This project is archived.");
}
export async function requireLive(context: ProjectContext): Promise<void> {
  if (!(await context.live.enabled()))
    throw new Error("Run shadowclone live enable and restart the native sessions.");
}
export async function indexProjects(options: ProjectContext & { root: string }) {
  const sessions = await options.live.list();
  return {
    projects: listProjects(options),
    suggestions: openSightings(options),
    pairs: await options.live.pairs(),
    root: options.root,
    enabled: await options.live.enabled(),
    sessions: sessions
      .filter((s) => s.state !== "ended")
      .map(({ id, engine, folder, state, repository, branch, startedAt, updatedAt, surface }) => ({
        id,
        engine,
        folder,
        state,
        repository,
        branch,
        startedAt,
        updatedAt,
        host: surface?.kind ?? null,
      })),
  };
}
export function createLocalProject(options: ProjectContext & { input: CreateInput }) {
  const created = createProject(options);
  const linkNote = startContext({ ...options, projectId: created.project.id, root: created.project.root });
  return linkNote ? { ...created, linkNote } : created;
}
export async function ownerProject(
  options: ProjectContext & { id: string; input: unknown },
): Promise<unknown> {
  const action = ownerAction.parse(options.input);
  switch (action.operation) {
    case "invite":
      return withWorkspace({
        ...options,
        run: (work) =>
          work.db
            .transaction(() => {
              requireActive(work);
              return inviteIde(work, action.role);
            })
            .immediate(),
      });
    case "attach":
      return attachSessions({ ...options, selection: [action] });
    case "pair":
      return attachSessions({
        ...options,
        selection: [
          { role: "lead", liveId: action.lead },
          { role: "worker", liveId: action.worker },
        ],
      });
    case "addWorker":
    case "removeWorker":
      return withWorkspace({
        ...options,
        run: (work) =>
          work.db
            .transaction(() => {
              requireActive(work);
              if (action.operation === "addWorker") return addWorker({ work, engine: action.engine });
              removeWorker({ work, role: action.role });
              return snapshot(work);
            })
            .immediate(),
      });
    case "detach":
    case "archive": {
      const result = withWorkspace({
        ...options,
        run: (work) =>
          work.db
            .transaction(() => {
              if (action.operation === "archive") {
                for (const { role } of work.db
                  .query<{ role: string }, [string]>("SELECT role FROM seats WHERE projectId=?")
                  .all(work.projectId))
                  disconnect({ work, role });
                work.db.query("UPDATE projects SET archived=1 WHERE id=?").run(work.projectId);
              } else {
                requireActive(work);
                disconnect({ work, role: action.role });
              }
              return snapshot(work);
            })
            .immediate(),
      });
      if (await options.live.enabled()) await synchronizePair(options);
      return result;
    }
    case "start":
      await requireLive(options);
      return startSession({
        ...options,
        role: action.role,
        requestId: action.requestId,
        authorize: requireActive,
      });
    case "read":
      return withWorkspace({
        ...options,
        run: (work) => {
          reconcileTerminals(work);
          return work.db.transaction(() => snapshot(work))();
        },
      });
    case "remove":
      return removeProject({ ...options, confirm: action.confirm });
    case "context":
    case "link":
    case "unlink":
    case "readFile":
    case "writeFile":
    case "overview":
    case "board":
    case "claimStep":
    case "releaseStep":
      return contextOwnerAction({ ...options, projectId: options.id, action });
    default:
      return withWorkspace({
        ...options,
        run: (work) =>
          work.db
            .transaction(() => {
              switch (action.operation) {
                case "rename":
                  requireActive(work);
                  work.db
                    .query("UPDATE projects SET name=? WHERE id=?")
                    .run(projectText(action.name), work.projectId);
                  return snapshot(work);
                default:
                  return runWork({ work: { ...work, actor: "owner", generation: 0 }, action });
              }
            })
            .immediate(),
      });
  }
}
