# A control plane for coding agents

## Problem

shadowclone grew one part at a time: skills, learning, the Actions bot, clones, the hub, and projects. Each launch rewrote the front of the README for the newest part. No name joined the parts, so the pages became a list of features.

- The tagline "Teach one agent. Every agent knows." described skills and learning only. It left out projects, workers, clones, the Actions bot, reviews, and the hub.
- The README called a project "like a Claude Project that every coding agent can use", and the quick start ended with `project create`. Readers saw a copy of Claude Projects.
- The website hero used ransom-note letters that were hard to read, and its three.js scene showed only agent names and three skills.
- The comparison table explained shadowclone by contrast, because the page did not explain it directly.
- The guides existed only as Markdown files on GitHub, in the order that they were written.

## Decision

### The story

shadowclone is a control plane for coding agents. A control plane decides and coordinates. Another part does the work. The coding agents do the work. shadowclone controls three things for each agent that the owner uses:

| Part | Question | Parts of shadowclone |
| --- | --- | --- |
| What they know | How should my agents work? | shadowclone skills, agent builds, native instructions, learning, skill maintenance |
| What they work on | What is the work, and who does which part? | Projects, the board, plans, handoffs, live sessions |
| Where they run | Where does the work happen, and how do I reach it? | Workers on this machine, clones, the Actions bot, reviews, the hub |

shadowclone is not a coding agent, a model, a harness, or a hosted service. shadowclone skills is the skill library. The control plane delivers it, keeps it current, shares the work, and starts the runs.

[`docs/overview.md`](../overview.md) holds the full text. Every surface copies from it.

### Surfaces

1. **README and `docs/`.** The README leads with the story and the three parts. The quick start ends with one next step for each part. `docs/README.md` groups the guides by part. The comparison table moves to the comparison guide.
2. **Docs site.** `docs-site/` builds `docs.shadowclone.co` with Astro Starlight. A copy step reads `docs/` at build time, so the Markdown in `docs/` stays the one source. The site uses the Cutout look and its own security policy. Table cells have padding on all sides, and a wide table scrolls inside its own box. A diagram opens at full size in a dialog that scrolls in both directions.
3. **Website.** The hero title is plain text. The new three.js scene shows six agents under three stacked planes, one for each part, and plays one short scene for each part. The page leaves out the comparison table.
4. **Prototype and product.** The local pages get an Overview page at `/overview`, with one panel for each part. Each panel shows a count and links to its page. The mark and the bar open it, and the commands open the same pages as before. The bar becomes Overview, Skills, Projects, and Settings. The package and plugin descriptions use the story.

### Order

The design record, the overview, and the motivation come first, because every other surface copies from them. Then the README, the website, the prototype, the product, and the docs site.

## Consequences

- The old tagline leaves every surface. The changelog and earlier design records keep it as history.
- Projects stay a full part of the product, as one of three parts.
- The docs site adds Astro and Starlight to one private workspace. The website and the product do not use them.
- The Overview page is the one behavior change. It reads the data that the local pages already load and adds no store.

## Verification

- A search for the old tagline outside `CHANGELOG.md` and `docs/design/` finds nothing.
- The website, the docs site, the prototype, and the product build. Screenshots at 1280 and 390 pixels show no sideways scroll.
- On the docs site, no table text touches a border. A click on a diagram opens it at its natural size, and Escape closes it.
- Each claim in the overview maps to a command in `shadowclone --help` or to a guide.
