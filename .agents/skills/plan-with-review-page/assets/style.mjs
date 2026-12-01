import { montserratFace } from "./fonts/montserrat.mjs";

const stars = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cg fill='%23f2eaff'%3E%3Ccircle cx='18' cy='32' r='.7' opacity='.5'/%3E%3Ccircle cx='96' cy='12' r='.5' opacity='.35'/%3E%3Ccircle cx='170' cy='64' r='.9' opacity='.45'/%3E%3Ccircle cx='60' cy='120' r='.6' opacity='.3'/%3E%3Ccircle cx='210' cy='150' r='.7' opacity='.4'/%3E%3Ccircle cx='130' cy='200' r='.5' opacity='.35'/%3E%3Ccircle cx='30' cy='210' r='.8' opacity='.25'/%3E%3C/g%3E%3C/svg%3E";

export const pageStyle = `${montserratFace}
:root { color-scheme: dark; --paper: #090a10; --card: #10121b; --raised: #171923; --line: #23253a; --line-strong: #303246; --ink: #e5e4ed; --ink-2: #929bb3; --ink-3: #5f6580; --accent: #b6a2ee; --accent-soft: rgba(182, 162, 238, 0.12); --on-accent: #15101f; --ok: #8dd0bd; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper) url("${stars}"); color: var(--ink); font: 15px/1.65 Montserrat, system-ui, sans-serif; }
main { max-width: 980px; margin: 0 auto; padding: 40px 28px 80px; display: grid; gap: 22px; }
h1 { margin: 0; font-size: 38px; line-height: 1.12; font-weight: 700; letter-spacing: -0.025em; }
h2 { margin: 8px 0 0; font-size: 12px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ink-2); }
h3 { margin: 14px 0 0; font-size: 20px; font-weight: 700; letter-spacing: -0.015em; }
h4 { margin: 0 0 10px; font-size: 16px; font-weight: 600; }
p { margin: 0; } a { color: var(--accent); } .muted { color: var(--ink-2); } .small { font-size: 13px; }
code { font: 13px ui-monospace, SFMono-Regular, Menlo, monospace; background: var(--raised); border: 1px solid var(--line); border-radius: 5px; padding: 1px 5px; }
ul, ol { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
blockquote { margin: 0; padding: 10px 14px; border-left: 2px solid var(--accent); background: var(--accent-soft); border-radius: 0 8px 8px 0; }
.eyebrow { font-size: 12px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--accent); }
.meta { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center; color: var(--ink-2); font-size: 13px; }
.stages { display: flex; flex-wrap: wrap; list-style: none; padding: 0; gap: 0; }
.stages li { display: flex; align-items: center; gap: 7px; color: var(--ink-3); }
.stages li + li::before { content: ""; width: 26px; height: 1px; margin: 0 10px; background: var(--line-strong); }
.stages .dot { width: 8px; height: 8px; border-radius: 50%; border: 1px solid var(--line-strong); }
.stages .is-done { color: var(--ink-2); } .stages .is-done .dot { background: var(--ink-2); border-color: var(--ink-2); }
.stages .is-current { color: var(--ink); font-weight: 600; } .stages .is-current .dot { background: var(--accent); border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.waiting { display: flex; gap: 10px; align-items: center; padding: 12px 16px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--card); }
.waiting::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: var(--accent); flex-shrink: 0; }
.tabs { display: flex; gap: 6px; border-bottom: 1px solid var(--line); padding-bottom: 8px; }
.tabs button, .copy { font: 500 13.5px Montserrat, system-ui, sans-serif; color: var(--ink-2); background: transparent; border: 1px solid transparent; border-radius: 8px; height: 34px; padding: 0 12px; cursor: pointer; }
.tabs button[aria-selected="true"] { color: var(--ink); background: var(--raised); font-weight: 600; }
.panel { display: grid; gap: 14px; padding: 24px 26px; background: rgba(16, 18, 27, 0.88); border: 1px solid var(--line); border-radius: 12px; }
.panel[hidden] { display: none; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid var(--line); }
th { color: var(--ink-2); font-weight: 600; font-size: 13px; } tr:last-child td { border-bottom: 0; }
.task { list-style: none; margin-left: -20px; display: flex; gap: 10px; } .check { width: 16px; height: 16px; margin-top: 4px; flex-shrink: 0; border: 1px solid var(--line-strong); border-radius: 4px; font-size: 11px; line-height: 14px; text-align: center; color: var(--on-accent); }
.task.is-done .check { background: var(--accent); border-color: var(--accent); } .task.is-done { color: var(--ink-2); }
.decision { padding: 16px; border: 1px solid var(--line-strong); border-radius: 12px; background: var(--raised); }
.decision-id { font-size: 11px; font-weight: 600; letter-spacing: 0.12em; color: var(--ink-3); }
.options { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; margin-bottom: 10px; }
.option { padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); display: grid; gap: 4px; }
.option.is-chosen { border-color: var(--accent); background: var(--accent-soft); }
.option-label { font-weight: 600; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.mark { font-size: 11px; font-weight: 600; color: var(--ink-2); padding: 1px 8px; border: 1px solid var(--line-strong); border-radius: 999px; }
.mark.is-chosen { color: var(--on-accent); background: var(--accent); border-color: var(--accent); }
.diagram { margin: 0; padding: 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); overflow-x: auto; }
.diagram pre { margin: 0; font: 12.5px/1.6 ui-monospace, Menlo, monospace; color: var(--ink-2); }
.files { list-style: none; padding: 0; gap: 0; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.files li { display: grid; grid-template-columns: minmax(0, 2fr) 90px minmax(0, 3fr); gap: 12px; padding: 10px 14px; border-bottom: 1px solid var(--line); background: var(--card); }
.files li:last-child { border-bottom: 0; }
.code { position: relative; } .code pre { margin: 0; padding: 14px 16px; overflow-x: auto; background: #0c0d14; border: 1px solid var(--line); border-radius: 10px; font: 13px/1.6 ui-monospace, Menlo, monospace; }
.code pre code { background: none; border: 0; padding: 0; } .code .copy { position: absolute; top: 6px; right: 6px; height: 28px; background: var(--raised); border-color: var(--line-strong); color: var(--ink); }
.footer { color: var(--ink-3); font-size: 12px; }
@media (max-width: 700px) { main { padding: 24px 16px 60px; } h1 { font-size: 30px; } .files li { grid-template-columns: 1fr; gap: 2px; } }
`;
