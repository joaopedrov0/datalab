// Estação: árvore de regressão sobre preços de passagens (dados sintéticos), com MAE e R².

import { runTripExperiment, TRIP_FEATURES } from "../../../../../engine/modelEvaluation.js";
import { STAGE_CLASS, BAR_CLASS, INDIGO, intro, chipGroup, onChips, syncChips, slider, card, fmt } from "../ui.js";

export const LEAF_SIZES = [1, 10, 50];
export const START_TRIPS = { featureKeys: ["destino", "orgao", "mes"], maxDepth: 5, minSamplesLeaf: 10 };

const money = value => `${fmt(value, 0)} reais`;

export function tripsStation() {
  return {
    id: "demo-eval-viagens",
    title: "Árvore de regressão em viagens",
    intro: intro(
      "Agora o alvo é o preço da passagem em 600 viagens a serviço <em>inventadas</em> (destinos A a F e quatro órgãos). Mude os hiperparâmetros e as colunas e compare MAE e R² no treino e no teste."
    ),
    stage: `
      <div id="eval-trips-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${slider("eval-trips-depth", "max_depth", 1, 12, 1, START_TRIPS.maxDepth)}
          ${chipGroup("min_samples_leaf", "data-eval-leaf", LEAF_SIZES.map(v => [String(v), String(v)]))}
          ${chipGroup("Colunas", "data-eval-trip-feature", TRIP_FEATURES.map(f => [f.key, f.label]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-7 space-y-2">
            <div id="eval-trips-metrics" class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs" aria-live="polite"></div>
            <p class="text-xs text-slate-500">Divisão sorteada: 80% treino e 20% teste. Aqui isso é aceitável porque as viagens foram geradas de forma independente e sem mudança ao longo do tempo. "Alta temporada" é uma coluna criada, que vale 1 em janeiro, julho e dezembro.</p>
            <p class="text-xs text-slate-500">Comparar muitas configurações olhando o teste serve para explorar. Para relatar um resultado, escolha por validação dentro do treino.</p>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">Importância das colunas nesta árvore</span>
            <div id="eval-trips-importance" class="space-y-1.5"></div>
            <p class="text-[11px] text-slate-500">Parcela da redução do erro quadrático no treino obtida com perguntas sobre cada coluna. Não mede causa.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let maxDepth = START_TRIPS.maxDepth;
      let minSamplesLeaf = START_TRIPS.minSamplesLeaf;
      const selected = new Set(START_TRIPS.featureKeys);

      function render() {
        const featureKeys = TRIP_FEATURES.map(f => f.key).filter(k => selected.has(k));
        const result = runTripExperiment({ featureKeys, maxDepth, minSamplesLeaf });
        $("#eval-trips-depth-val").textContent = String(maxDepth);
        syncChips(root, "data-eval-leaf", value => Number(value) === minSamplesLeaf);
        syncChips(root, "data-eval-trip-feature", value => selected.has(value));

        $("#eval-trips-metrics").innerHTML = [
          card("MAE no treino", money(result.train.mae), `${result.trainSize} viagens`),
          card("MAE no teste", money(result.test.mae), `${result.testSize} viagens`),
          card("MAE de prever a média", money(result.baseline.mae), "média do treino, medida no teste"),
          card("R² no treino", fmt(result.train.r2, 3)),
          card("R² no teste", fmt(result.test.r2, 3), `prevendo a média do treino: ${fmt(result.baseline.r2, 3)}`),
          card("Tamanho da árvore", `${result.tree.leaves} folhas`, `profundidade alcançada: ${result.tree.depth}`)
        ].join("");

        $("#eval-trips-importance").innerHTML = result.features.map(feature => {
          const share = result.tree.importances[feature.key];
          return `<div class="text-xs">
            <span class="flex justify-between"><span>${feature.label}</span><span class="font-mono">${fmt(share * 100, 1)}%</span></span>
            <span class="block h-2 rounded bg-slate-200 dark:bg-slate-800"><span class="block h-2 rounded" style="width:${(share * 100).toFixed(1)}%;background:${INDIGO}"></span></span>
          </div>`;
        }).join("");
      }

      $("#eval-trips-depth").addEventListener("input", e => {
        maxDepth = Number(e.target.value);
        render();
      });
      onChips(root, "data-eval-leaf", value => {
        minSamplesLeaf = Number(value) || START_TRIPS.minSamplesLeaf;
        render();
      });
      onChips(root, "data-eval-trip-feature", value => {
        // Ao menos uma coluna precisa ficar ligada.
        if (!selected.has(value)) selected.add(value);
        else if (selected.size > 1) selected.delete(value);
        render();
      });

      return render;
    }
  };
}
