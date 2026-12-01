export const projects = [
  {
    id: "kitebird",
    name: "Kitebird",
    goal: "A booking app for small climbing gyms. The current work is the public API for partner gyms.",
    state: "The partner API is live for 3 gyms. Rate limits are in progress. Signed webhooks are next.",
    checked: "Checked against a41c9e2, 2 hours ago",
    repos: ["kitebird-api", "kitebird-web", "kitebird-mobile"],
    lastActivity: "Claude Code, 2 hours ago",
    currentPlan: "rate-limits",
  },
  {
    id: "pocket-atlas",
    name: "Pocket Atlas",
    goal: "An offline hiking map for iOS and Android.",
    state: "Offline tile cache is in build. Your clone is working on it now.",
    checked: "Checked against 7be41f0, 20 minutes ago",
    repos: ["pocket-atlas"],
    lastActivity: "Your clone (Codex), working now",
    currentPlan: null,
  },
  {
    id: "ledgerline",
    name: "Ledgerline",
    goal: "A command-line tool that turns bank exports into tax-ready ledgers.",
    state: "CSV import for 4 banks is done. PR #48 is ready for your review.",
    checked: "Checked against c09d2aa, yesterday",
    repos: ["ledgerline"],
    lastActivity: "Cursor, yesterday",
    currentPlan: null,
  },
];

export const needsYou = [
  { id: "decide-kitebird", project: "kitebird", kind: "decision", title: "2 decisions in Rate limits for the partner API", detail: "The build continues with the recommended answers until you choose.", open: "#/plan/kitebird/you" },
  { id: "clone-atlas", project: "pocket-atlas", kind: "question", title: "Your clone asks: cap the tile cache at 100 MB or 250 MB?", detail: "The cache reached 212 MB on a test route. The clone waits for your answer.", answers: ["100 MB", "250 MB"] },
  { id: "review-ledgerline", project: "ledgerline", kind: "review", title: "PR #48 is ready for your review", detail: "CSV import for 4 banks. CI is green, and a verifier imported one export of each bank." },
  { id: "rule-lint", project: null, kind: "rule", title: "Shadowclone found a new skill: run the repo's lint before each push", detail: "You asked for this in 4 sessions across 2 projects.", open: "/skills/" },
];

export const sessions = {
  kitebird: [
    { agent: "Claude Code", where: "Terminal", when: "Today, 14:10", text: "Added the sliding-window limiter and its tests. Next: return Retry-After.", plan: "Rate limits" },
    { agent: "Codex", where: "VS Code", when: "Today, 11:42", text: "Checked the Redis fallback. An outage lets requests through and logs once a minute.", plan: "Rate limits" },
    { agent: "Claude Code", where: "Terminal", when: "Yesterday", text: "Wrote the plan. Two decisions wait for you.", plan: "Rate limits" },
    { agent: "GitHub bot (@kite-shadow)", where: "GitHub Actions", when: "Nov 27", text: "Fixed issue #72, the time zone in booking emails. Opened draft PR #64. You merged it.", plan: null },
    { agent: "Your clone (Claude Code)", where: "Docker on this Mac", when: "Nov 24", text: "Fixed the flaky booking-date test and opened PR #61. Merged.", plan: null },
    { agent: "Cursor", where: "Cursor", when: "Nov 21", text: "Shipped partner API keys. Keys are hashed with SHA-256.", plan: "Partner API keys" },
  ],
  "pocket-atlas": [
    { agent: "Your clone (Codex)", where: "Docker on this Mac", when: "Working now", text: "Building the offline tile cache. Asked you about the size limit.", plan: null },
    { agent: "Claude Code", where: "Terminal", when: "Nov 29", text: "Split the map screen into a tile layer and a route layer.", plan: null },
  ],
  ledgerline: [
    { agent: "Cursor", where: "Cursor", when: "Yesterday", text: "Finished CSV import for 4 banks and opened PR #48.", plan: null },
  ],
};

export const knowledge = {
  kitebird: {
    instructions: [
      "Read the current plan before you change code.",
      "Partner routes stay backward compatible. Add fields, never rename them.",
      "Write a handoff when you stop, even after a short session.",
    ],
    files: [
      { name: "decisions.md", note: "12 decisions, newest first" },
      { name: "designs/partner-onboarding.png", note: "Onboarding flow, approved Nov 19" },
      { name: "references/partner-faq.md", note: "Questions from the 3 pilot gyms" },
    ],
    decisions: [
      { date: "Nov 28", text: "Limit by API key, not by IP address.", why: "Gyms share NAT addresses." },
      { date: "Nov 26", text: "Keep the counters in Redis.", why: "Postgres row locks added 40 ms." },
    ],
    plans: [
      { id: "rate-limits", title: "Rate limits for the partner API", status: "Build. 2 decisions wait for you." },
      { id: null, title: "Signed webhooks for bookings", status: "Planned" },
      { id: null, title: "Partner API keys", status: "Merged Nov 21" },
    ],
  },
};
