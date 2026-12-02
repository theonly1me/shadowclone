import { createInterface } from "node:readline/promises";
import {
  indexProjects,
  localProjects,
  ownerProject,
  createLocalProject,
} from "@shadowclone/projects";
import { projectEngine, projectRole, documentKind } from "@shadowclone/projects/browser";
import { projectSnapshot } from "@shadowclone/projects/browser";

export async function projectTerminal(initial?: string) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (prompt: string) => terminal.question(prompt + " ");
  const context = localProjects();
  let id = initial;
  try {
    if (!id) {
      const { projects } = await indexProjects({ ...context, root: process.cwd() });
      for (const [index, project] of projects.entries())
        console.log(index + 1, project.name, project.archived ? "(archived)" : "");
      const choice = await ask("Project number or new:");
      if (choice === "new") {
        const name = await ask("Project name:"),
          goal = await ask("Task for the lead:");
        const root = (await ask("Working directory (Enter for current):")) || process.cwd();
        const lead = projectEngine.parse(
          (await ask("Lead engine (claude, codex or mcp):")) || "claude",
        );
        const worker = projectEngine.parse(
          (await ask("Worker engine (claude, codex or mcp):")) ||
            (lead === "claude" ? "codex" : "claude"),
        );
        const allowStart = await ask("Allow local agent launches in this directory? (yes/no)");
        id = createLocalProject({
          ...context,
          input: { name, goal, root, lead, worker, allowStart: allowStart === "yes" },
        }).project.id;
      } else {
        id = projects[Number(choice) - 1]?.id;
      }
    }
    if (!id) throw new Error("Select a listed project.");
    let selected = id;
    const run = (input: unknown) => ownerProject({ ...context, id: projectId, input });
    const projectId = id;
    for (;;) {
      const view = projectSnapshot.parse(await run({ operation: "read" }));
      const active = view.threads.find((t) => t.id === selected);
      console.log("\n" + view.project.name + " · " + view.project.root + "\n" + view.project.goal);
      for (const s of view.seats) {
        console.log(
          s.role,
          s.engine,
          s.state,
          s.liveId ?? "",
          s.terminal ? "tmux attach -t " + s.terminal : "",
        );
      }
      console.log("\n" + (active?.title ?? "Project chat"));
      for (const e of view.events.filter((event) => event.threadId === selected).slice(-15))
        console.log(e.author + " · " + e.kind + " > " + e.text);
      const open = view.decisions.filter((d) => d.answer === null);
      for (const [i, d] of open.entries()) console.log("Question", i + 1, d.question);
      console.log(
        "message | threads | new | assign | attach | invite | start | detach | answer | pair | files | accept | publish | reassign | refresh | quit",
      );
      const command = await ask("Project>");
      const requestId = crypto.randomUUID();
      try {
        if (command === "quit" || command === "q") return;
        if (command === "message")
          await run({
            operation: "message",
            requestId,
            threadId: selected,
            text: await ask("Message to " + active?.recipient + ":"),
          });
        if (command === "threads") {
          for (const [i, t] of view.threads.entries())
            console.log(i + 1, t.title, t.recipient, t.state);
          selected = view.threads[Number(await ask("Thread number:")) - 1]?.id ?? selected;
        }
        if (command === "new" || command === "assign") {
          const title = await ask("Thread title:");
          await run(
            command === "new"
              ? { operation: "thread", recipient: "lead", requestId, title }
              : { operation: "assign", requestId, title, text: await ask("Objective for the lead:") },
          );
        }
        if (command === "invite") {
          const role = projectRole.parse(await ask("IDE seat (lead, worker, or worker-<number>):"));
          console.log(
            "Give this one-time invitation only to the selected agent:",
            JSON.stringify(await run({ operation: "invite", role })),
          );
        }
        if (command === "attach") {
          const { sessions } = await indexProjects({ ...context, root: view.project.root });
          for (const s of sessions) console.log(s.id, s.engine, s.folder, s.state);
          await run({
            operation: "attach",
            role: projectRole.parse(await ask("Role (lead or worker):")),
            liveId: await ask("Session ID:"),
          });
        }
        if (command === "start" || command === "detach")
          await run({
            operation: command,
            role: projectRole.parse(await ask("Role (lead or worker):")),
          });
        if (command === "answer") {
          const question = open[Number(await ask("Question number:")) - 1];
          if (question)
            await run({
              operation: "answer",
              decisionId: question.id,
              requestId,
              text: await ask(question.question),
            });
        }
        if (command === "pair")
          await run({
            operation: "pair",
            lead: await ask("Lead live ID:"),
            worker: await ask("Worker live ID:"),
          });
        if (command === "files" || command === "accept") {
          for (const [i, d] of view.documents.entries())
            console.log(i + 1, d.kind, d.title, "v" + d.revision, d.file);
          const doc = view.documents[Number(await ask("Document number (Enter to return):")) - 1];
          if (doc && command === "accept")
            await run({
              operation: "accept",
              documentId: doc.id,
              revision: doc.revision,
              requestId,
            });
          else if (doc) {
            const result = await run({ operation: "document", documentId: doc.id });
            if (typeof result === "object" && result !== null && "content" in result)
              console.log(result.content);
          }
        }
        if (command === "publish")
          await run({
            operation: "publish",
            requestId,
            kind: documentKind.parse(await ask("Folder (designs, plans, decisions, evidence):")),
            title: await ask("Title:"),
            content: await ask("Content:"),
          });
        if (command === "reassign")
          await run({ operation: "reassign", threadId: selected, requestId });
      } catch (error) {
        console.error(
          error instanceof Error ? error.message : "Could not complete project action.",
        );
      }
    }
  } finally {
    terminal.close();
  }
}
