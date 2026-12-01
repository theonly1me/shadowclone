export function escapeHtml(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function inline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

function frontMatterEnd(lines) {
  if (lines[0] !== "---") return 0;
  const close = lines.indexOf("---", 1);
  return close > 0 ? close + 1 : 0;
}

export function splitBlocks(source) {
  const lines = source.split("\n");
  const headerEnd = frontMatterEnd(lines);
  const blocks = headerEnd ? [lines.slice(0, headerEnd).join("\n")] : [];
  let current = [];
  let inFence = false;
  const flush = () => {
    if (current.length) blocks.push(current.join("\n"));
    current = [];
  };
  for (const line of lines.slice(headerEnd)) {
    if (line.startsWith("```")) inFence = !inFence;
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
  const match = /^```(\w+)?\s*(.*)$/.exec(lines[0]);
  if (!match || !lines[lines.length - 1].startsWith("```") || lines.length < 2) return null;
  return { kind: match[1] ?? "", info: match[2], body: lines.slice(1, -1) };
}

function list(lines, ordered) {
  const tag = ordered ? "ol" : "ul";
  const items = lines.map((line) => `<li>${inline(line.replace(ordered ? /^\d+\.\s+/ : /^-\s+/, ""))}</li>`);
  return `<${tag}>${items.join("")}</${tag}>`;
}

export function renderPlainBlock(block) {
  const lines = block.split("\n");
  const heading = /^(#{1,3})\s+(.*)$/.exec(lines[0]);
  if (heading && lines.length === 1) {
    const level = heading[1].length + 1;
    return `<h${level}>${inline(heading[2])}</h${level}>`;
  }
  if (lines.every((line) => /^-\s+/.test(line))) return list(lines, false);
  if (lines.every((line) => /^\d+\.\s+/.test(line))) return list(lines, true);
  if (lines.every((line) => line.startsWith(">"))) return `<blockquote>${inline(lines.map((line) => line.replace(/^>\s?/, "")).join(" "))}</blockquote>`;
  const code = fence(block);
  if (code) return `<pre class="code"><code>${escapeHtml(code.body.join("\n"))}</code></pre>`;
  return `<p>${inline(lines.join(" "))}</p>`;
}
