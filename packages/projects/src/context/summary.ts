import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { HandoffSummary, PlanSummary } from "../contextViews";
import { noHandoffYet, plainText } from "./plainText";

const decisionFence = /```decision[ \t]+(\S+)[^\n]*\n([^\n]*)\n([\s\S]*?)```/g;

function frontMatter(text: string): Readonly<Record<string, string>> {
  const match = /^---\n([\s\S]*?)\n---/.exec(text);
  if (!match) return {};
  return Object.fromEntries(
    (match[1] ?? "")
      .split("\n")
      .map((line) => /^([\w-]+):\s*(.*)$/.exec(line))
      .flatMap((entry) => (entry ? [[entry[1] ?? "", (entry[2] ?? "").trim()]] : [])),
  );
}

function firstHeading(text: string): string | null {
  return /^#{1,3}\s+(.+)$/m.exec(text)?.[1]?.trim() ?? null;
}

export function summarizePlan(options: { readonly directory: string; readonly file: string }): PlanSummary {
  const text = readFileSync(path.join(options.directory, options.file), "utf8");
  const fields = frontMatter(text);
  const openDecisions = [...text.matchAll(decisionFence)]
    .filter((match) => !/^chosen:/m.test(match[3] ?? ""))
    .map((match) => ({ id: match[1] ?? "", question: (match[2] ?? "").trim() }));
  return {
    file: options.file,
    title: fields.title || firstHeading(text) || path.basename(options.file, ".md"),
    status: fields.status ?? "draft",
    stage: fields.stage ?? "plan",
    updated: fields.updated ?? statSync(path.join(options.directory, options.file)).mtime.toISOString(),
    openDecisions,
  };
}

export function summarizeHandoff(options: { readonly directory: string; readonly file: string }): HandoffSummary {
  const full = path.join(options.directory, options.file);
  const text = readFileSync(full, "utf8");
  const paragraph = text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block && !block.startsWith("#") && !block.startsWith("---"));
  return {
    file: options.file,
    title: firstHeading(text) ?? path.basename(options.file, ".md"),
    excerpt: plainText(paragraph ?? "").slice(0, 280),
    modified: statSync(full).mtime.toISOString(),
  };
}

export function projectState(text: string): string | null {
  const section = /^##\s+Where it is now\s*\n([\s\S]*?)(?=\n##\s|(?![\s\S]))/m.exec(text)?.[1] ?? "";
  const paragraph = section.split(/\n\s*\n/).map((block) => block.trim()).find(Boolean);
  const state = paragraph ? plainText(paragraph) : null;
  return state === noHandoffYet ? null : state;
}
