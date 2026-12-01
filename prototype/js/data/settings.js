export const agents = [
  { name: "Claude Code", status: "Connected", detail: "Plugin installed. Reads your projects and your skills." },
  { name: "Codex", status: "Connected", detail: "Plugin installed. Reads your projects and your skills." },
  { name: "Cursor", status: "Guidance only", detail: "Reads your skills. Projects need the shadowclone MCP server." },
];

export const playbook = [
  {
    stage: "Plan",
    rules: [
      { id: "plan-first", name: "Plan first", text: "Before a large change, writes a plan you can approve at a glance.", source: "Bundled", scope: "Everywhere", on: true },
      { id: "deep-modules", name: "Deep modules", text: "Puts state and decisions behind a small interface.", source: "Bundled", scope: "Everywhere", on: false },
    ],
  },
  {
    stage: "Build",
    rules: [
      { id: "reproduce", name: "Find the cause", text: "Reproduces a bug before it changes any code.", source: "Bundled", scope: "Everywhere", on: true },
      { id: "small-commits", name: "One concern", text: "Keeps each commit to one concern.", source: "Learned from 6 sessions", scope: "Everywhere", on: true },
      { id: "no-casts", name: "No casts", text: "Never uses an `as` cast in TypeScript.", source: "Written by you", scope: "kitebird-api", on: true },
    ],
  },
  {
    stage: "Test",
    rules: [{ id: "few-tests", name: "Tests that catch bugs", text: "Writes a few tests, each one named for a bug.", source: "Bundled", scope: "Everywhere", on: true }],
  },
  {
    stage: "Review",
    rules: [
      { id: "check-comments", name: "Check findings", text: "Checks each review comment against the code before it acts.", source: "Bundled", scope: "Everywhere", on: false },
      { id: "verify-outcome", name: "Verify the outcome", text: "Runs what you run and reads every line of output.", source: "Bundled", scope: "Everywhere", on: true },
    ],
  },
  {
    stage: "Ship",
    rules: [{ id: "green-merge", name: "Take it to merge", text: "Takes a pull request to green CI, then waits for your approval to merge.", source: "Bundled", scope: "Everywhere", on: true }],
  },
  {
    stage: "Write",
    rules: [{ id: "plain-english", name: "Plain English", text: "Writes short sentences with one idea each, and no dashes.", source: "Learned from 12 sessions", scope: "Everywhere", on: true }],
  },
];

export const learned = {
  id: "rule-lint",
  text: "Runs the repo's lint before each push.",
  evidence: [
    { where: "Kitebird, Nov 27", quote: "run lint before you push, CI failed on this again" },
    { where: "Ledgerline, Nov 29", quote: "please lint first next time" },
  ],
  sessions: 4,
};

export const clones = {
  summary: "Clones are agents that work for you while you are away. They open draft pull requests, and you merge.",
  machines: [
    { repo: "pocket-atlas", status: "Set up", detail: "1 clone working now. Uses your ChatGPT plan." },
    { repo: "kitebird-api", status: "Set up", detail: "Idle. Uses your Claude plan." },
    { repo: "ledgerline", status: "Not set up", prompt: "Set up shadowclone clones for ledgerline." },
  ],
  github: [
    { repo: "kitebird-api", status: "Ready", detail: "@kite-shadow. Anthropic API key. 3 runs today." },
    { repo: "kitebird-web", status: "Ready", detail: "@kite-shadow. Anthropic API key. Idle." },
    { repo: "ledgerline", status: "Not set up", prompt: "Set up the shadowclone Actions bot here with the account ledger-shadow." },
  ],
};

export const privacy = [
  { source: "Claude Code sessions", on: true, detail: "Read to learn rules. Tool output and file contents are never used." },
  { source: "Codex sessions", on: true, detail: "Read to learn rules. Tool output and file contents are never used." },
  { source: "Git metadata", on: true, detail: "Repo names and remotes, to keep rules in the right repo." },
];

export const history = [
  { when: "Today, 09:12", text: "Turned on \"Keeps each commit to one concern\" for every agent." },
  { when: "Nov 29", text: "Added \"Never uses an as cast\" for kitebird-api." },
  { when: "Nov 26", text: "Updated the bundled skills to version 0.0.53." },
];
