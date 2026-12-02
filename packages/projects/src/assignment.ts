import { randomUUID } from "node:crypto";
import type { Role, Action } from "./browser";
import { event, getThread, leadOnly, type WorkContext } from "./events";
import { isWorker } from "./fields";
import { projectText } from "./content";
import { readProject } from "./catalog";
import { referencedText } from "./grant";
export function updateAssignment(options: {
  work: WorkContext;
  action: Extract<
    Action,
    { operation: "thread" | "assign" | "claim" | "report" | "cancel" | "reassign" }
  >;
}) {
  const { work, action } = options;
  const { db, actor, projectId, generation } = work;
  switch (action.operation) {
    case "reassign": {
      if (actor !== "owner") throw new Error("Only the owner can reassign work.");
      const thread = getThread({ work, id: action.threadId });
      const seat = db
        .query<{ generation: number }, [string, Role]>(
          "SELECT generation FROM seats WHERE projectId=? AND role=? AND state='connected'",
        )
        .get(projectId, thread.recipient);
      if (!seat || !["queued", "working", "needs reassignment"].includes(thread.state))
        throw new Error("Reconnect the participant and choose an unfinished assignment.");
      db.query("UPDATE work.events SET target=NULL WHERE threadId=? AND kind='assign'").run(
        thread.id,
      );
      db.query(
        "UPDATE work.threads SET state='queued',attempt=attempt+1, generation=? WHERE id=?",
      ).run(seat.generation, thread.id);
      return {
        id: event({
          work,
          threadId: thread.id,
          kind: "assign",
          text:
            "The owner reassigned this task. Use attempt " +
            (thread.attempt + 1) +
            " and read the current goal and original objective.",
          target: thread.recipient,
        }),
      };
    }
    case "thread":
    case "assign": {
      if (isWorker(actor)) throw new Error("Only the owner or lead can open a thread.");
      if (action.operation === "assign" && (action.revision ?? 1) !== readProject(work).revision)
        throw new Error("Read the current project goal before assigning work.");
      const recipient = action.recipient ?? (actor === "owner" ? "lead" : "worker");
      if (actor === "owner" && isWorker(recipient)) throw new Error(leadOnly);
      const seat = db
        .query<{ generation: number; state: string }, [string, Role]>(
          "SELECT generation,state FROM seats WHERE projectId=? AND role=?",
        )
        .get(projectId, recipient);
      if (!seat || seat.state === "empty" || seat.state === "disconnected") {
        const ready = db
          .query<{ role: string }, [string]>(
            "SELECT role FROM seats WHERE projectId=? AND role!='lead' AND state!='empty' AND state!='disconnected' ORDER BY length(role), role",
          )
          .all(projectId)
          .map((entry) => entry.role);
        throw new Error(
          ready.length
            ? `Attach or start ${recipient} first, or choose a recipient: ${ready.join(", ")}.`
            : "Attach or start the recipient first.",
        );
      }
      const id = randomUUID();
      db.query(
        "INSERT INTO work.threads(id,title,recipient,state,generation) VALUES(?,?,?,?,?)",
      ).run(
        id,
        projectText(action.title),
        recipient,
        action.operation === "assign" ? "queued" : "chat",
        seat.generation,
      );
      event({
        work,
        threadId: id,
        kind: action.operation,
        text: action.operation === "assign" ? referencedText({ work, action }) : action.title,
        target: recipient,
      });
      return { threadId: id };
    }
    case "claim":
    case "report": {
      const thread = getThread({ work, id: action.threadId });
      if (actor !== thread.recipient || generation !== thread.generation)
        throw new Error("Only the assigned session can update this assignment.");
      if (
        action.operation === "report" &&
        (thread.state === "needs reassignment" || action.attempt !== thread.attempt)
      )
        return {
          stale: true,
          id: event({
            work,
            threadId: thread.id,
            kind: "stale result",
            text: referencedText({ work, action }),
          }),
        };
      if (action.attempt !== thread.attempt)
        throw new Error("Read the current assignment attempt before claiming work.");
      const claim = action.operation === "claim";
      if (thread.state !== (claim ? "queued" : "working"))
        throw new Error("The assignment is not in the required state.");
      if (
        !claim &&
        db.query("SELECT 1 FROM work.decisions WHERE threadId=? AND answer IS NULL").get(thread.id)
      )
        throw new Error("An owner decision is still open.");
      db.query("UPDATE work.threads SET state=? WHERE id=?").run(
        claim ? "working" : action.failed ? "failed" : "completed",
        thread.id,
      );
      const id = event({
        work,
        threadId: thread.id,
        kind: action.operation,
        text: claim ? "Accepted assignment" : referencedText({ work, action }),
      });
      if (!claim)
        event({
          work,
          threadId: projectId,
          kind: "result",
          text: referencedText({ work, action }),
          source: id,
          target: "lead",
        });
      return { id };
    }
    case "cancel": {
      if (actor !== "owner") throw new Error("Only the owner can cancel an assignment.");
      if (
        !db
          .query(
            "UPDATE work.threads SET state='cancelled' WHERE id=? AND state IN ('queued','working','needs reassignment')",
          )
          .run(action.threadId).changes
      )
        throw new Error("No active assignment.");
      return {
        id: event({
          work,
          threadId: action.threadId,
          kind: "cancelled",
          text: "Owner cancelled the assignment.",
          target: getThread({ work, id: action.threadId }).recipient,
        }),
      };
    }
  }
}
