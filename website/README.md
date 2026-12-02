# shadowclone website

This folder holds the source of the site at shadowclone.co. The site is plain HTML, CSS, and TypeScript.

## Build the site

1. From the repository root, run `bun install`.
2. Run `bun run --cwd website build`.

The build writes a static site to `website/dist`. It takes the look from `packages/design` and the screenshots from `docs/assets`.

## Preview the site

1. Build the site.
2. Run `python3 -m http.server 4330 --directory website/dist --bind 127.0.0.1`.
3. Open `http://127.0.0.1:4330` in a browser.

## Change the site

- To change the text of a section, edit its file in `website/src/sections`.
- To change the order of the sections, edit the list in `website/build/page.ts`.
- To change a color, a font, or a component, edit `packages/design`. The site gets the change at the next build.
- To change a screenshot, replace the file in `docs/assets` with the same name.

Take every claim and number from `README.md` or `evals.md`. Do not add a claim that those files do not make.

## Deploy

Netlify reads `netlify.toml` at the repository root. It installs with Bun, runs the build, and publishes `website/dist`. The same file sets the security headers.
