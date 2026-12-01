const forYou = `Each partner key gets 600 requests a minute. A request over the limit gets a **429** with a \`Retry-After\` header, so one busy gym cannot slow the API for the others.

\`\`\`decision D1
What happens when Redis is down?
- Let requests through (recommended): The API stays up. Limits stop during the outage, and we log once a minute.
- Reject with 503: Limits always hold. A Redis outage takes the partner API down.
\`\`\`

\`\`\`decision D2
Do the limits apply to the staff dashboard?
- Partner keys only (recommended): Staff traffic is small and trusted.
- Every caller: One rule everywhere. Staff can get a 429 during a large import.
\`\`\`

## How it works

\`\`\`mermaid
flowchart LR
  app[Partner app] -->|request and key| limiter[Limiter, new]
  limiter -->|under 600 a minute| routes[Partner routes]
  limiter -->|count, 50 ms timeout| redis[(Redis)]
  limiter -.->|over the limit| app
\`\`\`

## What changes for gyms

**Before:** on Nov 24, one partner ran a sync loop. The p95 latency for every gym went from 120 ms to 2.4 s for 18 minutes.

**After:** that loop gets a 429 after 600 requests in a minute. The other gyms keep their normal latency.

## Trade-offs

- **Each gym gets a fair share.** Cost: one Redis call on each partner request, about 1 ms.
- **Clients get a clear Retry-After.** Cost: partners must handle a 429.

## Other approaches

- **A token bucket in memory.** Each API instance counts alone, so the real limit grows with the instance count.
- **Limits at the CDN.** The CDN sees IP addresses, not API keys, and gyms share addresses.
- **No change.** The Nov 24 incident can happen again.

## Risks

- **A partner hits the limit in a normal busy hour.** Start at 600 a minute. Log the top 5 keys each day for a week.
- **Redis latency adds to every request.** A 50 ms timeout, then the D1 fallback.`;

const forAgent = `## Resume here

- **Branch:** \`feat/rate-limits\` at \`a41c9e2\`
- **Next step:** return Retry-After from the limiter, then add the header test.
- **Waiting:** D1 and D2 wait for the owner. Build continues with the recommended options.

## Files changed

\`\`\`files
src/limits/slidingWindow.ts
src/routes/partner/middleware.ts
src/limits/slidingWindow.test.ts
\`\`\`

## Files already read

- \`src/routes/partner/index.ts\`: the route table. No limits before this plan.
- \`src/redis/client.ts\`: the shared client already has a 50 ms command timeout.
- \`docs/partner-api.md\`: the public contract. A 429 is already documented.

## Commands run

- \`bun test src/limits\`: 9 pass, 0 fail.
- \`bun run typecheck\`: no errors.`;

export const planDoc = {
  path: "plans/rate-limits.md",
  title: "Rate limits for the partner API",
  stages: ["Plan", "Build", "Verify", "Review", "Merged"],
  stage: 1,
  lastEdit: "Claude Code, today 14:10",
  sections: { you: forYou, agent: forAgent },
};

export const instructionsDoc = {
  path: "instructions.md",
  lastEdit: "You, Nov 20",
  source: `1. Read the current plan before you change code.
2. Partner routes stay backward compatible. Add fields, never rename them.
3. Write a handoff when you stop, even after a short session.`,
};
