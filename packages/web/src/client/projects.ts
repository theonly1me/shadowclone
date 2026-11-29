import { showProjectInvite } from "./projectInvite";
import { filePanel } from "./projectFiles";
import { z } from "zod";
import {
  projectSnapshot,
  projectIndex,
  projectEvent,
  type Event as ProjectEvent,
} from "@shadowclone/projects/browser";
import {
  createInput,
  documentKind,
  type Action,
  type Snapshot,
} from "@shadowclone/projects/browser";
import { request } from "./api";
import {
  bindForm,
  button,
  decisionsPanel,
  element,
  sessionCard,
  showError,
  slot,
} from "./projectWidgets";

const id = new URLSearchParams(location.search).get("id");
const endpoint = "/api/projects" + (id ? "/" + encodeURIComponent(id) : "");
let threadId = new URLSearchParams(location.search).get("thread") ?? id;
const older = new Map<string, ProjectEvent[]>();
const exhausted = new Set<string>();
let current: Snapshot | undefined;
const drafts = new Map<string, string>();
const signatures = new Map<string, string>();
const message = slot("message");
if (!(message instanceof HTMLTextAreaElement)) throw new Error("Missing conversation input.");
const composer = message;
const field = (options: { data: FormData; key: string }) =>
  String(options.data.get(options.key) ?? "");
