// Estação (complemento): importância dos atributos e suas armadilhas.

import { generatePumps, PUMP_FEATURES, trainForest, impurityImportance, permutationImportance } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, intro, chips, bindChips, pressChips, decimal, percent } from "../ui.js";

export const IMPORTANCE_SEEDS = [1, 2, 3];

export function importanceModel(seed) {
  const { train, test } = generatePumps({ seed });
  const forest = trainForest(train, { nTrees: 100, seed });
  return {
    impurity: impurityImportance(forest, 6),
    permutation: permutationImportance(forest, test, { repeats: 3, seed })
  };
}

const METHODS = {
  impurity: {
    label: "Redução de impureza",
    title: "Parcela da redução de impureza obtida nos cortes (soma 100%)",
    text: "É calculada no treino. O número de série não participa da regra que gerou os dados, mas recebe uma parcela visível: com muitos valores distintos, oferece muitos cortes que servem para memorizar. O turno, com só 3 valores, recebe bem menos.",
    format: v => percent(v)
  },
  permutation: {
    label: "Permutação no teste",
    title: "Queda de acurácia no teste ao embaralhar a coluna (pontos percentuais)",
    text: "Embaralha uma coluna e mede o que se perde em dados novos. As colunas de ruído ficam perto de zero, às vezes um pouco abaixo. Vibração e temperatura carregam informação parecida: ao embaralhar uma, a outra compensa em parte.",
    format: v => `${decimal(v * 100, 1)} p.p.`
  }
};

export function importanceStation() {
  const cache = new Map();
  return {
    id: "demo-rf-importancia",
    title: "Quais atributos a floresta usou?",
    intro: intro("Os sorteios dão chance a vários atributos. Quanto cada um pesou? Compare duas formas de medir. Número de série e turno são ruído puro nesta base simulada."),
    stage: `
      <div id="rf-importance-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-importance-method", "Medida", Object.entries(METHODS).map(([id, m]) => [id, m.label]))}
          ${chips("rf-importance-seed", "Semente", IMPORTANCE_SEEDS.map(s => [s, s]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-7 space-y-3">
            <p id="rf-importance-title" class="text-xs font-semibold text-slate-700 dark:text-slate-200"></p>
            <div id="rf-importance-bars" class="space-y-2" aria-live="polite"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-3">
            <p id="rf-importance-text" class="text-sm text-slate-600 dark:text-slate-300"></p>
            <p class="text-sm text-slate-600 dark:text-slate-300">Nenhuma das duas mede causa: elas descrevem o que <em>este modelo</em> usou.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let method = "impurity";
      let seed = 1;

      function render() {
        if (!cache.has(seed)) cache.set(seed, importanceModel(seed));
        const values = cache.get(seed)[method];
        const top = Math.max(...values.map(Math.abs)) || 1;
        pressChips(root, "rf-importance-method", method);
        pressChips(root, "rf-importance-seed", seed);
        $("#rf-importance-title").textContent = METHODS[method].title;
        $("#rf-importance-bars").innerHTML = PUMP_FEATURES.map((feature, f) => `
          <div class="flex items-center gap-2 text-xs">
            <span class="w-36 shrink-0 text-slate-700 dark:text-slate-200">${feature.name}${f >= 4 ? " (ruído)" : ""}</span>
            <span class="flex-1 h-4 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden"><span class="block h-full ${f >= 4 ? "bg-amber-500" : "bg-indigo-500"}" style="width:${(100 * Math.max(0, values[f]) / top).toFixed(1)}%"></span></span>
            <span class="font-mono w-20 text-right">${METHODS[method].format(values[f])}</span>
          </div>
        `).join("");
        $("#rf-importance-text").textContent = METHODS[method].text;
      }

      bindChips(root, "rf-importance-method", value => { method = value; render(); });
      bindChips(root, "rf-importance-seed", value => { seed = Number(value); render(); });
      return render;
    }
  };
}
