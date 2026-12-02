import type { Database } from "bun:sqlite";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { projectText } from "../content";
import type { BoardItem } from "../contextViews";
import { type Store, withWorkspace } from "../database";
import { listContextFiles } from "./files";
import { contextDirectory } from "./store";

const claimHours = 24;
const taskLine = /^\s*[-*] \[( |x|X)\] (.+?)\s*$/;

type Step = { readonly plan: string; readonly planTitle: string; readonly step: string; readonly done: boolean };
type Claim = { readonly planFile: string; readonly step: string; readonly session: string; readonly claimed: string };

function planSteps(directory: string): Step[] {
  if (!existsSync(directory)) return [];
  return listContextFiles(directory)
    .filter((file) => file.startsWith("plans/") && file.endsWith(".md"))
    .flatMap((plan) => {
      const text = readFileSync(path.join(directory, plan), "utf8");
      const planTitle = /^title:\s*(.+)$/m.exec(text)?.[1]?.trim() ?? path.basename(plan, ".md");
      return text.split("\n").flatMap((line) => {
        const match = taskLine.exec(line);
        return match ? [{ plan, planTitle, step: match[2] ?? "", done: (match[1] ?? " ").trim() !== "" }] : [];
      });
    });
}

function liveClaims(db: Database): Claim[] {
  const cutoff = new Date(Date.now() - claimHours * 3_600_000).toISOString();
  db.query("DELETE FROM work.claims WHERE claimed < ?").run(cutoff);
  return db.query<Claim, []>("SELECT * FROM work.claims").all();
}

function items(options: { readonly steps: readonly Step[]; readonly claims: readonly Claim[] }): BoardItem[] {
  return options.steps.map((entry) => {
    const claim = entry.done ? undefined : options.claims.find((candidate) => candidate.planFile === entry.plan && candidate.step === entry.step);
    return { ...entry, claim: claim ? { session: claim.session, claimed: claim.claimed } : null };
  });
}

export function projectBoard(options: Store & { readonly projectId: string }): BoardItem[] {
  return withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) => items({ steps: planSteps(contextDirectory(options)), claims: liveClaims(work.db) }),
  });
}

function findStep(options: { readonly steps: readonly Step[]; readonly plan: string; readonly step: string }): Step {
  const open = options.steps.filter((entry) => !entry.done && (options.plan === "" || entry.plan === options.plan || entry.planTitle === options.plan));
  const exact = open.filter((entry) => entry.step === options.step);
  const matches = exact.length ? exact : open.filter((entry) => entry.step.toLowerCase().startsWith(options.step.toLowerCase()));
  const [only, ...others] = matches;
  if (!only) throw new Error(`No open step starts with "${options.step}". Run shadowclone project board to see the open steps.`);
  if (others.length) throw new Error(`"${options.step}" matches ${matches.length} open steps. Give more of the step text.`);
  return only;
}

export function claimStep(
  options: Store & { readonly projectId: string; readonly plan: string; readonly step: string; readonly session: string },
) {
  return withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) =>
      work.db
        .transaction(() => {
          const target = findStep({ steps: planSteps(contextDirectory(options)), plan: options.plan, step: options.step });
          const holder = liveClaims(work.db).find((claim) => claim.planFile === target.plan && claim.step === target.step);
          const session = projectText(options.session).slice(0, 120);
          if (holder && holder.session !== session) return { claimed: false, plan: target.plan, step: target.step, by: holder.session };
          work.db
            .query("INSERT OR REPLACE INTO work.claims(planFile,step,session,claimed) VALUES(?,?,?,?)")
            .run(target.plan, target.step, session, new Date().toISOString());
          return { claimed: true, plan: target.plan, step: target.step, by: session };
        })
        .immediate(),
  });
}

export function releaseStep(options: Store & { readonly projectId: string; readonly plan: string; readonly step: string }) {
  return withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) => {
      const target = findStep({ steps: planSteps(contextDirectory(options)), plan: options.plan, step: options.step });
      const deleted = work.db.query("DELETE FROM work.claims WHERE planFile=? AND step=?").run(target.plan, target.step);
      return { released: deleted.changes > 0, plan: target.plan, step: target.step };
    },
  });
}
