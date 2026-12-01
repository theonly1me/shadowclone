export const live = {
  kitebird: {
    sessions: [
      { id: "claude", agent: "Claude Code", where: "Terminal", repo: "kitebird-api", role: "Lead", task: "Rate limits: return Retry-After from the limiter", status: "Working" },
      { id: "codex", agent: "Codex", where: "VS Code", repo: "kitebird-api", role: "Helper", task: "Load test the partner limits with 3 gyms", status: "Waiting for the limiter push" },
    ],
    messages: [
      { from: "Claude Code", to: "Codex", when: "14:02", text: "Can you run the k6 check for 3 gyms after I push the limiter?" },
      { from: "Codex", to: "Claude Code", when: "14:04", text: "Yes. I run it on feat/rate-limits when your push lands, and I post the p95 here." },
      { from: "Claude Code", to: "You", when: "14:10", text: "D1 and D2 wait for you in the plan. I continue with the recommended options until you answer." },
    ],
  },
  "pocket-atlas": {
    sessions: [{ id: "clone", agent: "Your clone (Codex)", where: "Docker on this Mac", repo: "pocket-atlas", role: "Clone", task: "Offline tile cache", status: "Waiting for your answer" }],
    messages: [{ from: "Your clone (Codex)", to: "You", when: "13:40", text: "The cache reached 212 MB on a test route. Cap it at 100 MB or 250 MB?" }],
  },
  ledgerline: { sessions: [], messages: [] },
};

export const replies = {
  "Claude Code": "Got it. I add that to the plan and do it after the Retry-After test.",
  Codex: "Got it. I include it in the load test report.",
  "Your clone (Codex)": "Got it. I continue with that.",
  Everyone: "Claude Code: got it. Codex: got it.",
};

export const contextHome = "~/.shadowclone/projects";

export const remotes = {
  kitebird: ["github.com/kitebird/kitebird-api", "github.com/kitebird/kitebird-web", "github.com/kitebird/kitebird-mobile"],
  "pocket-atlas": ["github.com/you/pocket-atlas"],
  ledgerline: ["github.com/you/ledgerline"],
};
