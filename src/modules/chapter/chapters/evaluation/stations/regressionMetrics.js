// Estação: MAE, RMSE e R² de modelos e estimativas simples, com teste nos meses finais.

import { compareDeliveryModels, DELIVERY_MODELS, DELIVERY_SPLIT_MONTH } from "../../../../../engine/modelEvaluation.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, INDIGO, RED, intro, chipGroup, onChips, syncChips, svg, axes, text, fmt } from "../ui.js";

export const ACCIDENT_MINUTES = [0, 30, 60];

export function regressionMetricsStation() {
  return {
    id: "demo-eval-metricas-regressao",
    title: "MAE, RMSE e R² contra o simples",
    intro: intro(
      "Um aplicativo quer prever o tempo total de uma entrega. No pedido ele conhece a rota (minutos de trajeto no mapa) e o número de itens; o preparo só é conhecido depois. Antes de elogiar um modelo, veja se ele vence uma estimativa simples."
    ),
    stage: `
      <div id="eval-regmetrics-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Gráfico de", "data-eval-delivery", DELIVERY_MODELS.map(m => [m.id, m.short]))}
          ${chipGroup("Imprevisto em 1 entrega do teste", "data-eval-accident", ACCIDENT_MINUTES.map(v => [String(v), v ? `+${v} min` : "nenhum"]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-5">
            <span id="eval-regmetrics-caption" class="text-xs text-slate-500"></span>
            <div id="eval-regmetrics-chart" class="fit-svg"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-7 space-y-2">
            <div id="eval-regmetrics-table" class="overflow-x-auto" aria-live="polite"></div>
            <div id="eval-regmetrics-note" class="${BOX_CLASS} text-xs" aria-live="polite"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let modelId = "linear";
      let accident = 0;

      function render() {
        const { train, test, results, accidentIndex } = compareDeliveryModels({ accident });
        const chosen = results.find(r => r.id === modelId) || results[0];
        syncChips(root, "data-eval-delivery", value => value === chosen.id);
        syncChips(root, "data-eval-accident", value => Number(value) === accident);

        const top = 120;
        const { sx, sy, body } = axes({
          width: 400, height: 340, x: [0, top], y: [0, top], xTicks: [0, 30, 60, 90, 120], yTicks: [0, 30, 60, 90, 120],
          xLabel: "previsto (min)", yLabel: "real (min)"
        });
        const clip = v => Math.max(0, Math.min(top, v));
        $("#eval-regmetrics-caption").textContent = `${chosen.name}: quanto mais longe da diagonal, maior o erro.`;
        $("#eval-regmetrics-chart").innerHTML = svg(400, 340, `Tempo real contra tempo previsto: ${chosen.name}`, `
          ${body}
          <line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(top)}" y2="${sy(top)}" stroke="#64748b" stroke-dasharray="5 4" />
          ${test.map((row, i) => {
            const odd = accident > 0 && i === accidentIndex;
            const x = sx(clip(chosen.predictions[i]));
            const y = sy(clip(row.total));
            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${odd ? 7 : 3.5}" fill="${odd ? RED : INDIGO}" fill-opacity="${odd ? 1 : 0.7}" />${odd ? text(x, y - 11, "imprevisto", { fill: RED, weight: 700 }) : ""}`;
          }).join("")}
        `);

        const best = key => (key === "r2" ? Math.max : Math.min)(...results.map(r => r[key]));
        const cell = (r, key, digits) => `<td class="px-2 py-1 text-right font-mono ${r[key] === best(key) ? "font-bold underline" : ""}">${fmt(r[key], digits)}</td>`;
        $("#eval-regmetrics-table").innerHTML = `
          <table class="w-full text-xs border-collapse">
            <caption class="text-left text-slate-500 pb-1">Treino: meses 1 a ${DELIVERY_SPLIT_MONTH - 1} (${train.length} entregas). Teste: meses ${DELIVERY_SPLIT_MONTH} a 12 (${test.length}). Melhor de cada coluna sublinhado.</caption>
            <thead><tr class="text-slate-500 border-b border-slate-300 dark:border-slate-700">
              <th class="px-2 py-1 text-left">Quem prevê</th><th class="px-2 py-1 text-right">MAE (min)</th><th class="px-2 py-1 text-right">RMSE (min)</th><th class="px-2 py-1 text-right">R²</th>
            </tr></thead>
            <tbody>${results.map(r => `
              <tr class="border-b border-slate-200 dark:border-slate-800 ${r.id === chosen.id ? "bg-indigo-50 dark:bg-indigo-900/30" : ""}">
                <th class="px-2 py-1 text-left font-medium">${r.name}<span class="ml-1 text-[10px] font-normal text-slate-500">${r.naive ? "estimativa simples" : "modelo"}</span></th>
                ${cell(r, "mae", 2)}${cell(r, "rmse", 2)}${cell(r, "r2", 3)}
              </tr>`).join("")}
            </tbody>
          </table>
        `;
        $("#eval-regmetrics-note").innerHTML = `
          <strong>Como ler "${chosen.name}":</strong> MAE de ${fmt(chosen.mae, 2)} quer dizer que a distância média entre previsto e real é de ${fmt(chosen.mae, 2)} minutos.
          O RMSE eleva os erros ao quadrado antes da média, por isso pesa mais os grandes. R² de ${fmt(chosen.r2, 3)} compara o erro quadrático com o de prever a média das próprias entregas do teste${chosen.r2 < 0 ? "; negativo quer dizer erro maior que o dessa média" : ""}.
          ${accident ? `<span class="block mt-1">Uma única entrega com ${accident} minutos extras mudou as três colunas. Alterne para "nenhum" e compare quanto cada uma se moveu.</span>` : ""}
        `;
      }

      onChips(root, "data-eval-delivery", value => {
        modelId = value;
        render();
      });
      onChips(root, "data-eval-accident", value => {
        accident = Number(value) || 0;
        render();
      });

      return render;
    }
  };
}
