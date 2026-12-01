export function escapeHtml(text) {
  return String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function inline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\s][^*]*)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
}

export function readFrontMatter(source) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  if (lines[0] !== "---") return { fields: {}, body: lines.join("\n") };
  const close = lines.indexOf("---", 1);
  if (close < 0) return { fields: {}, body: lines.join("\n") };
  const fields = Object.fromEntries(
    lines.slice(1, close).map((line) => line.split(/:\s*(.*)/s)).filter(([key]) => key).map(([key, value]) => [key.trim(), (value ?? "").trim()]),
  );
  return { fields, body: lines.slice(close + 1).join("\n") };
}

export function splitBlocks(source) {
  const blocks = [];
  let current = [];
  let inFence = false;
  const flush = () => {
    if (current.length) blocks.push(current.join("\n"));
    current = [];
  };
  for (const line of source.split("\n")) {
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

export function fence(block) {
  const lines = block.split("\n");
  const match = /^```(\w*)\s*(.*)$/.exec(lines[0]);
  if (!match || lines.length < 2 || !lines[lines.length - 1].startsWith("```")) return null;
  return { kind: match[1], info: match[2].trim(), body: lines.slice(1, -1) };
}

export function parseDecision(code) {
  const [question = "", ...rest] = code.body;
  const options = rest
    .filter((line) => line.startsWith("- "))
    .map((line) => {
      const [label = "", ...detail] = line.slice(2).split(": ");
      return { label: label.replace(/\s*\(recommended\)$/i, ""), recommended: /\(recommended\)$/i.test(label), detail: detail.join(": ") };
    });
  const chosen = rest.find((line) => line.startsWith("chosen: "))?.slice(8).trim() ?? null;
  return { id: code.info, question, options, chosen };
}

function cells(line) {
  return line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

function table(lines) {
  const [head, , ...rows] = lines;
  const header = cells(head).map((cell) => `<th>${inline(cell)}</th>`).join("");
  const body = rows.map((row) => `<tr>${cells(row).map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("");
  return `<div class="scroll"><table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function listItem(line, ordered) {
  const text = line.replace(ordered ? /^\d+\.\s+/ : /^[-*]\s+/, "");
  const task = /^\[( |x)\]\s+(.*)$/i.exec(text);
  if (!task) return `<li>${inline(text)}</li>`;
  const done = task[1].toLowerCase() === "x";
  return `<li class="task${done ? " is-done" : ""}"><span class="check" aria-label="${done ? "done" : "not done"}">${done ? "&#10003;" : ""}</span>${inline(task[2])}</li>`;
}

export function renderPlainBlock(block) {
  const lines = block.split("\n");
  const heading = /^(#{1,6})\s+(.*)$/.exec(lines[0]);
  if (heading && lines.length === 1) {
    const level = Math.min(heading[1].length + 1, 6);
    return `<h${level}>${inline(heading[2])}</h${level}>`;
  }
  if (lines.length > 1 && /^\|?\s*:?-{3,}/.test(lines[1]) && lines[0].includes("|")) return table(lines);
  if (lines.every((line) => /^[-*]\s+/.test(line))) return `<ul>${lines.map((line) => listItem(line, false)).join("")}</ul>`;
  if (lines.every((line) => /^\d+\.\s+/.test(line))) return `<ol>${lines.map((line) => listItem(line, true)).join("")}</ol>`;
  if (lines.every((line) => line.startsWith(">"))) return `<blockquote>${inline(lines.map((line) => line.replace(/^>\s?/, "")).join(" "))}</blockquote>`;
  const code = fence(block);
  if (code) return `<div class="code"><pre><code>${escapeHtml(code.body.join("\n"))}</code></pre><button class="copy" data-copy>Copy</button></div>`;
  return `<p>${inline(lines.join(" "))}</p>`;
}
