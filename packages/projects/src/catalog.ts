import { projectText } from "./content";
import { existsSync, realpathSync, statSync } from "node:fs";
import { randomUUID } from "node:crypto";
import {
  type CreateInput,
  createInput,
  type Project,
  type Snapshot,
  type Seat,
  type Thread,
  type Event,
  type Decision,
  type Document,
} from "./browser";
import { type Store, type Workspace, withCatalog, withWorkspace } from "./database";

export function listProjects(store: Store): Project[] {
  if (!existsSync(store.directory)) return [];
  return withCatalog({
    ...store,
    run: (db) => db.query<Project, []>("SELECT * FROM projects ORDER BY rowid DESC").all(),
  });
}

export function readProject(work: Workspace): Project {
  const project = work.db
    .query<Project, [string]>("SELECT * FROM projects WHERE id=?")
    .get(work.projectId);
  if (!project) throw new Error("Project does not exist.");
  return project;
}

export function snapshot(work: Workspace): Snapshot {
  return {
    project: readProject(work),
    seats: work.db
      .query<Seat, [string]>(
        "SELECT role,engine,liveId,generation,state,terminal FROM seats WHERE projectId=? ORDER BY role!='lead', length(role), role",
      )
      .all(work.projectId),
    threads: work.db.query<Thread, []>("SELECT * FROM work.threads ORDER BY rowid").all(),
    events: work.db
      .query<Event, []>(
        "SELECT sequence,id,threadId,author,kind,text,source,created FROM (SELECT * FROM work.events ORDER BY sequence DESC LIMIT 500) ORDER BY sequence",
      )
      .all(),
    decisions: work.db.query<Decision, []>("SELECT * FROM work.decisions ORDER BY rowid").all(),
    acceptedPlan: work.db
      .query<Document, []>(
        "SELECT d.id,d.kind,d.title,d.revision,d.file FROM work.accepted a JOIN work.documents d ON a.id=d.id AND a.revision=d.revision",
      )
      .get(),
    documents: work.db
      .query<Document, []>(
        "SELECT id,kind,title,revision,file FROM work.documents AS d WHERE revision=(SELECT MAX(revision) FROM work.documents WHERE id=d.id) ORDER BY rowid",
      )
      .all(),
  };
}

export function createProject(options: Store & { input: CreateInput }): Snapshot {
  const input = createInput.parse(options.input);
  const root = realpathSync(input.root);
  if (!statSync(root).isDirectory()) throw new Error("Choose a project directory.");
  return withWorkspace({
    ...options,
    id: randomUUID(),
    creating: true,
    run: (work) =>
      work.db
        .transaction(() => {
          work.db
            .query("INSERT INTO projects(id,name,goal,root,allowStart) VALUES(?,?,?,?,?)")
            .run(
              work.projectId,
              projectText(input.name),
              projectText(input.goal),
              root,
              Number(input.allowStart),
            );
          const seat = work.db.query("INSERT INTO seats(projectId,role,engine) VALUES(?,?,?)");
          seat.run(work.projectId, "lead", input.lead);
          seat.run(work.projectId, "worker", input.worker);
          work.db
            .query(
              "INSERT INTO work.threads(id,title,recipient,state,generation) VALUES(?, 'Project chat', 'lead','chat',0)",
            )
            .run(work.projectId);
          work.db
            .query(
              "INSERT INTO work.events(id,threadId,author,kind,text,target,created) VALUES(?,?,'owner','goal',?,'lead',?)",
            )
            .run(randomUUID(), work.projectId, projectText(input.goal), new Date().toISOString());
          return snapshot(work);
        })
        .immediate(),
  });
}
