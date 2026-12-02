# Design library

## Problem

The product, the prototype, the phone hub board, the plan and review pages, and the website each kept their own copy of the look. A change to one did not reach the others. The website had no source in the repository.

## Decision

### One package holds the look

`@shadowclone/design` holds the Cutout lo-fi look:

- `css/`: the tokens, the fonts, and the components, split by area. `cutout.css` imports all of them.
- `fonts/`: Anton, Archivo, IBM Plex Mono, and DM Serif Display, with their SIL Open Font License files.
- `src/`: `watchHeadings`, which cuts each `h1` into ransom-note letters, and `watchSelects`, which draws each `select` as a custom dropdown. The native select stays in the page, hidden, and receives every change.

Every rule is scoped to `html[data-theme="cutout"]`.

### Who uses it

- The product web pages import `cutout.css` and the two scripts, and set the theme on `<html>`. The product has one look.
- The prototype build copies the CSS. Its Look switch still shows the earlier Space look for comparison.
- The website in `website/` builds from the same files. Netlify builds it from `netlify.toml`.
- The hub board and the plan and review pages embed their styles. A generator copies the tokens and the display and mono fonts into them, and lint fails when a copy is stale.

### The look

Black, warm paper, and shadowclone purple. Page titles are ransom-note letters. Section labels, navigation, and buttons are slanted. Cards are paper slips with hard purple shadows. A faint grain, halftone dots in the margins, and a vignette sit behind the content, never over text.

## Consequences

A change to the library reaches every surface in one pull request. The package depends on nothing. `web` and `hub` depend on it. The fonts add about 130 KB to the product pages, served from the same origin.

## Verification

Screenshot every product view, the website, the hub board, and a rendered plan and review page, at 1280 and 390 pixels. Check that no page keeps the earlier look and that text is readable on every background.
