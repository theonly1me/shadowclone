# Design prototype

A clickable prototype of the local pages that [design record 052](../docs/design/052-shared-projects.md) describes. It shows projects as the start page, editable plans, live sessions, the skill tree, and the settings that agents configure. All data is synthetic.

## Build and open it

```bash
bun prototype/build.ts
python3 -m http.server 4317 --directory prototype/dist
```

Open `http://127.0.0.1:4317`. The build takes about 2 seconds.

## How the build works

- **Pages:** `index.html`, `css/`, and `js/` are plain HTML, CSS, and ES modules with no build step. The pages keep their state in memory, so a reload starts again.
- **Skills page:** the build bundles the skill tree from `packages/web/src/client`, so the prototype always shows the current tree. It adds the files in `skills/` for the shared header, the starfield, and the instruction editor.
- **Skill data:** the build reads the synthetic build view from the web package fixtures and writes `dist/skills/api.json`. `skills/mock.js` answers the page's requests from that file.
- **Checks:** if the web page changes so that the build cannot place its header, the build stops and names the part that moved.

## Deploy a preview

`middleware.js` asks for a password when `PROTOTYPE_USER` and `PROTOTYPE_PASSWORD` are set on the host. Deploy `prototype/dist` as a static site.
