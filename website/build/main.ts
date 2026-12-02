import { rm } from "node:fs/promises";
import path from "node:path";
import { copyStaticFiles } from "./assets";
import { bundleCode } from "./bundle";
import { assemblePage } from "./page";

const websiteDirectory = path.resolve(import.meta.dir, "..");
const rootDirectory = path.resolve(websiteDirectory, "..");
const sourceDirectory = path.join(websiteDirectory, "src");
const outputDirectory = path.join(websiteDirectory, "dist");

await rm(outputDirectory, { recursive: true, force: true });
await bundleCode({ sourceDirectory, outputDirectory });
await copyStaticFiles({ rootDirectory, outputDirectory });
await assemblePage({ sourceDirectory, outputDirectory });

console.log(`website: wrote ${path.relative(rootDirectory, outputDirectory)}`);
