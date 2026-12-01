import { escapeHtml } from "../html";

export type Fence = {
  readonly kind: string;
  readonly info: string;
  readonly body: readonly string[];
};

export function inline(text: string): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\s][^*]*)\*/g, "<em>$1</em>")
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
      '<a href="$2" rel="noreferrer" target="_blank">$1</a>',
    );
}

export function splitBlocks(source: string): string[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let start = 0;
  if (lines[0] === "---") {
    const close = lines.indexOf("---", 1);
    if (close > 0) {
      blocks.push(lines.slice(0, close + 1).join("\n"));
      start = close + 1;
    }
  }
  let current: string[] = [];
  let inFence = false;
  const flush = () => {
    if (current.length) blocks.push(current.join("\n"));
    current = [];
  };
  for (const line of lines.slice(start)) {
    if (line.startsWith("```")) {
      if (!inFence) flush();
      inFence = !inFence;
      current.push(line);
      if (!inFence) flush();
      continue;
    }
    if (!inFence && line.trim() === "") {
      flush();
      continue;
    }
    if (!inFence && /^#{1,6}\s/.test(line)) {
      flush();
      blocks.push(line);
      continue;
    }
    current.push(line);
  }
  flush();
  return blocks;
}

export function fence(block: string): Fence | null {
  const lines = block.split("\n");
  const match = /^```(\w*)\s*(.*)$/.exec(lines[0] ?? "");
  const last = lines[lines.length - 1] ?? "";
  if (!match || lines.length < 2 || !last.startsWith("```")) return null;
  return { kind: match[1] ?? "", info: (match[2] ?? "").trim(), body: lines.slice(1, -1) };
}

function cells(line: string): string[] {
  return line
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function table(lines: readonly string[]): string {
  const [head = "", , ...rows] = lines;
  const header = cells(head)
    .map((cell) => `<th>${inline(cell)}</th>`)
    .join("");
  const body = rows
    .map(
      (row) =>
        `<tr>${cells(row)
          .map((cell) => `<td>${inline(cell)}</td>`)
          .join("")}</tr>`,
    )
    .join("");
  return `<div class="scroll"><table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function listItem(options: { readonly line: string; readonly ordered: boolean }): string {
  const text = options.line.replace(options.ordered ? /^\d+\.\s+/ : /^[-*]\s+/, "");
  const task = /^\[( |x)\]\s+(.*)$/i.exec(text);
  if (!task) return `<li>${inline(text)}</li>`;
  const done = (task[1] ?? "").toLowerCase() === "x";
  return `<li class="task${done ? " is-done" : ""}"><span class="check">${done ? "&#10003;" : ""}</span>${inline(task[2] ?? "")}</li>`;
}

export function renderPlainBlock(block: string): string {
  const lines = block.split("\n");
  const [first = "", second = ""] = lines;
  const heading = /^(#{1,6})\s+(.*)$/.exec(first);
  if (heading && lines.length === 1) {
    const level = Math.min((heading[1] ?? "#").length + 1, 6);
    return `<h${level}>${inline(heading[2] ?? "")}</h${level}>`;
  }
  if (lines.length > 1 && first.includes("|") && /^\|?\s*:?-{3,}/.test(second)) return table(lines);
  if (lines.every((line) => /^[-*]\s+/.test(line)))
    return `<ul>${lines.map((line) => listItem({ line, ordered: false })).join("")}</ul>`;
  if (lines.every((line) => /^\d+\.\s+/.test(line)))
    return `<ol>${lines.map((line) => listItem({ line, ordered: true })).join("")}</ol>`;
  if (lines.every((line) => line.startsWith(">")))
    return `<blockquote>${inline(lines.map((line) => line.replace(/^>\s?/, "")).join(" "))}</blockquote>`;
  const code = fence(block);
  if (code) return `<pre class="code"><code>${escapeHtml(code.body.join("\n"))}</code></pre>`;
  return `<p>${inline(lines.join(" "))}</p>`;
}
