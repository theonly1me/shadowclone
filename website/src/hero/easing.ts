export type Easing = (progress: number) => number;

function bezierPoint(options: { readonly time: number; readonly first: number; readonly second: number }): number {
  const { time, first, second } = options;
  const inverse = 1 - time;
  return 3 * inverse * inverse * time * first + 3 * inverse * time * time * second + time * time * time;
}

function bezierSlope(options: { readonly time: number; readonly first: number; readonly second: number }): number {
  const { time, first, second } = options;
  const inverse = 1 - time;
  return 3 * inverse * inverse * first + 6 * inverse * time * (second - first) + 3 * time * time * (1 - second);
}

export function cubicBezier(options: { readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number }): Easing {
  return (progress) => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    let time = progress;
    for (let step = 0; step < 8; step += 1) {
      const error = bezierPoint({ time, first: options.x1, second: options.x2 }) - progress;
      const slope = bezierSlope({ time, first: options.x1, second: options.x2 });
      if (Math.abs(error) < 1e-5 || slope === 0) break;
      time -= error / slope;
    }
    return bezierPoint({ time, first: options.y1, second: options.y2 });
  };
}

export const easeOut = cubicBezier({ x1: 0.23, y1: 1, x2: 0.32, y2: 1 });
export const easeInOut = cubicBezier({ x1: 0.77, y1: 0, x2: 0.175, y2: 1 });

export function damp(options: { readonly current: number; readonly target: number; readonly rate: number; readonly seconds: number }): number {
  return options.target + (options.current - options.target) * Math.exp(-options.rate * options.seconds);
}
