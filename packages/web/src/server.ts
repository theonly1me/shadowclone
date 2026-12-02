import path from "node:path";
import mermaidScript from "mermaid/dist/mermaid.min.js" with { type: "file" };
import projects from "./client/projects.html";
import page from "./client/index.html";
import { createBrowserHandler } from "./handler";
import { browserAssetRoutes } from "./assets";
import type { BuildContext, BuildScope } from "@shadowclone/environment";

export function serveBuildWizard(
  options: BuildContext & {
    readonly scope?: BuildScope;
    readonly projects?: boolean;
    readonly projectId?: string;
    readonly port?: number;
  },
) {
  const token = `${crypto.randomUUID()}${crypto.randomUUID()}`;
  let origin = "";
  const handler = createBrowserHandler({
    ...options,
    token,
    origin: () => origin,
  });

  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: options.port ?? 0,
    development: false,
    maxRequestBodySize: 2_000_000,
    idleTimeout: 90,
    routes: {
      ...browserAssetRoutes({ page, directory: import.meta.dir }),
      ...browserAssetRoutes({
        page: projects,
        entryRoute: "/projects",
        directory: import.meta.dir,
      }),
      "/assets/mermaid.js": new Response(Bun.file(path.resolve(import.meta.dir, mermaidScript)), {
        headers: {
          "Content-Type": "text/javascript; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
        },
      }),
    },
    fetch: handler,
  });

  origin = `http://127.0.0.1:${server.port}`;

  const parameters = new URLSearchParams({ scope: options.scope ?? "global" });

  const url = options.projects
    ? `${origin}/projects${options.projectId ? "?" + new URLSearchParams({ id: options.projectId }) : ""}#${token}`
    : `${origin}/?${parameters}#${token}`;

  return { url, origin, token, stop: () => server.stop(true) };
}
