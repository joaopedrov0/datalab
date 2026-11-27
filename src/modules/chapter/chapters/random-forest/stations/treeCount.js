// Estação: quantas árvores usar, com repetição em várias sementes.

import { generatePumps, trainForest, trainTree, treeAccuracy, accuracyCurve, oobCurve, compareAcrossSeeds, makeRng } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, BUTTON_CLASS, INDIGO, AMBER, GRAY, intro, chips, bindChips, pressChips, metric, percent, lineChart } from "../ui.js";

export const COUNT_TREES = 150;
export const COUNT_SEEDS = [1, 2, 3, 4, 5];
export const COMPARE_SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

export function countModel(seed) {
  const { train, test } = generatePumps({ seed });
  const forest = trainForest(train, { nTrees: COUNT_TREES, seed });
  const curve = accuracyCurve(forest, test);
  const best = Math.max(...curve);
  return {
    curve,
    oob: oobCurve(forest, train),
    single: treeAccuracy(trainTree(train, { rng: makeRng(seed, 51) }), test),
    best,
    bestAt: curve.indexOf(best) + 1
  };
}

export function treeCountStation() {
  const cache = new Map();
  let comparison = null;
  return {
    id: "demo-rf-quantas-arvores",
    title: "Quantas árvores?",
    intro: intro("A curva acrescenta uma árvore de cada vez à mesma floresta. Troque a semente, que gera outra base de bombas e outros sorteios, e veja o que se repete. A curva laranja (OOB) é explicada no próximo slide."),
    stage: `
      <div id="rf-count-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-count-seed", "Semente", COUNT_SEEDS.map(s => [s, s]))}
          <button type="button" id="rf-count-compare" class="${BUTTON_CLASS}">Comparar 30 sementes</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-8 space-y-2">
            <div id="rf-count-plot" class="fit-svg ${BOX_CLASS}"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-4 space-y-2">
            <div id="rf-count-metrics" class="grid grid-cols-2 gap-2" aria-live="polite"></div>
            <div id="rf-count-comparison" class="space-y-1 text-sm text-slate-700 dark:text-slate-200" aria-live="polite"></div>
            <p class="text-sm text-slate-600 dark:text-slate-300">A curva oscila: mais árvores estabilizam o resultado, mas não garantem cada ponto acima do anterior. O pico visto no teste não serve para escolher o número.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let seed = 3;

      function render() {
        if (!cache.has(seed)) cache.set(seed, countModel(seed));
        const model = cache.get(seed);
        pressChips(root, "rf-count-seed", seed);
        $("#rf-count-plot").innerHTML = lineChart({
          title: "Acurácia conforme o número de árvores",
          series: [
            { name: "floresta no teste", color: INDIGO, values: model.curve.map((a, i) => [i + 1, a]) },
            { name: "estimativa OOB (só treino)", color: AMBER, dash: "7 4", values: model.oob.map((a, i) => [i + 1, a]).filter(p => p[1] !== null) },
            { name: "1 árvore comum no teste", color: GRAY, dash: "2 4", values: [[1, model.single], [COUNT_TREES, model.single]] }
          ],
          xDomain: [1, COUNT_TREES], yDomain: [0.6, 0.9], xTicks: [1, 25, 50, 75, 100, 125, 150], yTicks: [0.6, 0.7, 0.8, 0.9],
          formatY: v => percent(v, 0), xLabel: "árvores na floresta", width: 600, height: 320
        });
        $("#rf-count-metrics").innerHTML =
          metric("Com 10", percent(model.curve[9]))
          + metric("Com 150", percent(model.curve[COUNT_TREES - 1]))
          + metric("Pico da curva", percent(model.best), `1ª vez com ${model.bestAt}`)
          + metric("Árvore comum", percent(model.single));
        $("#rf-count-comparison").innerHTML = comparison
          ? `<p><strong>30 sementes, 50 árvores:</strong> a floresta superou a árvore comum em ${comparison.wins}, empatou em ${comparison.ties} e perdeu em ${comparison.losses}.</p><p>Média no teste: floresta ${percent(comparison.meanForest)}, árvore ${percent(comparison.meanTree)}.</p><p class="text-xs text-slate-500">Placar deste gerador de dados. Em outras bases ele muda.</p>`
          : "";
      }

      bindChips(root, "rf-count-seed", value => { seed = Number(value); render(); });
      $("#rf-count-compare").addEventListener("click", () => {
        comparison ??= compareAcrossSeeds({ seeds: COMPARE_SEEDS, nTrees: 50 });
        render();
      });
      return render;
    }
  };
}
