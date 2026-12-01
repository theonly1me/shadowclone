export function contextPointer(options: { readonly name: string; readonly directory: string }): string {
  return [
    `This repository is part of the shadowclone project "${options.name}".`,
    `Its shared context is in ${options.directory}.`,
    "Read project.md first, then only the files that your task needs. Plans are in plans/, and earlier handoffs are in sessions/.",
    "When you stop, write a short handoff in sessions/: what changed, what is next, and the files that you read.",
  ].join("\n");
}
