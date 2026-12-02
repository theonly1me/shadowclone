import type { z } from "zod";
import type { Action, Seat, Snapshot } from "@shadowclone/projects/browser";
import type { projectIndex } from "@shadowclone/projects/browser";
import { memberLabel } from "./memberLabel";

export function element<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, text?: string) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
export function slot(id: string) {
  const node = document.getElementById(id);
  if (!node) throw new Error("Missing project control " + id);
  return node;
}
export function showError(error: unknown) {
  const node = slot("error");
  node.hidden = false;
  node.textContent = error instanceof Error ? error.message : "Project action failed.";
}
export function button(options: { label: string; run: () => Promise<void> }) {
  const node = element("button", options.label);
  node.type = "button";
  node.className = "quiet-button";
  node.onclick = () => {
    node.disabled = true;
    options
      .run()
      .catch(showError)
      .finally(() => {
        node.disabled = false;
      });
  };
  return node;
}
type Index = z.infer<typeof projectIndex>;
type Mutate = (action: Action) => Promise<void>;
export function sessionCard(options: {
  seat: Seat;
  index: Index;
  view: Snapshot;
  mutate: Mutate;
  invite: (role: Seat["role"]) => Promise<void>;
}) {
  const { seat, index, view, mutate } = options;
  const row = element("div");
  row.className = "seat";
  row.append(
    element(
      "strong",
      memberLabel(seat.role) +
        " · " +
        { claude: "Claude Code", codex: "Codex", mcp: "IDE agent" }[seat.engine],
    ),
  );
  const info = element(
    "p",
    seat.liveId
      ? seat.state + " · " + seat.liveId
      : seat.state === "empty"
        ? "No session attached"
        : seat.state,
  );
  info.className = "meta";
  row.append(info);
  const session = index.sessions.find((candidate) => candidate.id === seat.liveId);
  if (session) {
    const facts = element(
      "p",
      session.state +
        " · " +
        (session.branch ?? session.repository) +
        " · " +
        (session.host ?? "native session"),
    );
    facts.className = "meta";
    row.append(facts);
  }
  if (view.project.archived) return row;
  if (seat.engine === "mcp") {
    if (seat.state !== "connected") {
      row.append(
        element("small", "Open your agent in its IDE with the local shadowclone MCP server."),
      );
      row.append(
        button({
          label: seat.state === "invited" ? "Replace join code" : "Get join code",
          run: () => options.invite(seat.role),
        }),
      );
    }
    if (seat.state !== "empty")
      row.append(
        button({ label: "Detach", run: () => mutate({ operation: "detach", role: seat.role }) }),
      );
    return row;
  }
  if (!index.enabled) {
    row.append(
      element(
        "small",
        "Run shadowclone live enable, then restart the agents. Live hooks share session status and the last summary with your connected hub.",
      ),
    );
    return row;
  }
  if (seat.state === "empty") {
    const select = element("select");
    select.setAttribute("aria-label", "Existing " + seat.role + " session");
    for (const session of index.sessions.filter(
      (s) => s.engine === seat.engine && !view.seats.some((other) => other.liveId === s.id),
    )) {
      const item = element(
        "option",
        session.folder + " · " + (session.branch ?? session.repository) + " · " + session.id,
      );
      item.value = session.id;
      select.append(item);
    }
    if (select.options.length)
      row.append(
        select,
        button({
          label: "Attach session",
          run: () => {
            const paired = seat.role === "lead" || seat.role === "worker";
            const pair = paired ? index.pairs.find((p) => p.sessions.includes(select.value)) : undefined;
            if (!pair)
              return mutate({ operation: "attach", role: seat.role, liveId: select.value });
            const other = pair.sessions.find((session) => session !== select.value);
            if (!other) throw new Error("Both sessions must be available.");
            if (
              !window.confirm(
                "Attach both sessions in " +
                  pair.id +
                  "? " +
                  select.value +
                  " will be the " +
                  seat.role +
                  " and " +
                  other +
                  " will take the other role.",
              )
            )
              return Promise.resolve();
            return mutate({
              operation: "pair",
              lead: seat.role === "lead" ? select.value : other,
              worker: seat.role === "worker" ? select.value : other,
            });
          },
        }),
      );
    else row.append(element("p", "No open " + seat.engine + " session found."));
    if (view.project.allowStart)
      row.append(
        button({
          label: "Start here",
          run: () =>
            mutate({ operation: "start", role: seat.role, requestId: crypto.randomUUID() }),
        }),
      );
  } else {
    if (["attached", "invited", "starting"].includes(seat.state))
      row.append(element("p", "Continue in this agent from the project directory to connect."));
    if (seat.terminal) row.append(element("code", "tmux attach -t " + seat.terminal));
    row.append(
      button({ label: "Detach", run: () => mutate({ operation: "detach", role: seat.role }) }),
    );
  }
  return row;
}
export function decisionsPanel(options: { view: Snapshot; mutate: Mutate }) {
  const open = options.view.decisions.filter((d) => d.answer === null);
  return open.length
    ? open.map((d) => {
        const form = element("form"),
          label = element("label", "Or write your answer"),
          input = element("input");
        form.className = "decision-form";
        input.required = true;
        input.placeholder = "Your answer";
        label.append(input);
        form.append(element("p", d.question));
        const choices: unknown = JSON.parse(d.choices);
        if (Array.isArray(choices))
          for (const choice of choices)
            if (typeof choice === "string")
              form.append(
                button({
                  label: choice,
                  run: () =>
                    options.mutate({
                      operation: "answer",
                      decisionId: d.id,
                      text: choice,
                      requestId: crypto.randomUUID(),
                    }),
                }),
              );
        form.append(label, element("button", "Answer"));
        form.onsubmit = (e) => {
          e.preventDefault();
          options
            .mutate({
              operation: "answer",
              decisionId: d.id,
              text: input.value,
              requestId: crypto.randomUUID(),
            })
            .catch(showError);
        };
        return form;
      })
    : [element("p", "No open questions.")];
}
export function bindForm(options: {
  id: string;
  submit: (data: FormData, form: HTMLFormElement) => Promise<void>;
}) {
  const form = slot(options.id);
  if (!(form instanceof HTMLFormElement)) throw new Error("Expected a project form.");
  form.onsubmit = (event) => {
    event.preventDefault();
    const submit = event.submitter;
    if (submit instanceof HTMLButtonElement) submit.disabled = true;
    options
      .submit(new FormData(form), form)
      .catch(showError)
      .finally(() => {
        if (submit instanceof HTMLButtonElement) submit.disabled = false;
      });
  };
}
