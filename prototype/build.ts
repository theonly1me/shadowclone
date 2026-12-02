import { cp, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { browserFixture } from "../packages/web/src/fixtures";

const prototypeDirectory = import.meta.dir;
const rootDirectory = path.resolve(prototypeDirectory, "..");
const outputDirectory = path.join(prototypeDirectory, "dist");
const skillsDirectory = path.join(outputDirectory, "skills");
const staticEntries = ["index.html", "middleware.js", "mark.svg", "favicon.svg", "css", "js"] as const;
const handWrittenSkillFiles = ["editor.css", "instructions.js", "mock.js", "skin.css", "sky-mount.js"] as const;
const capturedPaths = [
  "/api/build?scope=global",
  "/api/build?scope=private",
  "/api/build?scope=shared",
  "/api/learning-models",
] as const;
const equippedSkills = [
  "design-deep-modules",
  "diagnose-before-editing",
  "tests-that-catch-bugs",
  "verify-and-review",
  "write-plain-english",
  "guided-pr-review",
  "scope-confirmed-changes",
  "planning-first",
  "questions-early",
] as const;
const prototypeHead = [
  '<script src="./mock.js"></script>',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@400;500;600;700&display=swap" />',
  '<link rel="stylesheet" href="../css/space.css" />',
  '<link rel="stylesheet" href="../css/cosmos.css" />',
  '<link rel="stylesheet" href="./skin.css" />',
  '<link rel="stylesheet" href="../css/controls.css" />',
  '<link rel="stylesheet" href="../css/doc.css" />',
  '<link rel="stylesheet" href="./editor.css" />',
  '<link rel="stylesheet" href="../design/css/cutout.css" />',
  '<script type="module" src="./instructions.js"></script>',
  '<script type="module" src="./sky-mount.js"></script>',
].join("\n    ");
const pageReplacements = [
  { name: "security policy", pattern: /\s*<meta\s+http-equiv="Content-Security-Policy"[^>]*\/>/s, replacement: "" },
  { name: "title", pattern: /<title>[^<]*<\/title>/, replacement: "<title>Skills · shadowclone</title>" },
  { name: "head", pattern: /<\/head>/, replacement: `    ${prototypeHead}\n  </head>` },
  {
    name: "brand link",
    pattern: /<a class="brand" href="\/projects">/,
    replacement: '<a class="brand" href="/#/">',
  },
  {
    name: "section links",
    pattern: /<nav aria-label="Sections">.*?<\/nav>/s,
    replacement:
      '<nav class="prototype-nav" aria-label="Sections"><a href="/#/">Projects</a><a href="/skills/" aria-current="page">Skills</a><a href="/#/settings/agents">Settings</a></nav>',
  },
  { name: "page title", pattern: /<h1 id="page-title">[^<]*<\/h1>/, replacement: '<h1 id="page-title">Skills</h1>' },
  {
    name: "subtitle",
    pattern: /<p class="subtitle">[^<]*<\/p>/,
    replacement:
      '<p class="subtitle">How every agent works for you. Your agents equip these during setup. Select a star to see what it does, or to equip it.</p>',
  },
] as const;

async function clearOutput(): Promise<void> {
  const entries = await readdir(outputDirectory).catch(() => []);

  for (const entry of entries) {
    if (entry !== ".vercel") {
      await rm(path.join(outputDirectory, entry), { recursive: true, force: true });
    }
  }
}

async function copyStaticFiles(): Promise<void> {
  for (const entry of staticEntries) {
    await cp(path.join(prototypeDirectory, entry), path.join(outputDirectory, entry), { recursive: true });
  }

  for (const file of handWrittenSkillFiles) {
    await cp(path.join(prototypeDirectory, "skills", file), path.join(skillsDirectory, file));
  }
}

async function copyDesignLibrary(): Promise<void> {
  const designDirectory = path.join(rootDirectory, "packages/design");
  const target = path.join(outputDirectory, "design");
  await cp(path.join(designDirectory, "css"), path.join(target, "css"), { recursive: true });
  await cp(path.join(designDirectory, "fonts"), path.join(target, "fonts"), { recursive: true });
  const result = await Bun.build({
    entrypoints: [path.join(designDirectory, "src/index.ts")],
    outdir: target,
    naming: "index.js",
    minify: true,
  });

  if (!result.success) {
    throw new Error(`The design library did not build: ${result.logs.map(String).join("\n")}`);
  }
}

async function bundleSkillsPage(): Promise<void> {
  const result = await Bun.build({
    entrypoints: [path.join(rootDirectory, "packages/web/src/client/index.html")],
    outdir: skillsDirectory,
    minify: true,
  });

  if (!result.success) {
    throw new Error(`The skills page did not build: ${result.logs.map(String).join("\n")}`);
  }
}

async function adaptSkillsPage(): Promise<void> {
  const pagePath = path.join(skillsDirectory, "index.html");
  let page = await Bun.file(pagePath).text();

  for (const entry of pageReplacements) {
    if (!entry.pattern.test(page)) {
      throw new Error(`The skills page no longer has its ${entry.name}. Update prototype/build.ts.`);
    }

    page = page.replace(entry.pattern, entry.replacement);
  }

  await Bun.write(pagePath, page);
}

async function captureSkillData(): Promise<void> {
  const fixture = await browserFixture();
  const handler = fixture.createHandler();
  const captured: Record<string, unknown> = {};

  for (const capturedPath of capturedPaths) {
    const response = await handler(fixture.request({ path: capturedPath }));

    if (!response.ok) {
      throw new Error(`${capturedPath} answered ${response.status}.`);
    }

    captured[capturedPath] = await response.json();
  }

  const build = captured["/api/build?scope=global"];

  if (typeof build !== "object" || build === null || !("input" in build) || typeof build.input !== "object" || build.input === null) {
    throw new Error("The global build has no input.");
  }

  const skillIds = "items" in build && Array.isArray(build.items) ? build.items.map((item: { id?: unknown }) => item.id) : [];
  const missing = equippedSkills.filter((skill) => !skillIds.includes(skill));

  if (missing.length > 0) {
    throw new Error(`The fixture has no skill named ${missing.join(", ")}.`);
  }

  Object.assign(build.input, { choices: Object.fromEntries(equippedSkills.map((skill) => [skill, true])) });
  await Bun.write(path.join(skillsDirectory, "api.json"), JSON.stringify(captured));
}

await clearOutput();
await bundleSkillsPage();
await copyStaticFiles();
await copyDesignLibrary();
await adaptSkillsPage();
await captureSkillData();
console.log(`prototype: built ${path.relative(rootDirectory, outputDirectory)}`);
