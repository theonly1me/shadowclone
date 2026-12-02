import type { Database } from "bun:sqlite";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { projectText } from "../content";
import type { BoardItem } from "../contextViews";
import { type Store, type Workspace, withWorkspace } from "../database";
import { notifyLead } from "../members";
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

function settledClaims(options: { readonly work: Workspace; readonly steps: readonly Step[] }): Claim[] {
  return liveClaims(options.work.db).filter((claim) => {
    const finished = options.steps.some((entry) => entry.done && entry.plan === claim.planFile && entry.step === claim.step);
    if (!finished) return true;
    options.work.db.query("DELETE FROM work.claims WHERE planFile=? AND step=?").run(claim.planFile, claim.step);
    notifyLead({ work: options.work, author: claim.session, text: `${agentLabel(options.work)(claim.session)} finished "${claim.step}".` });
    return false;
  });
}

export function settleBoard(options: Store & { readonly projectId: string }): void {
  withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) => work.db.transaction(() => settledClaims({ work, steps: planSteps(contextDirectory(options)) })).immediate(),
  });
}

const engineNames: Readonly<Record<string, string>> = { claude: "Claude Code", codex: "Codex", mcp: "IDE agent" };

export function agentLabel(work: Workspace): (session: string) => string {
  const seats = new Map(
    work.db
      .query<{ role: string; engine: string }, [string]>("SELECT role,engine FROM seats WHERE projectId=?")
      .all(work.projectId)
      .map((seat) => [seat.role, engineNames[seat.engine] ?? seat.engine]),
  );
  return (session) => {
    const engine = seats.get(session);
    return engine ? `${session} (${engine})` : session;
  };
}

function items(options: { readonly steps: readonly Step[]; readonly claims: readonly Claim[]; readonly label: (session: string) => string }): BoardItem[] {
  return options.steps.map((entry) => {
    const claim = entry.done ? undefined : options.claims.find((candidate) => candidate.planFile === entry.plan && candidate.step === entry.step);
    return { ...entry, claim: claim ? { session: options.label(claim.session), claimed: claim.claimed } : null };
  });
}

export function projectBoard(options: Store & { readonly projectId: string }): BoardItem[] {
  return withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) =>
      work.db
        .transaction(() => {
          const steps = planSteps(contextDirectory(options));
          return items({ steps, claims: settledClaims({ work, steps }), label: agentLabel(work) });
        })
        .immediate(),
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

type StepTarget = { readonly plan: string; readonly step: string };

export function claimIn(options: StepTarget & { readonly work: Workspace; readonly directory: string; readonly session: string }) {
  const { work } = options;
  const steps = planSteps(options.directory);
  const target = findStep({ steps, plan: options.plan, step: options.step });
  const holder = settledClaims({ work, steps }).find((claim) => claim.planFile === target.plan && claim.step === target.step);
  const session = projectText(options.session).slice(0, 120);
  const label = agentLabel(work);
  if (holder && holder.session !== session) return { claimed: false, plan: target.plan, step: target.step, by: label(holder.session) };
  work.db
    .query("INSERT OR REPLACE INTO work.claims(planFile,step,session,claimed) VALUES(?,?,?,?)")
    .run(target.plan, target.step, session, new Date().toISOString());
  if (!holder) notifyLead({ work, author: session, text: `${label(session)} took "${target.step}" in ${target.planTitle}.` });
  return { claimed: true, plan: target.plan, step: target.step, by: label(session) };
}

export function releaseIn(options: StepTarget & { readonly work: Workspace; readonly directory: string; readonly session?: string }) {
  const { work } = options;
  const target = findStep({ steps: planSteps(options.directory), plan: options.plan, step: options.step });
  const current = work.db
    .query<{ session: string }, [string, string]>("SELECT session FROM work.claims WHERE planFile=? AND step=?")
    .get(target.plan, target.step);
  if (current && options.session !== undefined && current.session !== options.session)
    throw new Error(`${agentLabel(work)(current.session)} holds "${target.step}". Only that agent or the owner can give it back.`);
  if (current) {
    work.db.query("DELETE FROM work.claims WHERE planFile=? AND step=?").run(target.plan, target.step);
    notifyLead({ work, author: current.session, text: `${agentLabel(work)(current.session)} gave back "${target.step}".` });
  }
  return { released: current !== null, plan: target.plan, step: target.step };
}

export function claimStep(options: Store & StepTarget & { readonly projectId: string; readonly session: string }) {
  return withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) => work.db.transaction(() => claimIn({ ...options, work, directory: contextDirectory(options) })).immediate(),
  });
}

export function releaseStep(options: Store & StepTarget & { readonly projectId: string }) {
  return withWorkspace({
    ...options,
    id: options.projectId,
    run: (work) => work.db.transaction(() => releaseIn({ ...options, work, directory: contextDirectory(options) })).immediate(),
  });
}
