import { localProjects } from "@shadowclone/projects";
import { isProjectCall, runProjectTool } from "./projects";
import { createAskTool, isAskCall } from "./ask";
import { handleMcpRequest, isRecord, parseRequest } from "./protocol";
import { runPreferenceTool } from "./preferences";
import { createBotTool } from "./bot";
import { createCloneSetupTool } from "./cloneSetup";
import { createSessionsTools } from "./sessions";
import { createPeerTool } from "./pairs";
import { compileContext } from "@shadowclone/environment";
import { clonesPaths, localNode } from "@shadowclone/clones";
import { machineLive } from "@shadowclone/live";
import { noop, projectPaths } from "@shadowclone/core";
import type { ProjectPaths } from "@shadowclone/core";
import type { GitRemoteReader } from "@shadowclone/sessions";

async function activeContext(options: {
  readonly cwd: string;
  readonly configPath?: string;
  readonly paths: ProjectPaths;
  readonly readRemote?: GitRemoteReader;
  readonly managedConfigPath?: string | null;
}): Promise<string> {
  return (await compileContext(options)) ?? "shadowclone context is disabled.\n";
}

async function writeMessage(value: Readonly<Record<string, unknown>>): Promise<void> {
  await Bun.stdout.write(`${JSON.stringify(value)}\n`);
}

export type SessionTools = {
  readonly list: readonly unknown[];
  readonly run: (params: unknown) => Promise<Readonly<Record<string, unknown>> | null>;
};

export async function serveMcp(
  options: {
    readonly sessionTools?: SessionTools;
    readonly cwd?: string;
    readonly configPath?: string;
    readonly paths?: ProjectPaths;
    readonly readRemote?: GitRemoteReader;
    readonly managedConfigPath?: string | null;
  } = {},
): Promise<void> {
  const cwd = options.cwd ?? process.cwd();
  const paths = options.paths ?? projectPaths;
  const botPaths = {
    ...paths,
    configFile: options.configPath ?? paths.configFile,
    managedConfigFile:
      options.managedConfigPath === undefined ? paths.managedConfigFile : options.managedConfigPath,
  };
  let buffer = "";
  const decoder = new TextDecoder();
  const bot = createBotTool({ cwd, paths: botPaths });
  const cloneSetup = createCloneSetupTool({ cwd, paths: botPaths });
  const live = machineLive();
  const sessions =
    options.sessionTools ??
    createSessionsTools({ node: localNode({ paths: clonesPaths() }), live });
  const projects = localProjects(paths);
  const peer = createPeerTool({ live });
  const ask = createAskTool({ live, environment: process.env });
  let writing = Promise.resolve();
  const send = (value: Readonly<Record<string, unknown>>) => {
    writing = writing.then(() => writeMessage(value));

    return writing;
  };

  for await (const chunk of Bun.stdin.stream()) {
    buffer += decoder.decode(chunk, { stream: true });

    let lineEnd = buffer.indexOf("\n");

    while (lineEnd >= 0) {
      const line = buffer.slice(0, lineEnd).trim();

      buffer = buffer.slice(lineEnd + 1);

      if (line.length > 0) {
        try {
          const request = parseRequest(JSON.parse(line));

          if (request === null) {
            await send({
              jsonrpc: "2.0",
              id: null,
              error: { code: -32600, message: "Invalid request" },
            });
          } else if (
            request.method === "tools/call" &&
            (isAskCall(request.params) || isProjectCall(request.params))
          ) {
            const pending = isAskCall(request.params)
              ? ask.run(request.params)
              : runProjectTool({ context: projects, params: request.params });
            pending
              .then((toolResult) => handleMcpRequest({ request, context: "", toolResult }))
              .then((response) => (response === null ? undefined : send(response)))
              .catch(noop);
          } else {
            const context =
              request.method === "tools/call" &&
              isRecord(request.params) &&
              request.params.name === "shadowclone_context"
                ? await activeContext({
                    cwd,
                    configPath: options.configPath,
                    paths,
                    readRemote: options.readRemote,
                    managedConfigPath: options.managedConfigPath,
                  })
                : "";

            const toolResult =
              request.method === "tools/call"
                ? ((await bot.run(request.params)) ??
                  (await cloneSetup.run(request.params)) ??
                  (await sessions.run(request.params)) ??
                  (await peer.run(request.params)) ??
                  (await runPreferenceTool({
                    params: request.params,
                    cwd,
                    paths,
                    managedConfigPath: options.managedConfigPath,
                    readRemote: options.readRemote,
                  })))
                : null;

            const response = handleMcpRequest({
              request,
              context,
              toolResult,
              ...(options.sessionTools === undefined
                ? {}
                : { sessionToolList: options.sessionTools.list }),
            });

            if (response !== null) {
              await send(response);
            }
          }
        } catch {
          await send({
            jsonrpc: "2.0",
            id: null,
            error: { code: -32700, message: "Parse error" },
          });
        }
      }

      lineEnd = buffer.indexOf("\n");
    }
  }
}

if (import.meta.main) {
  await serveMcp();
}

export { handleMcpRequest } from "./protocol";