async function mutate(action: Action) {
  await request({ path: endpoint, body: action, schema: z.unknown() });
  slot("error").hidden = true;
  await refresh();
}
function navigate(options: { id: string; thread?: string }) {
  return (
    "/projects?" +
    new URLSearchParams(
      options.thread ? { id: options.id, thread: options.thread } : { id: options.id },
    )
  );
}
function switchThread(next: string) {
  if (!id || !current) return;
  if (threadId) drafts.set(threadId, composer.value);
  threadId = next;
  composer.value = drafts.get(next) ?? "";
  history.replaceState(null, "", navigate({ id, thread: next }));
  renderConversation(current);
}
function renderConversation(view: Snapshot) {
  const thread = view.threads.find((t) => t.id === threadId) ?? view.threads[0];
  if (!thread) return;
  threadId = thread.id;
  slot("recipient").textContent = thread.recipient.toUpperCase();
  slot("topic").textContent = thread.title;
  slot("compose-label").textContent = "Message the " + thread.recipient;
  const blocked = view.decisions.some((d) => d.threadId === thread.id && d.answer === null);
  slot("task-state").textContent = blocked
    ? "Waiting for your decision"
    : thread.state === "queued"
      ? "Waiting for the next agent turn"
      : thread.state === "chat"
        ? ""
        : thread.state;
  const recent = view.events.filter((e) => e.threadId === thread.id);
  const previous = older.get(thread.id) ?? [];
  const messages = Array.from(
    new Map([...previous, ...recent].map((event) => [event.sequence, event])).values(),
  ).sort((a, b) => a.sequence - b.sequence);
  const olderSlot = slot("older");
  if (view.events.length >= 500 && !exhausted.has(thread.id)) {
    const before = messages[0]?.sequence;
    olderSlot.replaceChildren(
      button({
        label: "Load earlier messages",
        run: async () => {
          const page = await request({
            path: endpoint,
            body: { operation: "history", threadId: thread.id, before },
            schema: projectEvent.array(),
          });
          older.set(thread.id, [...page, ...previous]);
          if (page.length < 100) exhausted.add(thread.id);
          if (current && threadId === thread.id) renderConversation(current);
        },
      }),
    );
  } else olderSlot.replaceChildren();
  const log = slot("events");
  const signature = JSON.stringify([thread.id, messages]);
  if (signatures.get("events") !== signature) {
    const atBottom =
      log.scrollHeight - log.scrollTop - log.clientHeight < 20 ||
      signatures.get("topic") !== thread.id;
    signatures.set("events", signature);
    signatures.set("topic", thread.id);
    log.replaceChildren(
      ...messages.map((e) => {
        const row = element("article");
        row.className = e.author;
        row.append(element("small", e.author + " · " + e.kind), element("p", e.text));
        const source = view.events.find((other) => other.id === e.source);
        if (source && source.threadId !== thread.id)
          row.append(
            button({ label: "Open source thread", run: async () => switchThread(source.threadId) }),
          );
        if (!source && e.source && ["finding", "result", "question", "answer"].includes(e.kind)) {
          row.append(
            button({
              label: "Open source thread",
              run: async () => {
                const target = await request({
                  path: endpoint,
                  body: { operation: "source", eventId: e.source },
                  schema: z.object({ threadId: z.uuid() }),
                });
                switchThread(target.threadId);
              },
            }),
          );
        }
        return row;
      }),
    );
    if (!messages.length) log.append(element("p", "Send the first message in this thread."));
    if (atBottom) log.scrollTop = log.scrollHeight;
  }
  for (const node of slot("threads").querySelectorAll("button"))
    node.setAttribute("aria-current", String(node.dataset.id === thread.id));
}
function changed(options: { slot: string; data: unknown; render: () => Node[] }) {
  const value = JSON.stringify(options.data);
  if (signatures.get(options.slot) === value) return;
  signatures.set(options.slot, value);
  slot(options.slot).replaceChildren(...options.render());
}
let scheduled = 0;
async function refresh() {
  const version = ++scheduled;
  const [index, view] = await Promise.all([
    request({ path: "/api/projects", schema: projectIndex }),
    id ? request({ path: endpoint, schema: projectSnapshot }) : null,
  ]);
  if (version !== scheduled) return;
  slot("landing").hidden = Boolean(view);
  slot("workspace").hidden = !view;
  if (!view) {
    const root = slot("root");
    if (root instanceof HTMLInputElement && !root.value) root.value = index.root;
    if (!index.projects.length) slot("new-project").setAttribute("open", "");
    changed({
      slot: "project-list",
      data: index.projects,
      render: () =>
        index.projects.map((p) => {
          const link = element("a", p.name + (p.archived ? " (archived)" : ""));
          link.href = navigate({ id: p.id });
          link.className = "card row";
          return link;
        }),
    });
    return;
  }
  current = view;
  slot("name").textContent = view.project.name;
  slot("goal").textContent = view.project.goal;
  slot("directory").textContent = view.project.root;
  for (const control of ["compose", "new-thread", "publish"])
    slot(control).hidden = Boolean(view.project.archived);
  changed({
    slot: "seats",
    data: [view.seats, index.enabled, index.sessions, view.project.archived],
    render: () =>
      view.seats.map((seat) =>
        sessionCard({
          seat,
          index,
          view,
          mutate,
          invite: (role) => showProjectInvite(view.project.id, role),
        }),
      ),
  });
  changed({
    slot: "threads",
    data: view.threads,
    render: () =>
      view.threads.map((t) => {
        const node = button({ label: t.title, run: async () => switchThread(t.id) });
        node.classList.add("thread");
        node.dataset.id = t.id;
        return node;
      }),
  });
  changed({
    slot: "decisions",
    data: view.decisions,
    render: () => decisionsPanel({ view, mutate }),
  });
  changed({
    slot: "files",
    data: [view.documents, view.acceptedPlan, view.project.archived],
    render: () => filePanel({ view, endpoint, mutate }),
  });
  renderConversation(view);
}
bindForm({
  id: "create",
  submit: async (data) => {
    const input = createInput.parse({
      ...Object.fromEntries(data),
      allowStart: data.has("allowStart"),
    });
    const view = await request({ path: "/api/projects", body: input, schema: projectSnapshot });
    location.assign(navigate({ id: view.project.id }));
  },
});
bindForm({
  id: "compose",
  submit: async (data, form) => {
    if (!threadId) return;
    const target = threadId;
    const text = field({ data, key: "message" });
    await mutate({ operation: "message", threadId: target, text, requestId: crypto.randomUUID() });
    if (target === threadId && composer.value === text) form.reset();
    drafts.delete(target);
  },
});
bindForm({
  id: "new-thread",
  submit: async (data, form) => {
    const result = await request({
      path: endpoint,
      body: {
        operation: "thread",
        title: field({ data, key: "title" }),
        recipient: "worker",
        requestId: crypto.randomUUID(),
      },
      schema: z.object({ threadId: z.uuid() }),
    });
    await refresh();
    switchThread(result.threadId);
    form.reset();
  },
});
bindForm({
  id: "publish",
  submit: async (data, form) => {
    await mutate({
      operation: "publish",
      kind: documentKind.parse(data.get("kind")),
      title: field({ data, key: "title" }),
      content: field({ data, key: "content" }),
      requestId: crypto.randomUUID(),
    });
    form.reset();
  },
});
async function poll() {
  try {
    if (!document.hidden) await refresh();
  } catch (error) {
    showError(error);
  }
  window.setTimeout(poll, 2000);
}
poll().catch(showError);
