import path from "node:path";
import { clonesPaths, localNode, type CloneView } from "@shadowclone/clones";
import type { BuildContext } from "@shadowclone/environment";
import { cloneAnswer, type CloneItem } from "./cloneProtocol";
import { browserJson } from "./security";

const finishedWindowDays = 7;

function itemsOf(clone: CloneView): CloneItem[] {
  const question = clone.needsYou
    ? clone.questions.find((entry) => entry.status === "open")
    : undefined;
  if (question)
    return [
      {
        kind: "question",
        id: clone.id,
        repository: clone.repository,
        task: clone.task,
        question: {
          id: question.id,
          text: question.text,
          options: [...question.options],
          recommended: question.recommended ?? null,
        },
      },
    ];
  const recent = Date.now() - Date.parse(clone.updatedAt) < finishedWindowDays * 86_400_000;
  if (clone.state === "done" && clone.pull !== null && recent)
    return [
      {
        kind: "pull",
        id: clone.id,
        repository: clone.repository,
        task: clone.task,
        pull: clone.pull,
        url: `https://github.com/${clone.repository}/pull/${clone.pull}`,
      },
    ];
  return [];
}

export async function cloneApi(options: {
  readonly context: BuildContext;
  readonly request: Request;
  readonly pathname: string;
}) {
  if (options.pathname !== "/api/clones" && options.pathname !== "/api/clones/answer") return null;
  const node = localNode({
    paths: clonesPaths(path.dirname(options.context.paths.shadowcloneDirectory)),
  });
  if (options.request.method === "GET" && options.pathname === "/api/clones") {
    const { clones } = await node.list({});
    return browserJson({ body: { items: clones.flatMap(itemsOf) } });
  }
  if (
    options.request.method !== "POST" ||
    options.request.headers.get("content-type") !== "application/json"
  )
    return browserJson({ status: 415, body: { error: "Expected a JSON clone answer." } });
  const answer = cloneAnswer.parse(await options.request.json());
  return browserJson({ body: await node.answer(answer) });
}
