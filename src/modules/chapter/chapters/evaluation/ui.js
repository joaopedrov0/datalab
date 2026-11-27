// Peças de interface compartilhadas pelas estações de Avaliação de Modelos.

export const STAGE_CLASS = "p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4";
export const BAR_CLASS = "flex flex-wrap items-center gap-x-4 gap-y-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs";
export const BOX_CLASS = "p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50";

export const INDIGO = "#4f46e5";
export const AMBER = "#d97706";
export const GREEN = "#059669";
export const GRAY = "#94a3b8";
export const RED = "#dc2626";

export const fmt = (value, digits = 2) => value.toFixed(digits).replace(".", ",");
export const pct = (value, digits = 1) => `${fmt(value * 100, digits)}%`;

export const intro = text => `<p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">${text}</p>`;

export function chipGroup(label, attribute, options) {
  return `
    <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="${label}">
      <span class="text-slate-500">${label}</span>
      ${options.map(([value, caption]) => `<button type="button" ${attribute}="${value}" class="chip" aria-pressed="false">${caption}</button>`).join("")}
    </div>
  `;
}

// Liga os botões uma única vez (no setup); o handler recebe o valor do atributo.
export function onChips(root, attribute, handler) {
  root.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.addEventListener("click", () => handler(button.getAttribute(attribute)));
  });
}

export function syncChips(root, attribute, isPressed) {
  root.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.setAttribute("aria-pressed", String(isPressed(button.getAttribute(attribute))));
  });
}

export function slider(id, label, min, max, step, value) {
  return `
    <label class="flex items-center gap-2">
      <span class="text-slate-500">${label}</span>
      <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" class="w-28 sm:w-36 accent-indigo-600">
      <span id="${id}-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 min-w-[2.5rem]"></span>
    </label>
  `;
}

export const card = (title, value, detail = "") => `
  <div class="${BOX_CLASS}">
    <span class="block text-slate-500">${title}</span>
    <span class="block font-mono font-bold text-base text-slate-900 dark:text-white">${value}</span>
    ${detail ? `<span class="block text-[11px] text-slate-500">${detail}</span>` : ""}
  </div>
`;

export const scale = (d0, d1, r0, r1) => value => r0 + ((value - d0) / (d1 - d0)) * (r1 - r0);

export const svg = (width, height, label, body) => `
  <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block text-slate-500" role="img" aria-label="${label}">${body}</svg>
`;

export const text = (x, y, content, { anchor = "middle", size = 12, fill = "currentColor", weight = 400 } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="${size}" fill="${fill}" font-weight="${weight}">${content}</text>`;

export const path = (points, color, { dash = "", width = 2.2 } = {}) =>
  `<path d="${points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""} />`;

// Eixos com marcas; devolve o desenho e as duas escalas.
export function axes({ width, height, x, y, xTicks, yTicks, xLabel = "", yLabel = "", xFormat = String, yFormat = String, left = 44, right = 14, top = 18, bottom = 36 }) {
  const sx = scale(x[0], x[1], left, width - right);
  const sy = scale(y[0], y[1], height - bottom, top);
  const body = [
    ...yTicks.map(t => `<line x1="${left}" x2="${width - right}" y1="${sy(t).toFixed(1)}" y2="${sy(t).toFixed(1)}" stroke="rgba(148,163,184,0.25)" />${text(left - 6, sy(t) + 4, yFormat(t), { anchor: "end", size: 11 })}`),
    ...xTicks.map(t => text(sx(t), height - bottom + 15, xFormat(t), { size: 11 })),
    `<line x1="${left}" x2="${width - right}" y1="${height - bottom}" y2="${height - bottom}" stroke="${GRAY}" />`,
    xLabel ? text((left + width - right) / 2, height - 4, xLabel) : "",
    yLabel ? text(4, 11, yLabel, { anchor: "start" }) : ""
  ].join("");
  return { sx, sy, body };
}
