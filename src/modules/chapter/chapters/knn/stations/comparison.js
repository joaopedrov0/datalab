// Estação interativa: KNN e Random Forest nas mesmas divisões de uma base minúscula.

import { pipelinePredict, accuracyOf, trainForest, predictForest, multiclassReport } from "../../../../../engine/knn.js";
import { trainTestSplit } from "../../../../../engine/validation.js";
import { PASSENGERS, PASSENGER_KEYS } from "../data.js";
import { pct, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, BOX_CLASS, GREEN, GRAY, introText, chips, bindChips, pressChips, mark, svgText } from "./shared.js";

export const COMPARISON_SPLITS = 40;

// Os dois modelos recebem exatamente o mesmo treino, o mesmo teste e os mesmos quatro atributos.
export function compareOnSplit(seed) {
  const { train, test } = trainTestSplit(PASSENGERS, { testFraction: 0.25, seed });
  const actual = test.map(r => r.label);
  const forest = trainForest(train, { keys: PASSENGER_KEYS, trees: 100, seed: 123 });
  const predictions = {
    knn: pipelinePredict(train, test, { keys: PASSENGER_KEYS, k: 5 }),
    forest: test.map(r => predictForest(forest, r))
  };
  return {
    seed, train, test,
    knn: multiclassReport(actual, predictions.knn, [0, 1]),
    forest: multiclassReport(actual, predictions.forest, [0, 1]),
    accuracy: { knn: accuracyOf(actual, predictions.knn), forest: accuracyOf(actual, predictions.forest) }
  };
}

export function compareAll(count = COMPARISON_SPLITS) {
  const runs = Array.from({ length: count }, (_, i) => compareOnSplit(i + 1));
  const diff = runs.map(r => r.accuracy.knn - r.accuracy.forest);
  const average = key => runs.reduce((s, r) => s + r.accuracy[key], 0) / count;
  return {
    runs,
    knnWins: diff.filter(d => d > 1e-9).length,
    forestWins: diff.filter(d => d < -1e-9).length,
    draws: diff.filter(d => Math.abs(d) <= 1e-9).length,
    knnMean: average("knn"),
    forestMean: average("forest")
  };
}

export function comparisonStation() {
  return {
    id: "demo-knn-comparacao",
    title: "KNN ou Random Forest?",
    intro: introText("A amostra Titanic do laboratório tem só 29 linhas. A tarefa é prever a sobrevivência com classe, sexo (0/1), idade e tarifa, usando KNN (K = 5, padronizado) e uma floresta de 100 árvores. Troque a divisão antes de eleger um vencedor."),
    stage: `
      <div id="knn-comparacao-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("split", "Divisão", [1, 2, 3, 4, 6, 8, 9].map(s => [s, s]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <div id="knn-comparacao-split" class="space-y-2" aria-live="polite"></div>
          </div>
          <div class="fit-col lg:col-span-7 space-y-2">
            <p class="text-[11px] text-slate-500">Acurácia de teste nas divisões 1 a ${COMPARISON_SPLITS}: ● KNN, ■ floresta. Os anéis verdes marcam a divisão escolhida.</p>
            <div id="knn-comparacao-plot" class="fit-svg ${BOX_CLASS}"></div>
            <div id="knn-comparacao-total" class="${PANEL_CLASS}"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let seed = 1;
      let all = null;

      function matrix(name, report, accuracy) {
        const [[tn, fp], [fn, tp]] = report.matrix;
        const cell = (count, hit, text) => `<td class="cm-cell ${hit ? "is-hit" : "is-miss"}"><span class="font-mono font-bold">${count}</span> <span class="text-[10px]">${text}</span></td>`;
        return `
          <div class="${PANEL_CLASS}">
            <p><strong>${name}</strong>: acurácia de teste ${pct(accuracy)}</p>
            <table class="w-full text-center text-sm border-separate" style="border-spacing: 3px">
              <thead><tr class="text-[10px] text-slate-500"><th></th><th>previu não</th><th>previu sim</th></tr></thead>
              <tbody>
                <tr><th class="text-[10px]">não sobreviveu</th>${cell(tn, true, "VN")}${cell(fp, false, "FP")}</tr>
                <tr><th class="text-[10px]">sobreviveu</th>${cell(fn, false, "FN")}${cell(tp, true, "VP")}</tr>
              </tbody>
            </table>
          </div>
        `;
      }

      function render() {
        pressChips(root, "split", seed);
        all ??= compareAll();
        const run = all.runs[seed - 1];
        $("#knn-comparacao-split").innerHTML =
          `<p class="text-xs text-slate-500">Divisão ${seed}: ${run.train.length} linhas de treino e ${run.test.length} de teste.</p>`
          + matrix("KNN", run.knn, run.accuracy.knn)
          + matrix("Random Forest", run.forest, run.accuracy.forest);

        const w = 520;
        const h = 240;
        const sx = i => 46 + (i / (COMPARISON_SPLITS - 1)) * (w - 60);
        const sy = v => h - 28 - v * (h - 44);
        const ring = value => `<circle cx="${sx(seed - 1)}" cy="${sy(value)}" r="9" fill="none" stroke="${GREEN}" stroke-width="2" />`;
        $("#knn-comparacao-plot").innerHTML = `
          <svg viewBox="0 0 ${w} ${h}" class="w-full h-auto block" role="img" aria-label="Acurácia de teste dos dois modelos em cada divisão">
            ${[0, 0.25, 0.5, 0.75, 1].map(v => `<line x1="40" x2="${w - 8}" y1="${sy(v)}" y2="${sy(v)}" stroke="${GRAY}" stroke-opacity="0.3" />${svgText(36, sy(v) + 4, `${v * 100}%`, { anchor: "end", size: 11 })}`).join("")}
            ${all.runs.map((r, i) => `<line x1="${sx(i)}" x2="${sx(i)}" y1="${sy(r.accuracy.knn)}" y2="${sy(r.accuracy.forest)}" stroke="${GRAY}" />`).join("")}
            ${all.runs.map((r, i) => mark(sx(i), sy(r.accuracy.forest), true, 4.5) + mark(sx(i), sy(r.accuracy.knn), false, 3)).join("")}
            ${ring(run.accuracy.knn)}${ring(run.accuracy.forest)}
            ${[1, 10, 20, 30, 40].map(s => svgText(sx(s - 1), h - 8, s, { size: 11 })).join("")}
          </svg>
        `;
        $("#knn-comparacao-total").innerHTML = `Em ${COMPARISON_SPLITS} divisões: KNN à frente em <strong>${all.knnWins}</strong>, floresta em <strong>${all.forestWins}</strong> e empate em <strong>${all.draws}</strong>. Médias: ${pct(all.knnMean)} e ${pct(all.forestMean)}. Com ${run.test.length} linhas de teste, um acerto a mais ou a menos muda ${pct(1 / run.test.length)}.`;
      }

      bindChips(root, "split", v => { seed = Number(v); render(); });
      return render;
    }
  };
}
