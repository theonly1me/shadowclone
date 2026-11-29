import { z } from "zod";
import { request } from "./api";
import { element } from "./projectWidgets";
import type { Seat } from "@shadowclone/projects/browser";

export async function showProjectInvite(projectId: string, role: Seat["role"]) {
  const { invitation, expires } = await request({
    path: "/api/projects/" + encodeURIComponent(projectId),
    body: { operation: "invite", role },
    schema: z.object({ invitation: z.string(), expires: z.number() }),
  });
  const dialog = element("dialog");
  const title = element("h2", "Connect the " + role + " in your IDE");
  dialog.setAttribute("aria-label", title.textContent ?? "Connect your agent");
  const label = element("label", "Copy this instruction into the selected session");
  const input = element("textarea");
  input.readOnly = true;
  input.value =
    "Use shadowclone_project to join this project. Project ID " +
    projectId +
    ". Invitation " +
    invitation +
    ". Keep the member key private.";
  label.append(input);
  const close = element("button", "Done");
  close.onclick = () => dialog.close();
  const expiration = window.setTimeout(() => dialog.close(), Math.max(0, expires - Date.now()));
  dialog.onclose = () => {
    window.clearTimeout(expiration);
    input.value = "";
    dialog.remove();
  };
  dialog.append(
    title,
    element("p", "This code expires in five minutes and works once."),
    label,
    close,
  );
  document.body.append(dialog);
  dialog.showModal();
  input.select();
}
