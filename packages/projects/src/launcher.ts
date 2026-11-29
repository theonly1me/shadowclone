import { digest } from "./digest";
import type { Engine, Role } from "./browser";
import { newKey } from "./membership";
import { type Workspace, withWorkspace, type Store } from "./database";
import { readProject } from "./catalog";

type Launch = {
  engine: Exclude<Engine, "mcp">;
  root: string;
  terminal: string;
  nonce: string;
  role: Role;
};
export type Launcher = (launch: Launch) => Promise<void>;
export const launchLocal: Launcher = async (options) => {
  const tmux = Bun.which("tmux"),
    agent = Bun.which(options.engine);
  if (!tmux || !agent)
    throw new Error("Install tmux and the selected agent, or attach a running session.");
  const child = Bun.spawn(
    [
      tmux,
      "new-session",
      "-d",
      "-s",
      options.terminal,
      "-c",
      options.root,
      "-e",
      "SHADOWCLONE_PROJECT_LAUNCH=" + options.nonce,
      "--",
      agent,
      "The owner started this project session. Follow the shadowclone project hook invitation and read the project inbox.",
    ],
    { stdout: "ignore", stderr: "pipe" },
  );
  if ((await child.exited) !== 0)
    throw new Error(
      "tmux could not start the project session. Inspect tmux and reconnect before retrying.",
    );
};
function reserve(options: { work: Workspace; role: Role }): Launch | null {
  const { work, role } = options;
  const project = readProject(work);
  if (project.archived || !project.allowStart)
    throw new Error("The owner must allow local launch for this project.");
  const seat = work.db
    .query<{ engine: Engine; state: string; generation: number }, [string, Role]>(
      "SELECT engine,state,generation FROM seats WHERE projectId=? AND role=?",
    )
    .get(work.projectId, role);
  if (!seat) throw new Error("Unknown role.");
  if (seat.engine === "mcp")
    throw new Error("Start this agent in its IDE and issue a join code for its seat.");
  if (seat.state !== "empty") return null;
  const nonce = newKey();
  const terminal = "shadowclone-" + digest(nonce).slice(0, 16);
  work.db
    .query(
      "UPDATE seats SET state='starting',nonce=?,terminal=?,reservedAt=?,generation=generation+1 WHERE projectId=? AND role=?",
    )
    .run(digest(nonce), terminal, Date.now(), work.projectId, role);
  return { engine: seat.engine, role, root: project.root, terminal, nonce };
}
export async function startSession(
  options: Store & {
    id: string;
    role: Role;
    launch: Launcher;
    requestId?: string;
    authorize: (work: Workspace) => void;
  },
) {
  const launch = withWorkspace({
    ...options,
    run: (work) =>
      work.db
        .transaction(() => {
          options.authorize(work);
          if (options.requestId) {
            const receipt = work.db
              .query<{ role: string }, [string]>("SELECT role FROM work.launches WHERE request=?")
              .get(options.requestId);
            if (receipt) {
              if (receipt.role !== options.role)
                throw new Error("This launch request belongs to another role.");
              return null;
            }
            work.db
              .query("INSERT INTO work.launches VALUES(?,?)")
              .run(options.requestId, options.role);
          }
          return reserve({ work, role: options.role });
        })
        .immediate(),
  });
  if (!launch) return { status: "already reserved or attached" };
  try {
    await options.launch(launch);
  } catch (error) {
    withWorkspace({
      ...options,
      run: (work) =>
        work.db
          .query("UPDATE seats SET state='launch failed' WHERE projectId=? AND role=? AND nonce=?")
          .run(work.projectId, options.role, digest(launch.nonce)),
    });
    throw error;
  }
  return { status: "Started, waiting for session", terminal: launch.terminal };
}
