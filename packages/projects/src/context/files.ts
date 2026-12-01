import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { projectText } from "../content";

const maximumFileBytes = 256_000;

function outside(options: { readonly root: string; readonly target: string }): boolean {
  const relative = path.relative(options.root, options.target);
  return !relative || relative.startsWith("..") || path.isAbsolute(relative) || relative.split(path.sep).includes(".git");
}

function nearestExisting(target: string): string {
  return existsSync(target) ? target : nearestExisting(path.dirname(target));
}

export function resolveContextFile(options: { readonly directory: string; readonly file: string }): string {
  const resolved = path.resolve(options.directory, options.file);
  const root = realpathSync(options.directory);
  const real = realpathSync(nearestExisting(resolved));
  const target = path.join(real, path.relative(nearestExisting(resolved), resolved));
  if (outside({ root: options.directory, target: resolved }) || (real !== root && outside({ root, target })))
    throw new Error("Choose a file inside the project context.");
  return resolved;
}

export function readContextFile(options: { readonly directory: string; readonly file: string }): string {
  const resolved = resolveContextFile(options);
  if (statSync(resolved).size > maximumFileBytes) throw new Error("The context file is too large to read here.");
  return readFileSync(resolved, "utf8");
}

export function writeContextFile(options: {
  readonly directory: string;
  readonly file: string;
  readonly text: string;
}): void {
  const resolved = resolveContextFile(options);
  if (Buffer.byteLength(options.text) > maximumFileBytes) throw new Error("The text is too large for one context file.");
  mkdirSync(path.dirname(resolved), { recursive: true, mode: 0o700 });
  writeFileSync(resolved, projectText(options.text), { mode: 0o600 });
}

export function listContextFiles(directory: string): readonly string[] {
  const files: string[] = [];
  const visit = (folder: string) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (entry.name === ".git" || entry.name === ".gitkeep") continue;
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile()) files.push(path.relative(directory, full));
    }
  };
  visit(directory);
  return files.sort();
}

function insideOrNull(options: { readonly directory: string; readonly file: string }): string | null {
  try {
    return resolveContextFile(options);
  } catch {
    return null;
  }
}

function isTextFile(resolved: string): boolean {
  const stat = lstatSync(resolved, { throwIfNoEntry: false });
  if (!stat?.isFile() || stat.size > maximumFileBytes) return false;
  return !readFileSync(resolved).includes(0);
}

export function redactChangedFiles(options: { readonly directory: string; readonly files: readonly string[] }): void {
  for (const file of options.files) {
    const resolved = insideOrNull({ directory: options.directory, file });
    if (!resolved || !isTextFile(resolved)) continue;
    const text = readFileSync(resolved, "utf8");
    const redacted = projectText(text);
    if (redacted !== text) writeFileSync(resolved, redacted, { mode: 0o600 });
  }
}
