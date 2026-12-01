import { createRandom } from "./random.js";

const types = ["pair", "montserrat", "inter", "original"];
const storageKey = "shadowclone-prototype-look-9";

function starMarkup() {
  const random = createRandom(17);
  return Array.from({ length: 200 }, () => {
    const bright = random() < 0.06;
    const radius = bright ? 1.1 + random() * 0.4 : 0.35 + random() * 0.6;
    const style = `--brightness: ${(0.3 + random() * 0.7).toFixed(2)}; --twinkle: ${(4 + random() * 10).toFixed(1)}s; --delay: ${(-random() * 12).toFixed(1)}s`;
    return `<circle cx="${(random() * 1600).toFixed(1)}" cy="${(random() * 1000).toFixed(1)}" r="${radius.toFixed(2)}" style="${style}" />`;
  }).join("");
}

function readLook() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}");
    return { type: types.includes(saved.type) ? saved.type : "montserrat" };
  } catch {
    return { type: "montserrat" };
  }
}

function applyLook(look) {
  document.documentElement.dataset.type = look.type;
  window.localStorage.setItem(storageKey, JSON.stringify(look));
  document.querySelectorAll("[data-look]").forEach((button) => {
    const [key, value] = button.getAttribute("data-look").split(":");
    button.setAttribute("aria-pressed", String(look[key] === value));
  });
}

function pickerMarkup() {
  const row = (label, key, options) =>
    `<div class="picker-row"><span>${label}</span>${options.map(([value, name]) => `<button data-look="${key}:${value}">${name}</button>`).join("")}</div>`;
  return `
    <div class="picker" aria-label="Prototype look">
      ${row("Font", "type", [["montserrat", "Montserrat"], ["pair", "Montserrat + Inter"], ["original", "Original"]])}
    </div>`;
}

export function mountSky() {
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<svg class="sky" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${starMarkup()}</svg>`,
  );
  document.body.insertAdjacentHTML("beforeend", pickerMarkup());
  applyLook(readLook());
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("[data-look]");
    if (!button) return;
    const [key, value] = button.getAttribute("data-look").split(":");
    applyLook({ ...readLook(), [key]: value });
  });
}
