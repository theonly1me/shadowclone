import { promptLine } from "./html";

export type SettingsSection = {
  readonly id: string;
  readonly label: string;
  readonly lead: string;
  readonly body: string;
};

const setupLine =
  "Set up shadowclone: https://raw.githubusercontent.com/theonly1me/shadowclone/main/plugins/shadowclone/skills/setup-shadowclone/SKILL.md";

function block(options: {
  readonly title: string;
  readonly text: string;
  readonly body: string;
}): string {
  return `<section class="setting-block"><div><h3>${options.title}</h3><p class="muted">${options.text}</p></div>${options.body}</section>`;
}

export const settingsSections: readonly SettingsSection[] = [
  {
    id: "agents",
    label: "Agents",
    lead: "The agents that read your projects and your skills. An agent sets itself up when you paste the setup line.",
    body:
      block({
        title: "Add an agent",
        text: "Paste this into Claude Code, Codex, Cursor, Pi, OpenCode, or any other agent. It installs what it needs and asks you only for consent.",
        body: promptLine(setupLine),
      }) +
      block({
        title: "Check the installation",
        text: "This command lists each agent, its integration, and the effective policy.",
        body: promptLine("shadowclone doctor"),
      }),
  },
  {
    id: "learning",
    label: "Learning",
    lead: "How shadowclone learns how you work. Your agents set this up. Change it here at any time.",
    body:
      block({
        title: "Learning model",
        text: "Shadowclone uses this model to learn from your sessions in the background and to name your build. It uses the login that your agent already has.",
        body: `<div class="setting-row"><button id="load-models">Load the available models</button><select id="learning-model" aria-label="Learning model"><option>Load the models to choose</option></select></div>`,
      }) +
      block({
        title: "Your writing voice",
        text: "With your consent, shadowclone reads your pull requests, review comments, and commit messages through your gh login. It keeps only a short description of how you write.",
        body: `<div id="voice-slot"></div>`,
      }) +
      block({
        title: "Skill folders",
        text: "The skill tree shows the built-in skills. Let shadowclone read your own skill folders to add them to the tree.",
        body: promptLine("shadowclone skills configure"),
      }),
  },
  {
    id: "clones",
    label: "Clones",
    lead: "Clones are agents that work for you while you are away. They open draft pull requests, and you merge.",
    body:
      block({
        title: "On your machines",
        text: "Claude Code or Codex in Docker on a machine that you own, on your own plan. Only you start them. Commits show your name.",
        body: `<p class="muted small">Set up, from an agent in the repository:</p>${promptLine("Set up shadowclone clones for this repository with my Claude subscription.")}<p class="muted small">Start one, from any agent:</p>${promptLine("Start a clone to fix the flaky date test in this repository.")}${promptLine("shadowclone clone list")}`,
      }) +
      block({
        title: "On GitHub",
        text: "A bot account that runs in GitHub Actions on an API key. Anyone with write access tags it on an issue or a pull request. It never merges.",
        body: `<p class="muted small">Set up, from an agent in the repository:</p>${promptLine("Set up the shadowclone Actions bot here with the account octo-shadow.")}<p class="muted small">Use it in a comment:</p>${promptLine("@octo-shadow fix the parser")}${promptLine("@octo-shadow review")}`,
      }),
  },
  {
    id: "phone",
    label: "Phone",
    lead: "Reach your clones and live sessions from the Claude app on your phone, through your own hub.",
    body: block({
      title: "The hub",
      text: "The hub runs on your machine behind Tailscale Funnel. Pair the Claude app with a one-time code.",
      body: `${promptLine("Set up the shadowclone hub so that I can reach my clones from my phone.")}${promptLine("shadowclone hub status")}${promptLine("shadowclone hub pair")}`,
    }),
  },
  {
    id: "privacy",
    label: "Privacy",
    lead: "What shadowclone reads, and how to stop it. Each source has its own consent, and each is off until you turn it on.",
    body:
      block({
        title: "Consent for each source",
        text: "Choose each capture source on its own.",
        body: promptLine("shadowclone init --advanced"),
      }) +
      block({
        title: "Background learning",
        text: "Turn background learning on or off, or read its last attempt.",
        body: `${promptLine("shadowclone learning status")}${promptLine("shadowclone learning disable")}`,
      }) +
      block({
        title: "Remove everything",
        text: "Remove all shadowclone state and the files that it owns.",
        body: promptLine("shadowclone forget --all"),
      }),
  },
  {
    id: "history",
    label: "History",
    lead: "Every change to your agents' instructions and skills. Undo restores the files exactly.",
    body: block({
      title: "Revisions",
      text: "List the revisions, show one, or restore its files.",
      body: `${promptLine("shadowclone history")}${promptLine("shadowclone undo <revision>")}`,
    }),
  },
];
