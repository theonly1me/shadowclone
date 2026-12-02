import { z } from "zod";
import {
  memberToolSchema,
  participantWork,
  projectSession,
  projectWork,
  type ProjectContext,
} from "@shadowclone/projects";
import { isRecord } from "./protocol";
import { projectContextTool, runProjectContext } from "./projectContext";

export const projectTools = [
  {
    name: "shadowclone_project",
    description:
      "Connect this native session to a local project. Use open for setup. Use join with the native hook invitation or the one-time code the owner gave this IDE session. Read inbox, acknowledge by eventId, and wait for more work. A lead can start an added worker by its role, such as worker-2. Keep membership keys private.",
    inputSchema: z.toJSONSchema(memberToolSchema, { io: "input" }),
  },
  {
    name: "shadowclone_project_work",
    description:
      "Read the project goal and threads. A project has one lead and any number of workers. Workers take board steps with takeStep and give them back with giveBackStep, under their role. The lead can assign a thread to one worker by its role. The owner talks to the lead, and the lead passes context to the workers. Ask the owner for scope changes. Claim and report in the assignment thread. Reply using its threadId and replyTo. Use the same requestId when retrying a write.",
    inputSchema: z.toJSONSchema(participantWork, { io: "input" }),
  },
  projectContextTool,
];
export function isProjectCall(params: unknown): boolean {
  return isRecord(params) && projectTools.some((tool) => tool.name === params.name);
}
export async function runProjectTool(options: { params: unknown; context: ProjectContext }) {
  const params = options.params;
  if (!isRecord(params)) throw new Error("Invalid project tool call.");
  try {
    const input = params.arguments;
    const result =
      params.name === projectContextTool.name
        ? runProjectContext({ context: options.context, input, cwd: process.cwd() })
        : await (params.name === "shadowclone_project" ? projectSession : projectWork)({
            ...options.context,
            input,
          });
    return { content: [{ type: "text", text: JSON.stringify(result) }], isError: false };
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text:
            error instanceof z.ZodError
              ? "Invalid project operation or arguments."
              : error instanceof Error
                ? error.message
                : "Project operation failed.",
        },
      ],
      isError: true,
    };
  }
}
