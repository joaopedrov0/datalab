// Estação interativa: árvore de regressão e o efeito do critério (MSE ou MAE) diante de outliers.

import {
  generateSineDataset,
  trainRegressionTree,
  predictRegression,
  regressionErrors,
  SINE_DOMAIN
} from "../../../../../engine/regressionTree.js";

export const REGRESSION_MODELS = [
  { criterion: "squared_error", name: "Árvore MSE", color: "#4f46e5" },
  { criterion: "absolute_error", name: "Árvore MAE", color: "#059669" }
];

// Renderização local, usada enquanto o Observable Plot não carrega.
function localChart(el, { train, curves }) {
  const W = 760, H = 320, pad = 30;
  const values = train.map(p => p.y);
  const yMin = Math.min(-1.6, ...values), yMax = Math.max(1.6, ...values);
  const sx = x => pad + (x / SINE_DOMAIN[1]) * (W - 2 * pad);
  const sy = y => H - pad - ((y - yMin) / (yMax - yMin)) * (H - 2 * pad);

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Pontos de treino e previsões das duas árvores">
      <line x1="${pad}" y1="${sy(0)}" x2="${W - pad}" y2="${sy(0)}" stroke="rgba(148,163,184,0.4)" />
      ${train.map(p => `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${p.isOutlier ? 5 : 3}" fill="${p.isOutlier ? "#dc2626" : "#94a3b8"}" />`).join("")}
      ${REGRESSION_MODELS.map(model => {
        const rows = curves.filter(c => c.name === model.name);
        const path = rows.map((c, i) => `${i ? "L" : "M"} ${sx(c.x).toFixed(1)} ${sy(c.y).toFixed(1)}`).join(" ");
        return `<path d="${path}" fill="none" stroke="${model.color}" stroke-width="2" />`;
      }).join("")}
    </svg>
  `;
}

export function regressionStation() {
  return {
    id: "demo-regressao",
    title: "Árvore de Regressão: MSE e MAE",
    intro: `
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
        Para prever um número, cada folha devolve um único valor e a curva vira uma escada. No critério MSE a folha usa a <strong>média</strong>; no MAE, a <strong>mediana</strong>. Adicione outliers ao treino e compare os erros no teste.
      </p>
    `,
    stage: `
      <div id="regression-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div class="flex flex-wrap items-center gap-4 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
          <label class="flex items-center gap-2">
            <span class="text-slate-500">Profundidade máx.</span>
            <input id="reg-depth" type="range" min="1" max="8" value="3" class="w-32 accent-indigo-600">
            <span id="reg-depth-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">3</span>
          </label>
          <label class="flex items-center gap-2">
            <span class="text-slate-500">Outliers no treino</span>
            <input id="reg-outliers" type="range" min="0" max="12" step="4" value="0" class="w-32 accent-indigo-600">
            <span id="reg-outliers-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">0</span>
          </label>
          <span class="flex items-center gap-3 ml-auto text-slate-600 dark:text-slate-300">
            ${REGRESSION_MODELS.map(m => `<span class="flex items-center gap-1.5"><span class="w-3 h-0.5" style="background:${m.color}"></span>${m.name}</span>`).join("")}
            <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-red-600"></span>outlier</span>
          </span>
        </div>
        <div id="reg-chart" class="fit-svg"></div>
        <div id="reg-metrics" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs" aria-live="polite"></div>
      </div>
    `,
    setup(root, viz) {
      const $ = selector => root.querySelector(selector);
      let depth = 3;
      let outliers = 0;

      function render() {
        const { train, test } = generateSineDataset({ outliers });
        const trees = REGRESSION_MODELS.map(model => ({
          ...model,
          tree: trainRegressionTree(train, { maxDepth: depth, criterion: model.criterion })
        }));
        const curves = trees.flatMap(({ name, tree }) =>
          Array.from({ length: 401 }, (_, i) => {
            const x = (i / 400) * SINE_DOMAIN[1];
            return { x, y: predictRegression(tree, x), name };
          })
        );

        $("#reg-depth-val").textContent = String(depth);
        $("#reg-outliers-val").textContent = String(outliers);

        const chart = $("#reg-chart");
        if (viz.regressionChart) viz.regressionChart(chart, { train, curves, models: REGRESSION_MODELS });
        else localChart(chart, { train, curves });

        const results = trees.map(t => ({ ...t, errors: regressionErrors(t.tree, test) }));
        const bestOf = key => Math.min(...results.map(r => r.errors[key]));
        const cell = (result, key, label) => `
          <span class="${result.errors[key] === bestOf(key) ? "font-bold text-slate-900 dark:text-white" : "text-slate-500"}">${label} ${result.errors[key].toFixed(3)}</span>
        `;
        $("#reg-metrics").innerHTML = results.map(result => `
          <div class="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2 font-mono">
            <span class="font-sans font-semibold" style="color:${result.color}">${result.name} no teste</span>
            ${cell(result, "mse", "erro quadrático (MSE)")}
            ${cell(result, "mae", "erro absoluto (MAE)")}
          </div>
        `).join("");
      }

      $("#reg-depth").addEventListener("input", e => {
        depth = Number(e.target.value);
        render();
      });
      $("#reg-outliers").addEventListener("input", e => {
        outliers = Number(e.target.value);
        render();
      });

      return render;
    }
  };
}
