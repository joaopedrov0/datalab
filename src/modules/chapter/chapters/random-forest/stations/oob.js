// Estação (complemento ao material): avaliação out-of-bag.

import { generatePumps, PUMP_CLASSES, trainForest, oobForRow, oobScore, forestAccuracy } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BUTTON_CLASS, intro, chips, bindChips, pressChips, metric, percent, decimal } from "../ui.js";

export const OOB_TREES = [5, 25, 100];

export function oobModel(nTrees) {
  const { train, test } = generatePumps({ seed: 1 });
  const forest = trainForest(train, { nTrees, seed: 1 });
  return {
    train,
    forest,
    score: oobScore(forest, train),
    trainAccuracy: forestAccuracy(forest, train),
    testAccuracy: forestAccuracy(forest, test)
  };
}

export function oobStation() {
  const cache = new Map();
  return {
    id: "demo-rf-oob",
    title: "Além do material: out-of-bag (OOB)",
    intro: intro("As linhas que uma árvore não sorteou são novidade para ela. No <strong>OOB</strong>, cada linha é prevista somente pelas árvores que nunca a viram, o que dá uma estimativa de desempenho usando apenas o treino."),
    stage: `
      <div id="rf-oob-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-oob-trees", "Árvores", OOB_TREES.map(n => [n, n]))}
          <button type="button" id="rf-oob-next" class="${BUTTON_CLASS}">Outra linha do treino</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-7 space-y-2">
            <p id="rf-oob-row" class="text-sm font-semibold text-slate-900 dark:text-white" aria-live="polite"></p>
            <p class="text-xs text-slate-500">Quadro tracejado com S (segue) ou F (falha): a árvore não viu a linha e opina. Quadro apagado: a linha estava na amostra dela.</p>
            <div id="rf-oob-grid" class="grid grid-cols-10 gap-1"></div>
            <p id="rf-oob-result" class="text-sm text-slate-700 dark:text-slate-200"></p>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <div id="rf-oob-metrics" class="grid grid-cols-2 gap-2"></div>
            <p class="text-sm text-slate-600 dark:text-slate-300">O acerto no próprio treino é otimista, porque a maioria das árvores já viu cada linha. O OOB tende a ficar bem mais perto do teste, sem ser igual a ele. Com poucas árvores, cada linha recebe poucos votos.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let nTrees = 25;
      let row = 0;

      function render() {
        if (!cache.has(nTrees)) cache.set(nTrees, oobModel(nTrees));
        const model = cache.get(nTrees);
        const result = oobForRow(model.forest, model.train, row);
        const byTree = new Map(result.trees.map(t => [t.tree, t.prediction]));
        pressChips(root, "rf-oob-trees", nTrees);
        $("#rf-oob-row").textContent = `Linha ${row + 1} do treino. Classe real: ${PUMP_CLASSES[model.train[row].label]}.`;
        $("#rf-oob-grid").innerHTML = model.forest.trees.map((_, t) => {
          const vote = byTree.get(t);
          return vote === undefined
            ? `<span class="rounded border border-slate-300 dark:border-slate-700 text-center text-[10px] py-0.5 opacity-40">${t}</span>`
            : `<span class="rounded border-2 border-dashed text-center text-[10px] font-bold py-0.5 ${vote ? "border-amber-600" : "border-indigo-500"}">${t} ${vote ? "F" : "S"}</span>`;
        }).join("");
        $("#rf-oob-result").textContent = result.prediction === null
          ? "Todas as árvores sortearam esta linha: ela fica sem previsão OOB."
          : `${result.trees.length} de ${nTrees} árvores não viram a linha. Previsão OOB: ${PUMP_CLASSES[result.prediction]}.`;
        $("#rf-oob-metrics").innerHTML =
          metric("Acerto OOB", percent(model.score.accuracy), `${model.score.covered} de ${model.score.total} linhas`)
          + metric("Teste", percent(model.testAccuracy), "400 bombas novas")
          + metric("Treino", percent(model.trainAccuracy), "otimista")
          + metric("OOB − teste", `${decimal((model.score.accuracy - model.testAccuracy) * 100, 1)} p.p.`);
      }

      bindChips(root, "rf-oob-trees", value => { nTrees = Number(value); render(); });
      $("#rf-oob-next").addEventListener("click", () => { row = (row + 1) % 150; render(); });
      return render;
    }
  };
}
