import { cutoutFaces, cutoutTokens } from "./fonts/cutout.mjs";


export const themeStyle = String.raw`${cutoutFaces}
${cutoutTokens}
:root { --panel: var(--cutout-night-raised); --raised: #1d1828; --muted: #b8b0c6; --accent: var(--cutout-violet); --accent-soft: rgba(154, 123, 255, 0.16); --on-accent: #000; }
body { background: repeating-linear-gradient(-58deg, transparent 0 46px, rgba(154, 123, 255, 0.02) 46px 92px), var(--cutout-night); background-attachment: fixed; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
h1 { font-family: var(--cutout-font-display); font-weight: 400; letter-spacing: 0.01em; text-transform: uppercase; }
h2, h3 { letter-spacing: -0.01em; }
button { height: auto; min-height: 32px; padding: 6px 13px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.08); background: #191b26; color: var(--text); font-weight: 500; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 1px 2px rgba(0, 0, 0, 0.35); transition: background-color 150ms, border-color 150ms; }
button:hover { background: #212432; border-color: rgba(255, 255, 255, 0.12); color: var(--text); }
button.selected { background: var(--accent-soft); border-color: var(--accent); color: var(--text); }
#save-review { background: var(--accent); border-color: transparent; color: var(--on-accent); font-weight: 600; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35); }
#save-review:hover { background: #c4b3f3; }
.route-step, .source-link, .line-number { box-shadow: none; min-height: 0; }
.route-step { border-radius: 8px; }
.route-step.selected { background: var(--raised); border-left-color: var(--accent); }
input, textarea, select { background: #12141d; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; }
input:focus-visible, textarea:focus-visible, select:focus-visible { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
header, #notes-panel { background: rgba(9, 10, 16, 0.88); backdrop-filter: blur(14px); }
.flow > div { border-color: var(--border); background: var(--panel); }
.note { background: var(--accent-soft); }
.finding { background: var(--raised); }
.hunk { background: var(--raised); }
.code-line.chosen { background: var(--accent-soft); }
* { border-radius: 0 !important; }
h2, h3 { font-family: var(--cutout-font-display); font-weight: 400; letter-spacing: 0.03em; text-transform: uppercase; }
code, pre, .line-number, .route-step small { font-family: var(--cutout-font-mono); }
button { font-family: var(--cutout-font-display); font-weight: 400; letter-spacing: 0.05em; text-transform: uppercase; color: #000; background: var(--cutout-paper); border: 2px solid #000; box-shadow: 3px 3px 0 var(--cutout-violet); transform: skewX(-10deg); }
button:hover { color: #000; background: #fff; }
button.selected { color: #000; background: var(--cutout-lilac); border-color: #000; }
#save-review { color: #000; background: var(--cutout-violet); border-color: #000; box-shadow: 3px 3px 0 #fff; }
#save-review:hover { background: var(--cutout-lilac); }
.route-step, .source-link, .line-number { transform: none; text-transform: none; font-family: inherit; letter-spacing: 0; box-shadow: none; color: var(--text); background: transparent; border: 0; }
.route-step:hover { color: var(--text); background: var(--raised); }
.route-step.selected { color: var(--text); background: var(--raised); }
.route-step.selected { border-left: 4px solid var(--cutout-violet); }
.note, .finding, .hunk, .flow > div { border: 2px solid #000; box-shadow: 5px 5px 0 var(--cutout-violet-deep); }
input:focus-visible, textarea:focus-visible, select:focus-visible { border-color: var(--cutout-violet); box-shadow: 0 0 0 3px var(--accent-soft); }
`;
