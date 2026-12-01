export const learning = {
  model: "sonnet",
  models: [
    { id: "sonnet", label: "Claude Sonnet 5.5, from Claude Code" },
    { id: "haiku", label: "Claude Haiku 5.5, from Claude Code" },
    { id: "codex", label: "GPT-6.1, from Codex" },
  ],
  voice: {
    consent: true,
    description: "Short and direct. Asks for changes as questions (\"Can we ...?\"). States the verified behavior first, then the consequence. No filler, no dashes.",
  },
  folders: [
    { path: "Built-in library", detail: "24 skills that come with shadowclone.", read: true },
    { path: "~/.agents/skills", detail: "16 skills. Not read yet.", read: false },
    { path: "~/.claude/skills", detail: "3 skills. Not read yet.", read: false },
  ],
};
