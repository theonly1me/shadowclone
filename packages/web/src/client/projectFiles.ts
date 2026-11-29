import { z } from "zod";
import type { Action, Document, Snapshot } from "@shadowclone/projects/browser";
import { request } from "./api";
import { button, element, showError, slot } from "./projectWidgets";

export function filePanel(options: {
  view: Snapshot;
  endpoint: string;
  mutate: (action: Action) => Promise<void>;
}) {
  const { view, endpoint, mutate } = options;
  async function open(doc: Document) {
    const file = await request({
      path: endpoint,
      body: { operation: "document", documentId: doc.id, revision: doc.revision },
      schema: z.object({ content: z.string(), modified: z.boolean() }),
    });
    const node = slot("document");
    node.hidden = false;
    const contents = element("pre", file.content);
    node.replaceChildren(element("strong", doc.title + " · v" + doc.revision), contents);
    if (doc.revision > 1)
      node.append(
        button({
          label: "Previous revision",
          run: () => open({ ...doc, revision: doc.revision - 1 }),
        }),
      );
    if (view.project.archived) return;
    if (doc.kind === "plans" && !file.modified)
      node.append(
        button({
          label: "Accept this plan",
          run: () =>
            mutate({
              operation: "accept",
              documentId: doc.id,
              revision: doc.revision,
              requestId: crypto.randomUUID(),
            }),
        }),
      );
    const latest = view.documents.find((item) => item.id === doc.id);
    if (latest?.revision !== doc.revision || file.modified) return;
    node.append(
      button({
        label: "Edit revision",
        run: async () => {
          const form = element("form"),
            label = element("label", "New revision"),
            input = element("textarea"),
            save = element("button", "Save revision");
          input.value = file.content;
          input.required = true;
          label.append(input);
          form.append(label, save);
          node.replaceChildren(form);
          form.onsubmit = (e) => {
            e.preventDefault();
            save.disabled = true;
            mutate({
              operation: "publish",
              kind: doc.kind,
              title: doc.title,
              documentId: doc.id,
              revision: doc.revision,
              content: input.value,
              requestId: crypto.randomUUID(),
            })
              .then(() => {
                node.hidden = true;
              })
              .catch(showError)
              .finally(() => {
                save.disabled = false;
              });
          };
        },
      }),
    );
  }
  const nodes: Node[] = view.documents.map((doc) =>
    button({ label: doc.kind + " / " + doc.title + " · v" + doc.revision, run: () => open(doc) }),
  );
  const plan = view.acceptedPlan;
  if (plan)
    nodes.unshift(
      button({
        label: "Accepted plan · " + plan.title + " · v" + plan.revision,
        run: () => open(plan),
      }),
    );
  return nodes.length ? nodes : [element("p", "No documents yet.")];
}
