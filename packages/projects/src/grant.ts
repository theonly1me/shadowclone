import type { Action } from "./browser";
import type { WorkContext } from "./events";
import { projectText } from "./content";
import { readProject } from "./catalog";
import { randomUUID } from "node:crypto";

export function changeGrant(options: {
  work: WorkContext;
  action: Extract<Action, { operation: "scope" }>;
}) {
  const { work, action } = options;
  const project = readProject(work);
  if (work.actor !== "owner" || project.revision !== action.revision)
    throw new Error("Reload the current task before changing its scope.");
  const goal = projectText(action.goal);
  work.db
    .query("UPDATE projects SET goal=?,revision=revision+1 WHERE id=?")
    .run(goal, work.projectId);
  work.db.exec(
    "UPDATE work.threads SET state='needs reassignment' WHERE state IN ('working','queued')",
  );
  const id = randomUUID();
  work.db
    .query(
      "INSERT INTO work.events(id,threadId,author,kind,text,target,created) VALUES(?,?,'owner','scope',?,'lead',?)",
    )
    .run(id, work.projectId, goal, new Date().toISOString());
  return { revision: project.revision + 1, id };
}
export function referencedText(options: {
  work: WorkContext;
  action: Extract<Action, { operation: "assign" | "report" }>;
}) {
  const { work, action } = options;
  const lines = [action.text];
  for (const ref of action.documents ?? []) {
    const document = work.db
      .query<{ title: string }, [string, number]>(
        "SELECT title FROM work.documents WHERE id=? AND revision=?",
      )
      .get(ref.id, ref.revision);
    if (!document) throw new Error("Select an existing project document revision.");
    lines.push(document.title + " (document " + ref.id + ", revision " + ref.revision + ")");
  }
  return lines.join("\n");
}
