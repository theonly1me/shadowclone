import { createRandom, seedFromText } from "../random.js";

export function constellation({ name, starCount }) {
  const random = createRandom(seedFromText(name));
  const stars = Array.from({ length: starCount }, (unused, index) => ({
    x: 14 + (index / Math.max(starCount - 1, 1)) * 272 + (random() - 0.5) * 30,
    y: 10 + random() * 36,
    radius: index === starCount - 1 ? 2.6 : 1.4 + random() * 0.8,
  }));
  const lines = stars.slice(1).map((star, index) => `<line x1="${stars[index].x.toFixed(1)}" y1="${stars[index].y.toFixed(1)}" x2="${star.x.toFixed(1)}" y2="${star.y.toFixed(1)}" />`);
  const dots = stars.map((star, index) => `<circle${index === starCount - 1 ? ' class="is-lead"' : ""} cx="${star.x.toFixed(1)}" cy="${star.y.toFixed(1)}" r="${star.radius.toFixed(1)}" />`);
  return `<svg class="constellation" viewBox="0 0 300 56" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${lines.join("")}${dots.join("")}</svg>`;
}
