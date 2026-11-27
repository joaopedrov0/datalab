// Peças de interface compartilhadas pelas estações do capítulo de KDD (sem estado).

export const INDIGO = "#4f46e5";
export const AMBER = "#d97706";
export const GREEN = "#059669";
export const RED = "#dc2626";
export const GRAY = "#94a3b8";

export const num = (value, digits = 0) => value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const pct = (value, digits = 0) => `${num(value * 100, digits)}%`;
export const escapeHtml = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const intro = content => `<p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">${content}</p>`;

export const stage = (id, controls, body) => `
  <div id="${id}" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">${controls}</div>
    ${body}
  </div>
`;

export const chipGroup = (attribute, items, label) => `
  <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="${label}">
    <span class="text-slate-500">${label}</span>
    ${items.map(item => `<button type="button" ${attribute}="${item.id}" class="chip">${item.label}</button>`).join("")}
  </div>
`;

export const checkbox = (id, label) => `<label class="flex items-center gap-2 cursor-pointer"><input id="${id}" type="checkbox" class="accent-indigo-600"><span>${label}</span></label>`;

// Liga os botões uma única vez, em setup().
export function onChips(root, attribute, handler) {
  root.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.addEventListener("click", () => handler(button.getAttribute(attribute)));
  });
}

export function pressChips(root, attribute, isPressed) {
  root.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.setAttribute("aria-pressed", String(isPressed(button.getAttribute(attribute))));
  });
}

export const card = (title, value, detail = "") => `
  <div class="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs">
    <span class="block text-[11px] text-slate-500">${title}</span>
    <span class="block font-mono font-bold text-base text-slate-900 dark:text-white">${value}</span>
    ${detail ? `<span class="block text-[11px] text-slate-500">${detail}</span>` : ""}
  </div>
`;

export const note = content => `<p class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">${content}</p>`;

export const caption = content => `<span class="block text-[11px] text-slate-500">${content}</span>`;

export const table = (headers, rows, { title = "" } = {}) => `
  <table class="w-full text-[11px] text-left border-collapse">
    ${title ? `<caption class="text-left text-slate-500 pb-1">${title}</caption>` : ""}
    <thead><tr>${headers.map(h => `<th scope="col" class="py-1 pr-2 font-semibold text-slate-500 border-b border-slate-200 dark:border-slate-700">${h}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(cells => `<tr class="border-b border-slate-100 dark:border-slate-800">${cells.map(c => `<td class="py-0.5 pr-2 align-top">${c}</td>`).join("")}</tr>`).join("")}</tbody>
  </table>
`;

// Barras horizontais em HTML: o valor sempre aparece escrito.
export const barList = (items, { max, color = INDIGO, format = v => num(v) } = {}) => {
  const top = max ?? Math.max(...items.map(i => Math.abs(i.value)), 1e-9);
  return `<div class="space-y-1">${items.map(item => `
    <div class="grid grid-cols-[minmax(6rem,10rem)_1fr_auto] items-center gap-2 text-[11px] ${item.muted ? "opacity-50" : ""}">
      <span class="text-slate-600 dark:text-slate-300">${item.label}</span>
      <span class="h-2.5 rounded bg-slate-100 dark:bg-slate-800"><span class="block h-2.5 rounded" style="width:${Math.min(100, Math.abs(item.value) / top * 100).toFixed(1)}%;background:${item.color ?? color}"></span></span>
      <span class="font-mono text-right text-slate-800 dark:text-slate-100">${format(item.value)}</span>
    </div>`).join("")}</div>`;
};

export const scale = (min, max, from, to) => v => from + ((v - min) / (max - min || 1)) * (to - from);

export const svg = (width, height, label, body) => `<svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="${label}">${body}</svg>`;

export const text = (x, y, content, { anchor = "middle", size = 13, fill = GRAY, weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}">${content}</text>`;

// Boxplot horizontal: caixa dos quartis, mediana, hastes e pontos fora das cercas.
export function boxShape(box, x, y, height = 26, color = INDIGO) {
  const mid = y + height / 2;
  return `
    <line x1="${x(box.whiskerLow)}" x2="${x(box.q1)}" y1="${mid}" y2="${mid}" stroke="${color}" stroke-width="2" />
    <line x1="${x(box.q3)}" x2="${x(box.whiskerHigh)}" y1="${mid}" y2="${mid}" stroke="${color}" stroke-width="2" />
    ${[box.whiskerLow, box.whiskerHigh].map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="${y + 5}" y2="${y + height - 5}" stroke="${color}" stroke-width="2" />`).join("")}
    <rect x="${x(box.q1)}" y="${y}" width="${Math.max(1, x(box.q3) - x(box.q1))}" height="${height}" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="2" />
    <line x1="${x(box.median)}" x2="${x(box.median)}" y1="${y}" y2="${y + height}" stroke="${color}" stroke-width="4" />
    ${box.outliers.map(v => `<circle cx="${x(v)}" cy="${mid}" r="5" fill="none" stroke="${RED}" stroke-width="2" />`).join("")}
  `;
}
