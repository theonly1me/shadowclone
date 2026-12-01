import { montserratFace } from "./fonts/montserrat.mjs";

const stars = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cg fill='%23f2eaff'%3E%3Ccircle cx='18' cy='32' r='.7' opacity='.5'/%3E%3Ccircle cx='96' cy='12' r='.5' opacity='.35'/%3E%3Ccircle cx='170' cy='64' r='.9' opacity='.45'/%3E%3Ccircle cx='60' cy='120' r='.6' opacity='.3'/%3E%3Ccircle cx='210' cy='150' r='.7' opacity='.4'/%3E%3Ccircle cx='130' cy='200' r='.5' opacity='.35'/%3E%3C/g%3E%3C/svg%3E";

export const themeStyle = String.raw`${montserratFace}
:root { --panel: #10121b; --raised: #171923; --muted: #929bb3; --accent-soft: rgba(182, 162, 238, 0.12); --on-accent: #15101f; }
body { background: #090a10 url("${stars}"); font-family: Montserrat, system-ui, sans-serif; }
h1 { font-weight: 700; letter-spacing: -0.025em; }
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
`;
