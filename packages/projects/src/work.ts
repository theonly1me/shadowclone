import { changeGrant } from "./grant";
import { projectText } from "./content";
import { updateAssignment } from "./assignment";
import { event, getThread, leadOnly, type WorkContext } from "./events";
import { isWorker } from "./fields";
import type { Action, Event } from "./browser";
import { publishDocument, readDocument } from "./library";
import { digest } from "./digest";
import { readProject, snapshot } from "./catalog";
import path from "node:path";
import { commitContext, ensureContext } from "./context/store";
import { boardWork } from "./context/boardWork";

type WorkAction = Exclude<
  Action,
  {
    operation:
      | "invite"
      | "pair"
      | "start"
      | "attach"
      | "detach"
      | "addWorker"
      | "removeWorker"
      | "archive"
      | "remove"
      | "rename";
  }
>;

function apply(options: { work: WorkContext; action: WorkAction }): unknown {
  const { work, action } = options;
  const { db, projectId, actor } = work;
  switch (action.operation) {
    case "scope":
      return changeGrant({ work, action });
    case "read": {
      const view = snapshot(work);
      if (isWorker(actor)) {
        const visible = new Set(view.threads.filter((t) => t.recipient === actor).map((t) => t.id));
        view.threads = view.threads.filter((t) => visible.has(t.id));
        view.events = view.events.filter((e) => visible.has(e.threadId));
        view.decisions = view.decisions.filter((d) => visible.has(d.threadId));
      }
      return view;
    }
    case "history": {
      getThread({ work, id: action.threadId });
      return db
        .query<Event, [string, number]>(
          "SELECT sequence,id,threadId,author,kind,text,source,created FROM work.events WHERE threadId=? AND sequence<? ORDER BY sequence DESC LIMIT 100",
        )
        .all(action.threadId, action.before ?? Number.MAX_SAFE_INTEGER)
        .reverse();
    }
    case "source": {
      const source = db
        .query<{ threadId: string }, [string]>("SELECT threadId FROM work.events WHERE id=?")
        .get(action.eventId);
      if (!source) throw new Error("Unknown project event.");
      getThread({ work, id: source.threadId });
      return source;
    }
    case "events": {
      getThread({ work, id: action.threadId });
      return db
        .query<Event, [string, number]>(
          "SELECT sequence,id,threadId,author,kind,text,source,created FROM work.events WHERE threadId=? AND sequence>? ORDER BY sequence LIMIT 100",
        )
        .all(action.threadId, action.after);
    }
    case "share": {
      getThread({ work, id: action.threadId });
      if (
        !db
          .query("SELECT 1 FROM work.events WHERE id=? AND threadId=?")
          .get(action.source, action.threadId)
      )
        throw new Error("Choose a message from this thread.");
      return {
        id: event({
          work,
          threadId: projectId,
          kind: "finding",
          text: action.text,
          source: action.source,
          target: "lead",
        }),
      };
    }
    case "reassign":
    case "thread":
    case "assign":
    case "claim":
    case "report":
    case "cancel":
      return updateAssignment({ work, action });
    case "takeStep":
    case "giveBackStep":
      return boardWork({ work, action });
    case "document":
      return readDocument({ work, id: action.documentId, revision: action.revision });
    case "message": {
      const thread = getThread({ work, id: action.threadId });
      if (actor === "owner" && isWorker(thread.recipient)) throw new Error(leadOnly);
      const source = action.replyTo
        ? db
            .query<{ author: string }, [string, string]>(
              "SELECT author FROM work.events WHERE id=? AND threadId=?",
            )
            .get(action.replyTo, thread.id)
        : null;
      if (action.replyTo && !source)
        throw new Error("Reply in the thread that contains the original message.");
      return {
        id: event({
          work,
          threadId: thread.id,
          kind: "message",
          text: action.text,
          source: action.replyTo,
          target:
            actor !== thread.recipient
              ? thread.recipient
              : source?.author === "lead" && isWorker(actor)
                ? "lead"
                : undefined,
        }),
      };
    }
    case "ask": {
      const thread = getThread({ work, id: action.threadId });
      const id = event({ work, threadId: thread.id, kind: "question", text: action.text });
      db.query("INSERT INTO work.decisions VALUES(?,?,?,?,NULL)").run(
        id,
        thread.id,
        projectText(action.text),
        JSON.stringify(action.options.map(projectText)),
      );
      if (thread.id !== projectId)
        event({
          work,
          threadId: projectId,
          kind: "question",
          text: action.text,
          source: id,
          target: "lead",
        });
      return { decisionId: id };
    }
    case "answer": {
      if (actor !== "owner") throw new Error("Only the owner can answer a decision.");
      const decision = db
        .query<{ threadId: string }, [string, string]>(
          "UPDATE work.decisions SET answer=? WHERE id=? AND answer IS NULL RETURNING threadId",
        )
        .get(projectText(action.text), action.decisionId);
      if (!decision) throw new Error("Decision is unknown or already answered.");
      const thread = getThread({ work, id: decision.threadId });
      const id = event({
        work,
        threadId: thread.id,
        kind: "answer",
        text: action.text,
        source: action.decisionId,
        target: thread.recipient,
      });
      if (thread.id !== projectId)
        event({
          work,
          threadId: projectId,
          kind: "answer",
          text: action.text,
          source: id,
          target: "lead",
        });
      return { id };
    }
    case "accept": {
      if (actor !== "owner") throw new Error("Only the owner can accept a plan.");
      const { document, modified } = readDocument({
        work,
        id: action.documentId,
        revision: action.revision,
      });
      if (document.kind !== "plans" || modified) throw new Error("Select a saved plan revision.");
      db.query("INSERT OR REPLACE INTO work.accepted VALUES(1,?,?)").run(
        document.id,
        document.revision,
      );
      const text =
        "Accepted plan: " +
        document.title +
        " (document " +
        document.id +
        ", revision " +
        document.revision +
        ")";
      event({
        work,
        threadId: projectId,
        kind: "accepted plan",
        text,
        source: document.id,
        target: "lead",
      });
      const threads = db
        .query<{ id: string; recipient: string }, []>(
          "SELECT id,recipient FROM work.threads t WHERE recipient!='lead' AND state IN ('working','queued') AND rowid=(SELECT MIN(rowid) FROM work.threads u WHERE u.recipient=t.recipient AND u.state IN ('working','queued'))",
        )
        .all();
      for (const thread of threads)
        event({
          work,
          threadId: thread.id,
          kind: "accepted plan",
          text,
          source: document.id,
          target: thread.recipient,
        });
      return { documentId: document.id, revision: document.revision };
    }
    case "publish": {
      const directory = path.join(work.folder, "context");
      ensureContext({ directory, project: readProject(work) });
      const document = publishDocument({ work, action });
      commitContext({ directory, message: `Published ${document.title}, revision ${document.revision}` });
      event({
        work,
        threadId: projectId,
        kind: "document",
        text: document.title,
        source: document.id,
        target: isWorker(actor) ? "lead" : undefined,
      });
      return document;
    }
  }
}
export function runWork(options: { work: WorkContext; action: WorkAction }): unknown {
  const { work, action } = options;
  if (!("requestId" in action)) return apply(options);
  if (readProject(work).archived) throw new Error("This project is archived.");
  const key = work.actor + ":" + work.generation;
  const checksum = digest(JSON.stringify(action));
  const record = work.db
    .query<{ digest: string; result: string }, [string, string]>(
      "SELECT digest,result FROM work.receipts WHERE actor=? AND request=?",
    )
    .get(key, action.requestId);
  if (record) {
    if (record.digest !== checksum)
      throw new Error("This request ID already identifies a different action.");
    const result: unknown = JSON.parse(record.result);
    return result;
  }
  const result = apply(options);
  work.db
    .query("INSERT INTO work.receipts VALUES(?,?,?,?)")
    .run(key, action.requestId, checksum, JSON.stringify(result));
  return result;
}
