import { liveTimeline, stillTimeline } from "./timeline";

function webglAvailable(): boolean {
  const probe = document.createElement("canvas");
  return Boolean(probe.getContext("webgl2") ?? probe.getContext("webgl"));
}

async function fontsReady(): Promise<void> {
  await Promise.all([document.fonts.load("400 64px Anton"), document.fonts.load("600 26px 'IBM Plex Mono'")]).catch(() => []);
}

export async function mountHero(): Promise<void> {
  const stage = document.querySelector<HTMLElement>("[data-hero-stage]");
  const canvas = stage?.querySelector("canvas");
  if (!stage || !(canvas instanceof HTMLCanvasElement) || !webglAvailable()) return;
  await fontsReady();
  const { createHeroScene } = await import("./scene");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const narrow = window.innerWidth < 700;
  const scene = createHeroScene({ canvas, pixelRatio: Math.min(window.devicePixelRatio, narrow ? 1.5 : 2) });
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let visible = true;
  let frame = 0;
  let last = performance.now();
  let clock = 0;
  const size = () => scene.resize({ width: stage.clientWidth, height: stage.clientHeight });
  new ResizeObserver(size).observe(stage);
  size();
  stage.dataset.ready = "true";
  if (reduced) {
    scene.render({ timeline: stillTimeline(), pointerX: 0, pointerY: 0 });
    new ResizeObserver(() => scene.render({ timeline: stillTimeline(), pointerX: 0, pointerY: 0 })).observe(stage);
    return;
  }
  if (fine)
    window.addEventListener("pointermove", (event) => {
      pointer.targetX = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.targetY = (event.clientY / window.innerHeight) * 2 - 1;
    });
  const tick = (now: number) => {
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += seconds;
    const ease = 1 - Math.exp(-5 * seconds);
    pointer.x += (pointer.targetX - pointer.x) * ease;
    pointer.y += (pointer.targetY - pointer.y) * ease;
    scene.render({ timeline: liveTimeline(clock), pointerX: pointer.x, pointerY: pointer.y });
    frame = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
  };
  const resume = () => {
    if (frame || !visible || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    resume();
  }).observe(stage);
  document.addEventListener("visibilitychange", resume);
  resume();
}
