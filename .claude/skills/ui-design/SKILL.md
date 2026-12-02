---
name: ui-design
description: Read before changing a local page, the hub board, or a page that a bundled skill renders (plans and guided reviews). Records the palette, type, components, layout, and motion that every shadowclone page shares.
---

# UI design

Every page that a person sees uses one visual language. That covers the local pages in `packages/web` and the hub board in `packages/hub/src/board`. It also covers the pages of `plan-with-review-page` and `guided-pr-review`. Keep them consistent. A page that looks different from the others is a defect.

## Palette

Use the tokens in `packages/web/src/client/theme.css`. Do not add a color without a reason that the review can name.

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#090a10` | Page background, under a faint starfield |
| `--card` and `--card-solid` | `#10121b` | Panels and cards |
| `--raised` | `#171923` | Selected tabs, hover, and inner blocks |
| `--line` and `--line-strong` | `#23253a` and `#303246` | Borders and dividers |
| `--ink`, `--ink-2`, `--ink-3` | `#e5e4ed`, `#929bb3`, `#5f6580` | Text, muted text, and quiet labels |
| `--accent` | `#b6a2ee` | Primary buttons, chosen answers, and the current stage |
| `--ok` and `--block` | `#8dd0bd` and `#ef8f86` | Live state and errors only |

- No gradients, glows, or colored backgrounds. Panels are flat with thin borders.
- The hub board runs inside a host app. It keeps the host surface colors and uses the accent and state colors from this palette.

## Type

- Montserrat for everything except code. Each page carries its own copy of the font, because no page loads from the network. The license is next to each copy as `OFL.txt`.
- Page titles: 40px, weight 700, letter spacing -0.025em.
- Section labels: 12px, weight 600, uppercase, letter spacing 0.14em, `--ink-2`.
- Code, commands, and paths: the system monospace font.

## Components

- **Buttons** come in four kinds. Use one primary button for each view at most.
  - Primary (`.button-primary`): the main action, such as Copy, Save, or Take it.
  - Regular (default `button` or `.button`): normal actions, such as Decide.
  - Outline (`.button-outline`): answers and lesser actions.
  - Ghost (`.button-ghost`): small actions, such as Cancel, Unlink, or Release.
- **Prompt lines** (`promptLine` in `app/html.ts`): every command or agent prompt that a person can paste gets its own line with a Copy button.
- **Queue rows** (`.needs-item`): a project tag, one title, one detail line, and the actions on the right.
- **Status** is text or a small dot. Never style a status as a button. The plan stages are a progress line, not pills.
- **Markdown documents** use the block editor in `app/doc`. Click a block to edit it as Markdown. Clicking outside saves, and Esc cancels.

## Layout

- Page width 1120px, with 32px side padding. The skill tree page is 1240px.
- One sticky bar: the mark, then Projects, Skills, and Settings.
- Sections stack with 32px between them. A side column is 340px and stacks under the main column below 900px.
- Check every new view at 390px wide. Nothing scrolls sideways.

## Motion

These rules adapt the MIT-licensed design engineering skills of Emil Kowalski.

1. Animate only `transform` and `opacity`. Never use `transition: all`.
2. Use `--ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`) for UI motion. Never use `ease-in`.
3. Keep UI motion under 300ms: press feedback 120ms, color changes 150ms, a notice or a dialog 200ms.
4. Pressable elements scale to 0.97 on `:active`. Cards scale to 0.99.
5. Do not animate frequent actions: tab changes, block edits, copy feedback, or keyboard actions.
6. Gate hover effects behind `@media (hover: hover) and (pointer: fine)`.
7. Under `prefers-reduced-motion: reduce`, remove movement and keep opacity and color changes.
8. After an action, update the view in place. Do not reload the page.

## Security

The local pages send a strict content security policy. The policy blocks inline scripts and inline `style` attributes. Fonts and images may use `data:` URLs. Draw a Mermaid diagram as an image (`app/doc/diagram.ts`), because its SVG carries inline styles.

## Before a pull request

1. Run the real local app with synthetic data, and take screenshots of each changed view at 1440px and 390px.
2. Check the console for errors.
3. Check each new color, font, button, and transition against this page.
