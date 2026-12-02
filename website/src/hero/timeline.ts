import { easeInOut, easeOut } from "./easing";

export type Timeline = {
  readonly seconds: number;
  readonly spin: number;
  readonly beat: number;
  readonly intro: (index: number) => number;
  readonly glow: (index: number) => number;
  readonly syncs: (index: number) => number;
};

const cardCount = 6;
const firstSync = 1.4;
const cycle = 1.25;
const travel = 0.6;
const glowSeconds = 1.5;

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function latestSync(options: { readonly seconds: number; readonly index: number }): number | null {
  const elapsed = options.seconds - firstSync;
  if (elapsed < 0) return null;
  let step = Math.floor(elapsed / cycle);
  while (step >= 0 && step % cardCount !== options.index) step -= 1;
  return step >= 0 ? step : null;
}

export function liveTimeline(seconds: number): Timeline {
  const sinceFirst = seconds - firstSync;
  const local = sinceFirst >= 0 ? sinceFirst % cycle : cycle;
  return {
    seconds,
    spin: seconds * 0.1,
    beat: sinceFirst >= 0 ? 1 - easeOut(clamp(local / 0.35)) : 0,
    intro: (index) => easeOut(clamp((seconds - 0.15 - index * 0.08) / 0.95)),
    glow: (index) => {
      const step = latestSync({ seconds: seconds - travel, index });
      if (step === null) return 0;
      const arrived = firstSync + step * cycle + travel;
      return 1 - easeOut(clamp((seconds - arrived) / glowSeconds));
    },
    syncs: (index) => {
      const step = latestSync({ seconds: seconds - travel, index });
      return step === null ? 0 : Math.floor(step / cardCount);
    },
  };
}

export function stillTimeline(): Timeline {
  return {
    seconds: 0,
    spin: 0.35,
    beat: 0,
    intro: () => 1,
    glow: (index) => (index === 0 ? 1 : 0),
    syncs: () => 0,
  };
}

export function pulseProgress(options: { readonly timeline: Timeline; readonly index: number }): number | null {
  const { seconds } = options.timeline;
  const step = latestSync({ seconds, index: options.index });
  if (step === null) return null;
  const local = seconds - (firstSync + step * cycle);
  return local < travel ? easeInOut(local / travel) : null;
}
