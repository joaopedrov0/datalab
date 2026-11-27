// Peças de interface compartilhadas pelas estações da Floresta Aleatória.

export const INDIGO = "#4f46e5";
export const AMBER = "#d97706";
export const GREEN = "#059669";
export const GRAY = "#94a3b8";

export const STAGE_CLASS = "p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4";
export const BAR_CLASS = "flex flex-wrap items-center gap-x-4 gap-y-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs";
export const BOX_CLASS = "rounded-lg border border-slate-200 dark:border-slate-800";
export const BUTTON_CLASS = "px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold";

export const intro = text => `<p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">${text}</p>`;

export const decimal = (value, digits = 2) => value.toFixed(digits).replace(".", ",");
export const percent = (value, digits = 1) => `${decimal(value * 100, digits)}%`;

// options: [[valor, rótulo]]
export function chips(attr, label, options) {
  return `
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="${label}">
      <span class="text-slate-500 mr-1">${label}</span>
      ${options.map(([value, text]) => `<button type="button" data-${attr}="${value}" class="chip">${text}</button>`).join("")}
    </div>
  `;
}

export function bindChips(root, attr, onPick) {
  root.querySelectorAll(`[data-${attr}]`).forEach(button => {
    button.addEventListener("click", () => onPick(button.getAttribute(`data-${attr}`)));
  });
}

export function pressChips(root, attr, current) {
  root.querySelectorAll(`[data-${attr}]`).forEach(button => {
    button.setAttribute("aria-pressed", String(button.getAttribute(`data-${attr}`) === String(current)));
  });
}

export const metric = (label, value, note = "") => `
  <div class="p-2 ${BOX_CLASS} bg-slate-50 dark:bg-slate-800/50 text-center">
    <span class="block text-[10px] uppercase tracking-wider text-slate-400">${label}</span>
    <span class="block font-mono font-bold text-sm text-slate-900 dark:text-white">${value}</span>
    ${note ? `<span class="block text-[10px] text-slate-500">${note}</span>` : ""}
  </div>
`;

// Gráfico de linhas simples. series: [{ name, color, dash, values: [[x, y]] }]
export function lineChart({ series, xDomain, yDomain, xTicks, yTicks, xLabel, formatY = String, markerX = null, width = 560, height = 300, title }) {
  const left = 46;
  const right = 14;
  const top = 12 + 16 * Math.ceil(series.length / 2);
  const bottom = 36;
  const x = v => left + ((v - xDomain[0]) / (xDomain[1] - xDomain[0] || 1)) * (width - left - right);
  const y = v => height - bottom - ((v - yDomain[0]) / (yDomain[1] - yDomain[0] || 1)) * (height - top - bottom);
  const clampY = v => Math.max(yDomain[0], Math.min(yDomain[1], v));
  const path = values => values.map(([a, b], i) => `${i ? "L" : "M"}${x(a).toFixed(1)} ${y(clampY(b)).toFixed(1)}`).join(" ");
  return `
    <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="${title}">
      ${yTicks.map(t => `<line x1="${left}" y1="${y(t)}" x2="${width - right}" y2="${y(t)}" stroke="rgba(148,163,184,0.3)" /><text x="${left - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="${GRAY}">${formatY(t)}</text>`).join("")}
      ${xTicks.map(t => `<text x="${x(t)}" y="${height - bottom + 16}" text-anchor="middle" font-size="11" fill="${GRAY}">${t}</text>`).join("")}
      <text x="${(left + width - right) / 2}" y="${height - 5}" text-anchor="middle" font-size="11" fill="${GRAY}">${xLabel}</text>
      ${markerX === null ? "" : `<line x1="${x(markerX)}" y1="${top}" x2="${x(markerX)}" y2="${height - bottom}" stroke="${GREEN}" stroke-dasharray="4 3" />`}
      ${series.map(s => `<path d="${path(s.values)}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-dasharray="${s.dash || ""}" />`).join("")}
      ${series.map((s, i) => {
        const lx = left + (i % 2) * 260;
        const ly = 14 + 16 * Math.floor(i / 2);
        return `<line x1="${lx}" y1="${ly - 4}" x2="${lx + 26}" y2="${ly - 4}" stroke="${s.color}" stroke-width="2.5" stroke-dasharray="${s.dash || ""}" /><text x="${lx + 32}" y="${ly}" font-size="11.5" fill="${GRAY}">${s.name}</text>`;
      }).join("")}
    </svg>
  `;
}

// Desenha os primeiros níveis de uma árvore, como um plot_tree com max_depth.
export function treeDiagram(tree, { features, classNames, maxDepth = 2, path = new Set() }) {
  const width = 600;
  const rowHeight = 82;
  const height = rowHeight * maxDepth + 62;
  const parts = [];
  const lines = [];

  function place(node, depth, from, to) {
    const cx = (from + to) / 2;
    const cy = 30 + depth * rowHeight;
    const boxWidth = Math.min(142, to - from - 6);
    const onPath = path.has(node.id);
    const rule = node.isLeaf
      ? `folha: classe ${node.prediction}`
      : `${features[node.feature].short} ≤ ${decimal(node.threshold, features[node.feature].digits)}`;
    const detail = !node.isLeaf && depth === maxDepth ? "continua abaixo" : `[${node.counts.join(", ")}]`;
    const fill = node.prediction === 0 ? "#eef2ff" : "#fef3c7";
    parts.push(`
      <rect x="${cx - boxWidth / 2}" y="${cy - 24}" width="${boxWidth}" height="50" rx="7" fill="${fill}" stroke="${onPath ? INDIGO : GRAY}" stroke-width="${onPath ? 3.5 : 1.2}" />
      <text x="${cx}" y="${cy - 9}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">${rule}</text>
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="10.5" fill="#334155">n = ${node.n} · ${detail}</text>
      <text x="${cx}" y="${cy + 19}" text-anchor="middle" font-size="10.5" fill="#334155">${node.isLeaf ? classNames[node.prediction] : `maioria: classe ${node.prediction}`}</text>
    `);
    if (node.isLeaf || depth >= maxDepth) return;
    [[node.left, from, cx, "sim"], [node.right, cx, to, "não"]].forEach(([child, a, b, text]) => {
      const childX = (a + b) / 2;
      const childY = cy + rowHeight;
      const active = path.has(child.id);
      lines.push(`<line x1="${cx}" y1="${cy + 26}" x2="${childX}" y2="${childY - 24}" stroke="${active ? INDIGO : GRAY}" stroke-width="${active ? 3 : 1.2}" /><text x="${(cx + childX) / 2}" y="${cy + 40}" text-anchor="middle" font-size="11" fill="${GRAY}">${text}</text>`);
      place(child, depth + 1, a, b);
    });
  }

  place(tree, 0, 0, width);
  return `<svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="Primeiros níveis da árvore escolhida">${lines.join("")}${parts.join("")}</svg>`;
}

export const SHORT_PUMP_FEATURES = [
  { short: "vibração", digits: 2 },
  { short: "temperat.", digits: 2 },
  { short: "pressão", digits: 2 },
  { short: "horas", digits: 0 },
  { short: "nº série", digits: 0 },
  { short: "turno", digits: 1 }
];
