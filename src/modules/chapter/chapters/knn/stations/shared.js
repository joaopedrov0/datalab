// Peças comuns às estações de KNN.

export const BLUE = "#4f46e5";
export const AMBER = "#d97706";
export const GREEN = "#059669";
export const GRAY = "#94a3b8";

export const num = (value, digits = 2) => value.toFixed(digits).replace(".", ",");
export const pct = (value, digits = 1) => `${num(value * 100, digits)}%`;

export const STAGE_CLASS = "p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4";
export const BAR_CLASS = "flex flex-wrap items-center gap-x-4 gap-y-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs";
export const PANEL_CLASS = "p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm";
export const BOX_CLASS = "rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950";

export const introText = text => `<p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">${text}</p>`;

// "name" vira o atributo data-knn-<name>; as opções são pares [valor, rótulo].
export const chips = (name, label, options) => `
  <div class="flex flex-wrap items-center gap-1" role="group" aria-label="${label}">
    <span class="text-slate-500 mr-1">${label}</span>
    ${options.map(([value, text]) => `<button type="button" data-knn-${name}="${value}" class="chip">${text}</button>`).join("")}
  </div>
`;

export const slider = (id, label, min, max, step, value) => `
  <label class="inline-flex items-center gap-2">
    <span class="text-slate-500">${label}</span>
    <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" class="w-24 accent-indigo-600">
    <output id="${id}-out" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 w-10"></output>
  </label>
`;

export function bindChips(root, name, onPick) {
  root.querySelectorAll(`[data-knn-${name}]`).forEach(button => {
    button.addEventListener("click", () => onPick(button.getAttribute(`data-knn-${name}`)));
  });
}

export function pressChips(root, name, current) {
  root.querySelectorAll(`[data-knn-${name}]`).forEach(button => {
    button.setAttribute("aria-pressed", String(button.getAttribute(`data-knn-${name}`) === String(current)));
  });
}

// Marcador SVG: círculo para a primeira classe, quadrado para a segunda (não depende só da cor).
export const mark = (x, y, second, size = 7) => second
  ? `<rect x="${x - size * 0.9}" y="${y - size * 0.9}" width="${size * 1.8}" height="${size * 1.8}" fill="${AMBER}" />`
  : `<circle cx="${x}" cy="${y}" r="${size}" fill="${BLUE}" />`;

export const svgText = (x, y, text, { color = "#64748b", size = 12, anchor = "middle", weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${text}</text>`;

// Mesmos marcadores no canvas.
export function drawMark(ctx, x, y, second, size = 5) {
  ctx.fillStyle = second ? AMBER : BLUE;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.4;
  if (second) {
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
    ctx.strokeRect(x - size, y - size, size * 2, size * 2);
    return;
  }
  ctx.beginPath();
  ctx.arc(x, y, size + 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
