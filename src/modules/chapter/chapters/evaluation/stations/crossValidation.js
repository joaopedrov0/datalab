// Estação: as partes da validação cruzada e quanto a estimativa varia entre sorteios.

import { generateCloud, crossValidate, repeatedEstimates, standardDeviation, mean } from "../../../../../engine/modelEvaluation.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, INDIGO, AMBER, intro, chipGroup, onChips, syncChips, svg, scale, text, fmt, pct } from "../ui.js";

export const FOLD_OPTIONS = [3, 5, 10];
export const CV_DEPTHS = [2, 3, 5];
export const CV_DATA = { seed: 1, count: 80 };
export const CV_REPEATS = 20;

function foldRows(result) {
  const k = result.scores.length;
  return result.scores.map((score, i) => `
    <div class="flex items-center gap-1 text-[11px]" style="line-height:1.1rem">
      <span class="w-16 text-slate-500">Rodada ${i + 1}</span>
      ${Array.from({ length: k }, (_, j) => `
        <span class="flex-1 text-center rounded border ${j === i ? "font-bold" : "text-slate-500"}" style="border-color:${j === i ? AMBER : "rgba(148,163,184,0.45)"};background:${j === i ? "rgba(217,119,6,0.22)" : "rgba(79,70,229,0.08)"}">${j === i ? "V" : "T"}</span>`).join("")}
      <span class="w-14 text-right font-mono">${pct(score)}</span>
    </div>
  `).join("");
}

function stripSvg(estimates, folds) {
  const W = 480, H = 220, left = 24, right = 24;
  const sx = scale(0, 1, left, W - right);
  const rows = [
    { name: `Divisão única (1/${folds} das linhas para medir)`, values: estimates.holdout, color: AMBER, y: 70 },
    { name: `Média da validação cruzada (k = ${folds})`, values: estimates.crossValidation, color: INDIGO, y: 160 }
  ];
  return svg(W, H, "Estimativas de acurácia em vários sorteios", `
    ${rows.map(row => {
      // Pontos com o mesmo valor são empilhados.
      const stacked = new Map();
      return `
        ${text(left, row.y - 52, row.name, { anchor: "start", fill: row.color, weight: 700 })}
        <line x1="${sx(Math.min(...row.values))}" x2="${sx(Math.max(...row.values))}" y1="${row.y + 12}" y2="${row.y + 12}" stroke="${row.color}" stroke-width="3" />
        ${row.values.map(value => {
          const key = value.toFixed(3);
          const level = stacked.get(key) || 0;
          stacked.set(key, level + 1);
          return `<circle cx="${sx(value).toFixed(1)}" cy="${row.y + 3 - level * 6}" r="3.5" fill="${row.color}" fill-opacity="0.8" />`;
        }).join("")}`;
    }).join("")}
    ${[0, 0.25, 0.5, 0.75, 1].map(t => `<line x1="${sx(t)}" x2="${sx(t)}" y1="${H - 24}" y2="${H - 19}" stroke="#94a3b8" />${text(sx(t), H - 6, pct(t, 0), { size: 11 })}`).join("")}
    <line x1="${left}" x2="${W - right}" y1="${H - 24}" y2="${H - 24}" stroke="#94a3b8" />
  `);
}

export function crossValidationStation() {
  return {
    id: "demo-eval-validacao-cruzada",
    title: "Validação cruzada e a sorte da divisão",
    intro: intro(
      "Com poucos exemplos, a nota de uma única divisão depende de quais linhas caíram fora do treino. A validação cruzada repete a medida em k partes, e cada linha valida exatamente uma vez. Aqui o modelo é uma árvore de decisão."
    ),
    stage: `
      <div id="eval-cv-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Partes (k)", "data-eval-folds", FOLD_OPTIONS.map(v => [String(v), String(v)]))}
          ${chipGroup("Profundidade", "data-eval-cv-depth", CV_DEPTHS.map(v => [String(v), String(v)]))}
          <button type="button" id="eval-cv-shuffle" class="chip" aria-pressed="false">Sortear outras partes</button>
          <span id="eval-cv-seed" class="font-mono text-slate-500"></span>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-6 space-y-1">
            <span class="text-xs text-slate-500">T: parte usada no treino. V: parte usada na validação. À direita, a acurácia da rodada.</span>
            <div id="eval-cv-folds" class="space-y-0.5" aria-live="polite"></div>
            <div id="eval-cv-summary" class="${BOX_CLASS} text-xs" aria-live="polite"></div>
          </div>
          <div class="fit-col lg:col-span-6 space-y-2">
            <span class="text-xs text-slate-500">Mesmos ${CV_DATA.count} exemplos, ${CV_REPEATS} sorteios: cada ponto é uma estimativa; a barra vai da menor à maior.</span>
            <div id="eval-cv-strip" class="fit-svg"></div>
            <div id="eval-cv-spread" class="${BOX_CLASS} text-xs" aria-live="polite"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const rows = generateCloud(CV_DATA.seed, CV_DATA.count);
      const cache = new Map();
      let folds = 5;
      let depth = 3;
      let seed = 1;

      function render() {
        syncChips(root, "data-eval-folds", value => Number(value) === folds);
        syncChips(root, "data-eval-cv-depth", value => Number(value) === depth);

        const result = crossValidate(rows, { folds, seed, depth });
        const sizes = result.splits.map(s => s.validation.length);
        const smallest = Math.min(...sizes);
        const largest = Math.max(...sizes);
        $("#eval-cv-seed").textContent = `sorteio ${seed}`;
        $("#eval-cv-folds").innerHTML = foldRows(result);
        $("#eval-cv-summary").innerHTML = `<strong>Média ${pct(result.mean)}</strong>; desvio-padrão entre rodadas: ${fmt(result.std * 100, 1)} p.p. (pontos percentuais). As rodadas vão de ${pct(Math.min(...result.scores))} a ${pct(Math.max(...result.scores))}, cada uma medida em ${smallest === largest ? smallest : `${smallest} ou ${largest}`} exemplos.`;

        const key = `${folds}-${depth}`;
        if (!cache.has(key)) cache.set(key, repeatedEstimates(rows, { folds, depth, repeats: CV_REPEATS }));
        const estimates = cache.get(key);
        $("#eval-cv-strip").innerHTML = stripSvg(estimates, folds);
        const spread = values => `de ${pct(Math.min(...values))} a ${pct(Math.max(...values))} (média ${pct(mean(values))}, desvio ${fmt(standardDeviation(values) * 100, 1)} p.p.)`;
        $("#eval-cv-spread").innerHTML = `
          <span class="block"><strong>Divisão única:</strong> ${spread(estimates.holdout)}.</span>
          <span class="block"><strong>Validação cruzada:</strong> ${spread(estimates.crossValidation)}.</span>
          <span class="block text-slate-500 mt-1">Essa variação mostra só o efeito de como as linhas foram repartidas, não o de coletar outras ${CV_DATA.count}.</span>
        `;
      }

      onChips(root, "data-eval-folds", value => {
        folds = Number(value) || 5;
        render();
      });
      onChips(root, "data-eval-cv-depth", value => {
        depth = Number(value) || 3;
        render();
      });
      $("#eval-cv-shuffle").addEventListener("click", () => {
        seed++;
        render();
      });

      return render;
    }
  };
}
