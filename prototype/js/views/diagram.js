function node({ x, y, width, title, detail, isNew = false }) {
  return `
    <g class="node${isNew ? " is-new" : ""}" transform="translate(${x} ${y})">
      <rect width="${width}" height="60" rx="6" />
      <text x="14" y="26" class="node-title">${title}</text>
      <text x="14" y="45" class="node-detail">${detail}</text>
    </g>`;
}

function edge({ path, label, labelX, labelY, reject = false }) {
  return `
    <path class="edge${reject ? " reject" : ""}" d="${path}" marker-end="url(#arrow)" />
    <text class="edge-label" x="${labelX}" y="${labelY}">${label}</text>`;
}

export function flowDiagram() {
  return `
  <figure class="diagram">
    <svg viewBox="0 0 850 250" role="img" aria-label="A partner request passes the limiter, which counts it in Redis. Over the limit, the limiter returns 429.">
      <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" /></marker></defs>
      ${edge({ path: "M180 40 L326 40", label: "request and key", labelX: 253, labelY: 28 })}
      ${edge({ path: "M510 40 L656 40", label: "under 600 a minute", labelX: 583, labelY: 28 })}
      ${edge({ path: "M360 72 C330 150 160 150 100 76", label: "over the limit: 429 and Retry-After", labelX: 210, labelY: 160, reject: true })}
      ${edge({ path: "M450 72 L450 168", label: "count, 50 ms timeout", labelX: 530, labelY: 124 })}
      ${node({ x: 10, y: 10, width: 170, title: "Partner app", detail: "gym sync job" })}
      ${node({ x: 330, y: 10, width: 180, title: "Limiter", detail: "new in this plan", isNew: true })}
      ${node({ x: 660, y: 10, width: 180, title: "Partner routes", detail: "bookings, members" })}
      ${node({ x: 375, y: 170, width: 150, title: "Redis", detail: "one key per gym" })}
    </svg>
  </figure>`;
}
