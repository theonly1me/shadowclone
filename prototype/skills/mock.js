const realFetch = window.fetch.bind(window);
const captured = realFetch("./api.json").then((response) => response.json());

const buildName = {
  destination: "your fast model",
  name: {
    title: "Patient Cartographer",
    profile: "You map the ground before you move. You find the cause before you touch the code, keep each change small, and prove it with the real output.",
    abilities: [
      { skill: "Diagnose Before Editing", text: "Reproduces a failure and tests one cause at a time." },
      { skill: "Verify and Review", text: "Runs what you run and reads every count and exit code." },
      { skill: "Write Plain English", text: "Short sentences, one idea each, no dashes." },
    ],
    tradeoff: "Careful proof makes the first draft slower.",
  },
};

function reply(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

window.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" ? input : input.url, window.location.href);
  if (!url.pathname.startsWith("/api/")) return realFetch(input, init);
  const data = await captured;
  const key = `${url.pathname}${url.search}`;
  if ((init?.method ?? "GET") === "GET" && Object.hasOwn(data, key)) return reply(200, data[key]);
  if (url.pathname === "/api/build-name") return reply(200, buildName);
  return reply(400, { error: "The prototype shows the skill tree only. Saving and generation run in the real local app." });
};

window.addEventListener("load", () => {
  window.setTimeout(() => document.getElementById("retry-name")?.click(), 500);
});
