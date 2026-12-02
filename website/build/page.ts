import path from "node:path";

const mainSectionsInPageOrder = [
  "hero",
  "start",
  "projects",
  "skills",
  "clones",
  "reviews",
  "results",
  "compare",
  "privacy",
] as const;

const markupThatBreaksTheSecurityPolicy = [
  { pattern: /\sstyle=/i, reason: "an inline style attribute" },
  { pattern: /<style[\s>]/i, reason: "an inline style element" },
  { pattern: /<script(?![^>]*\ssrc=)[^>]*>/i, reason: "an inline script" },
  { pattern: /\son[a-z]+=/i, reason: "an inline event handler" },
  { pattern: /<link(?![^>]*rel="canonical")[^>]*href="https?:/i, reason: "a remote stylesheet, font, or icon" },
  { pattern: /<(?:script|img|source)[^>]*src="https?:/i, reason: "a remote script or image" },
] as const;

const dashCharacters = [String.fromCodePoint(0x2014), String.fromCodePoint(0x2013)] as const;

async function readPart(options: { readonly sourceDirectory: string; readonly name: string }): Promise<string> {
  const file = Bun.file(path.join(options.sourceDirectory, `${options.name}.html`));
  if (!(await file.exists())) throw new Error(`website: missing ${options.name}.html`);
  return file.text();
}

function fillPlaceholder(options: { readonly page: string; readonly name: string; readonly content: string }): string {
  const placeholder = `{{${options.name}}}`;
  if (!options.page.includes(placeholder)) throw new Error(`website: layout.html has no ${placeholder}`);
  return options.page.replace(placeholder, () => options.content);
}

function assertSafeMarkup(page: string): void {
  for (const rule of markupThatBreaksTheSecurityPolicy) {
    if (rule.pattern.test(page)) throw new Error(`website: the page has ${rule.reason}`);
  }
  for (const dash of dashCharacters) {
    if (page.includes(dash)) throw new Error("website: the page has an em dash or an en dash");
  }
}

export async function assemblePage(options: {
  readonly sourceDirectory: string;
  readonly outputDirectory: string;
}): Promise<void> {
  const sectionsDirectory = path.join(options.sourceDirectory, "sections");
  const sections = await Promise.all(
    mainSectionsInPageOrder.map((name) => readPart({ sourceDirectory: sectionsDirectory, name })),
  );
  const layout = await readPart({ sourceDirectory: options.sourceDirectory, name: "layout" });
  const footer = await readPart({ sourceDirectory: options.sourceDirectory, name: "footer" });
  const withMain = fillPlaceholder({ page: layout, name: "main", content: sections.join("\n") });
  const page = fillPlaceholder({ page: withMain, name: "footer", content: footer });

  assertSafeMarkup(page);
  await Bun.write(path.join(options.outputDirectory, "index.html"), page);
}
