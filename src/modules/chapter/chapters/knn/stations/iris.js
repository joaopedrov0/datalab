// Estação interativa: o protocolo completo em um problema de três classes (amostra da Iris).

import { pipelinePredict, pipelineAccuracy, multiclassReport } from "../../../../../engine/knn.js";
import { trainTestSplit } from "../../../../../engine/validation.js";
import { IRIS_ROWS, IRIS_KEYS, IRIS_CLASSES } from "../data.js";
import { pct, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, introText, chips, bindChips, pressChips } from "./shared.js";

export const IRIS_SPLITS = [1, 2, 5, 15];

export function irisRun(seed, k, scaling = "zscore") {
  const { train, test } = trainTestSplit(IRIS_ROWS, { testFraction: 0.25, seed, stratifyKey: "label" });
  const options = { keys: IRIS_KEYS, k, scaling };
  const report = multiclassReport(test.map(r => r.label), pipelinePredict(train, test, options), IRIS_CLASSES);
  return { train, test, report, trainAccuracy: pipelineAccuracy(train, train, options) };
}

// Acurácia média de teste em várias divisões, com e sem padronização (K = 5).
export function irisAverages(seeds = 30) {
  const totals = { zscore: 0, none: 0 };
  for (let seed = 1; seed <= seeds; seed++) {
    Object.keys(totals).forEach(scaling => { totals[scaling] += irisRun(seed, 5, scaling).report.accuracy / seeds; });
  }
  return totals;
}

export function irisStation() {
  return {
    id: "demo-knn-iris",
    title: "Três espécies, do treino à matriz",
    intro: introText("Esta amostra do laboratório tem 60 das 150 flores da base Iris, 20 por espécie, com quatro medidas em centímetros. A divisão é estratificada, com 75% para treino, e a escala é ajustada só nele."),
    stage: `
      <div id="knn-iris-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("irisk", "K", [1, 3, 5, 11, 15, 31].map(k => [k, k]))}
          ${chips("irisscale", "Escala", [["zscore", "Padronizada"], ["none", "Bruta (cm)"]])}
          ${chips("irisseed", "Divisão", IRIS_SPLITS.map((s, i) => [s, `${i + 1}`]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-6 space-y-2">
            <p class="text-[11px] text-slate-500">Matriz de confusão do teste: linha = espécie real, coluna = espécie prevista. Na diagonal estão os acertos.</p>
            <div id="knn-iris-matrix"></div>
            <div id="knn-iris-summary" class="${PANEL_CLASS}" aria-live="polite"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-6 space-y-2">
            <p class="text-[11px] text-slate-500">Cada espécie contra as outras duas:</p>
            <div id="knn-iris-metrics"></div>
            <div id="knn-iris-note" class="${PANEL_CLASS}"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let k = 5;
      let scaling = "zscore";
      let seed = IRIS_SPLITS[0];
      let averages = null;

      function render() {
        pressChips(root, "irisk", k);
        pressChips(root, "irisscale", scaling);
        pressChips(root, "irisseed", seed);
        const { train, test, report, trainAccuracy } = irisRun(seed, k, scaling);

        $("#knn-iris-matrix").innerHTML = `
          <table class="w-full text-sm text-center border-separate" style="border-spacing: 4px">
            <thead><tr><th class="text-left text-xs text-slate-500">real \\ previsto</th>${IRIS_CLASSES.map(c => `<th class="text-xs">${c}</th>`).join("")}</tr></thead>
            <tbody>${IRIS_CLASSES.map((name, i) => `<tr><th class="text-left text-xs">${name}</th>${report.matrix[i].map((count, j) => `<td class="cm-cell ${i === j ? "is-hit" : count ? "is-miss" : ""}"><span class="font-mono font-bold">${count}</span>${i !== j && count ? '<span class="block text-[10px]">erro</span>' : ""}</td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        `;
        $("#knn-iris-summary").innerHTML = `Treino (${train.length} flores): <strong>${pct(trainAccuracy)}</strong>. Teste (${test.length} flores): <strong>${pct(report.accuracy)}</strong>. Cada flor de teste vale ${pct(1 / test.length)}.`;
        $("#knn-iris-metrics").innerHTML = `
          <table class="w-full text-xs font-mono">
            <thead><tr class="text-slate-500"><th class="text-left">espécie</th><th class="text-right">precisão</th><th class="text-right">recall</th><th class="text-right">F1</th><th class="text-right">flores</th></tr></thead>
            <tbody>${report.perClass.map(c => `<tr><td>${c.name}</td><td class="text-right">${pct(c.precision)}</td><td class="text-right">${pct(c.recall)}</td><td class="text-right">${pct(c.f1)}</td><td class="text-right">${c.support}</td></tr>`).join("")}</tbody>
          </table>
        `;
        averages ??= irisAverages();
        $("#knn-iris-note").innerHTML = `
          <p>Média de teste em 30 divisões com K = 5: padronizada <strong>${pct(averages.zscore)}</strong>, bruta <strong>${pct(averages.none)}</strong>.</p>
          <p>Nesta amostra, padronizar não melhorou a média: as quatro medidas já usam a mesma unidade. Vale comparar na validação em vez de presumir o ganho.</p>
        `;
      }

      bindChips(root, "irisk", v => { k = Number(v); render(); });
      bindChips(root, "irisscale", v => { scaling = v; render(); });
      bindChips(root, "irisseed", v => { seed = Number(v); render(); });
      return render;
    }
  };
}
