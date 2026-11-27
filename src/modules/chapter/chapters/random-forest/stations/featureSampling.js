// Estação: sorteio de atributos em cada nó.

import {
  generatePumps, PUMP_FEATURES, makeRng, bootstrapSample, bestSplitForFeature, resolveMaxFeatures,
  trainTree, trainForest, rootFeatureShare, treeDisagreement
} from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BUTTON_CLASS, intro, chips, bindChips, pressChips, metric, percent, decimal } from "../ui.js";

export const MAX_FEATURES_OPTIONS = [["1", "1"], ["sqrt", "√6 → 2"], ["all", "todos os 6"]];
const parseMax = value => (value === "1" ? 1 : value);

// Raiz de uma árvore: a amostra bootstrap e o sorteio vêm do mesmo gerador, como na floresta.
export function rootSplit(train, maxFeatures, draw) {
  const rng = makeRng(draw, 800);
  const { indices } = bootstrapSample(train.length, rng);
  const tree = trainTree(train, { indices, maxFeatures, maxDepth: 1, rng });
  const gains = PUMP_FEATURES.map((_, f) => bestSplitForFeature(train, indices, f));
  return { tree, gains };
}

export function featureForest(train, test, maxFeatures) {
  const forest = trainForest(train, { nTrees: 100, maxFeatures, seed: 1 });
  return {
    share: rootFeatureShare(forest, 6),
    disagreement: treeDisagreement({ trees: forest.trees.slice(0, 30) }, test)
  };
}

const bar = (value, color) => `<span class="flex-1 h-3 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden"><span class="block h-full ${color}" style="width:${(100 * value).toFixed(1)}%"></span></span>`;

export function featureSamplingStation() {
  const cache = new Map();
  return {
    id: "demo-rf-atributos",
    title: "Sorteio de atributos em cada nó",
    intro: intro("O segundo sorteio: em <strong>cada nó</strong>, a árvore compara só um subconjunto dos atributos (<code>max_features</code>). A base simulada tem 150 bombas d'água, e a pergunta é se cada uma falhará em 30 dias."),
    stage: `
      <div id="rf-features-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-features-max", "Sorteados por nó", MAX_FEATURES_OPTIONS)}
          <button type="button" id="rf-features-draw" class="${BUTTON_CLASS}">Outra árvore</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-7 space-y-2">
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-200">Raiz de uma árvore: ganho de Gini do melhor corte de cada atributo</p>
            <div id="rf-features-candidates" class="space-y-1"></div>
            <p id="rf-features-choice" class="text-sm text-slate-600 dark:text-slate-300" aria-live="polite"></p>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-200">Em 100 árvores: que atributo foi para a raiz</p>
            <div id="rf-features-roots" class="space-y-1"></div>
            <div id="rf-features-metrics"></div>
            <p class="text-xs text-slate-500">Árvores mais diferentes erram em lugares mais diferentes. Em troca, cada uma, sozinha, pode piorar.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const { train, test } = generatePumps({ seed: 1 });
      let maxFeatures = "sqrt";
      let draw = 1;

      function render() {
        pressChips(root, "rf-features-max", maxFeatures);
        const { tree, gains } = rootSplit(train, parseMax(maxFeatures), draw);
        const tried = new Set(tree.tried);
        const gainOf = f => gains[f]?.gain ?? 0;
        const top = Math.max(...PUMP_FEATURES.map((_, f) => gainOf(f))) || 1;
        $("#rf-features-candidates").innerHTML = PUMP_FEATURES.map((feature, f) => {
          const chosen = tree.feature === f;
          const status = chosen ? "escolhido" : tried.has(f) ? "sorteado" : "fora do sorteio";
          return `
            <div class="rank-row ${chosen ? "is-planted" : ""}" style="opacity:${tried.has(f) ? 1 : 0.45}">
              <span class="w-28 shrink-0">${feature.name}</span>
              ${bar(gainOf(f) / top, "bg-indigo-500")}
              <span class="font-mono w-12 text-right">${decimal(gainOf(f), 3)}</span>
              <span class="w-24 text-right">${status}</span>
            </div>
          `;
        }).join("");
        const bestOverall = PUMP_FEATURES.reduce((best, _, f) => (gainOf(f) > gainOf(best) ? f : best), 0);
        $("#rf-features-choice").textContent = tried.has(bestOverall)
          ? `Neste nó, o melhor atributo entre todos (${PUMP_FEATURES[bestOverall].name}) estava no sorteio.`
          : `O melhor entre todos era ${PUMP_FEATURES[bestOverall].name}, que ficou fora do sorteio. A árvore usou ${PUMP_FEATURES[tree.feature].name}.`;

        if (!cache.has(maxFeatures)) cache.set(maxFeatures, featureForest(train, test, parseMax(maxFeatures)));
        const summary = cache.get(maxFeatures);
        $("#rf-features-roots").innerHTML = PUMP_FEATURES.map((feature, f) => `
          <div class="flex items-center gap-2 text-xs">
            <span class="w-28 shrink-0 text-slate-600 dark:text-slate-300">${feature.name}</span>
            ${bar(summary.share[f], "bg-amber-500")}
            <span class="font-mono w-10 text-right">${percent(summary.share[f], 0)}</span>
          </div>
        `).join("");
        $("#rf-features-metrics").innerHTML = metric("Discordância média entre 2 árvores", percent(summary.disagreement), `${resolveMaxFeatures(parseMax(maxFeatures), 6)} de 6 por nó · 30 árvores em 400 bombas de teste`);
      }

      bindChips(root, "rf-features-max", value => { maxFeatures = value; render(); });
      $("#rf-features-draw").addEventListener("click", () => { draw++; render(); });
      return render;
    }
  };
}
