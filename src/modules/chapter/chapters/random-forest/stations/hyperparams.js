// Estação: hiperparâmetros da floresta.

import { generatePumps, trainForest, forestAccuracy, treeStats, parallelRounds } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, intro, chips, bindChips, pressChips, metric, percent, decimal } from "../ui.js";

export const DEFAULTS = {
  nTrees: "100", criterion: "gini", maxDepth: "None", minSamplesSplit: "2", minSamplesLeaf: "1", maxFeatures: "sqrt", seed: "1", jobs: "None"
};
// "-1" usa todos os processadores; a ilustração supõe uma máquina com 8.
export const ASSUMED_CORES = 8;

const CONTROLS = [
  { key: "nTrees", attr: "rf-hyper-trees", name: "n_estimators", options: ["1", "10", "25", "100"] },
  { key: "criterion", attr: "rf-hyper-criterion", name: "criterion", options: ["gini", "entropy"] },
  { key: "maxDepth", attr: "rf-hyper-depth", name: "max_depth", options: ["2", "4", "8", "None"] },
  { key: "minSamplesSplit", attr: "rf-hyper-split", name: "min_samples_split", options: ["2", "20", "60"] },
  { key: "minSamplesLeaf", attr: "rf-hyper-leaf", name: "min_samples_leaf", options: ["1", "5", "25"] },
  { key: "maxFeatures", attr: "rf-hyper-features", name: "max_features", options: ["1", "sqrt", "None"] },
  { key: "seed", attr: "rf-hyper-seed", name: "random_state", options: ["1", "2", "3"] },
  { key: "jobs", attr: "rf-hyper-jobs", name: "n_jobs", options: ["None", "4", "-1"] }
];

export function evaluateSettings(settings) {
  const { train, test } = generatePumps({ seed: 1 });
  const forest = trainForest(train, {
    nTrees: Number(settings.nTrees),
    criterion: settings.criterion,
    maxDepth: settings.maxDepth === "None" ? Infinity : Number(settings.maxDepth),
    minSamplesSplit: Number(settings.minSamplesSplit),
    minSamplesLeaf: Number(settings.minSamplesLeaf),
    maxFeatures: settings.maxFeatures === "None" ? "all" : settings.maxFeatures === "sqrt" ? "sqrt" : Number(settings.maxFeatures),
    seed: Number(settings.seed)
  });
  const stats = forest.trees.map(treeStats);
  return {
    train: forestAccuracy(forest, train),
    test: forestAccuracy(forest, test),
    depth: stats.reduce((sum, s) => sum + s.depth, 0) / stats.length,
    leaves: stats.reduce((sum, s) => sum + s.leaves, 0) / stats.length
  };
}

export function pythonCall(s) {
  const text = value => (value === "None" || /^-?\d+$/.test(value) ? value : `"${value}"`);
  return `clf = RandomForestClassifier(
    n_estimators=${s.nTrees}, criterion=${text(s.criterion)},
    max_depth=${s.maxDepth}, min_samples_split=${s.minSamplesSplit},
    min_samples_leaf=${s.minSamplesLeaf}, max_features=${text(s.maxFeatures)},
    random_state=${s.seed}, n_jobs=${s.jobs},
)`;
}

export function jobsText(settings) {
  const jobs = settings.jobs === "None" ? 1 : settings.jobs === "-1" ? ASSUMED_CORES : Number(settings.jobs);
  const trees = Number(settings.nTrees);
  const assumed = settings.jobs === "-1" ? ` (supondo ${ASSUMED_CORES} processadores)` : "";
  return `n_jobs não muda o modelo, só distribui o trabalho. Num modelo ideal, sem custo de coordenação, ${trees} árvore(s) com ${jobs} execução(ões) em paralelo levam ${parallelRounds(trees, jobs)} rodada(s)${assumed}. Na prática o ganho costuma ser menor.`;
}

export function hyperparamsStation() {
  const cache = new Map();
  return {
    id: "demo-rf-hiperparametros",
    title: "Os controles da floresta",
    intro: intro("Mude um controle por vez e compare com os valores de partida: os padrões do <code>RandomForestClassifier</code>, com semente 1. A base são as 150 bombas de treino e as 400 de teste."),
    stage: `
      <div id="rf-hyper-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${CONTROLS.map(c => chips(c.attr, c.name, c.options.map(o => [o, o]))).join("")}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-6 space-y-2">
            <div id="rf-hyper-metrics" class="grid grid-cols-2 gap-2" aria-live="polite"></div>
            <p id="rf-hyper-jobs-text" class="text-sm text-slate-600 dark:text-slate-300"></p>
          </div>
          <div class="fit-col fit-scroll lg:col-span-6 space-y-2">
            <pre class="chapter-code"><code id="rf-hyper-code"></code></pre>
            <p class="text-xs text-slate-500">Os números vêm do motor em JavaScript desta página, que segue as mesmas ideias, mas não reproduz os sorteios do scikit-learn.</p>
            <button type="button" id="rf-hyper-reset" class="chip self-start">Voltar aos valores de partida</button>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let settings = { ...DEFAULTS };

      const evaluate = values => {
        // n_jobs fica fora da chave: não altera o modelo.
        const key = JSON.stringify({ ...values, jobs: null });
        if (!cache.has(key)) cache.set(key, evaluateSettings(values));
        return cache.get(key);
      };

      function render() {
        const base = evaluate(DEFAULTS);
        const result = evaluate(settings);
        CONTROLS.forEach(c => pressChips(root, c.attr, settings[c.key]));
        $("#rf-hyper-metrics").innerHTML =
          metric("Treino", percent(result.train), `partida: ${percent(base.train)}`)
          + metric("Teste", percent(result.test), `partida: ${percent(base.test)}`)
          + metric("Profundidade média", decimal(result.depth, 1), `partida: ${decimal(base.depth, 1)}`)
          + metric("Folhas por árvore", decimal(result.leaves, 1), `partida: ${decimal(base.leaves, 1)}`);
        $("#rf-hyper-jobs-text").textContent = jobsText(settings);
        $("#rf-hyper-code").textContent = pythonCall(settings);
      }

      CONTROLS.forEach(c => bindChips(root, c.attr, value => { settings = { ...settings, [c.key]: value }; render(); }));
      $("#rf-hyper-reset").addEventListener("click", () => { settings = { ...DEFAULTS }; render(); });
      return render;
    }
  };
}
