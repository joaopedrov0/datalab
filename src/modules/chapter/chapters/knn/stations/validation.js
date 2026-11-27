// Estação interativa: validação cruzada no treino para escolher os hiperparâmetros.

import { gridSearch, pipelineAccuracy } from "../../../../../engine/knn.js";
import { frontierData } from "./frontier.js";
import { pct, num, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, introText, chips, bindChips, pressChips } from "./shared.js";

export const VALIDATION_SEED = 3;
export const SHORT_KS = [1, 3, 5, 7, 9, 11, 13, 15];
export const LONG_KS = [...SHORT_KS, 17, 19, 21];
const COMBOS = [["uniform", 2], ["distance", 2], ["uniform", 1], ["distance", 1]];
const comboName = (weights, p) => `${weights === "uniform" ? "voto igual" : "1/distância"}, p = ${p}`;

export function searchGrid(folds, ks) {
  const { train, test } = frontierData(VALIDATION_SEED);
  const base = { keys: ["x", "y"] };
  const search = gridSearch(train, base, { ks, weightsList: ["uniform", "distance"], ps: [1, 2] }, { folds, seed: 1 });
  return { ...search, train, test, testAccuracy: () => pipelineAccuracy(train, test, { ...base, ...search.best }) };
}

export function validationStation() {
  return {
    id: "demo-knn-validacao",
    title: "Escolher K sem gastar o teste",
    intro: introText("Em um novo sorteio, o treino é dividido em partes. Cada parte serve uma vez de validação, com escala e KNN ajustados nas demais. O teste fica fechado até a escolha terminar."),
    stage: `
      <div id="knn-validacao-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("folds", "n_splits (partes)", [3, 5, 10].map(f => [f, f]))}
          ${chips("range", "n_neighbors até", [["short", "15"], ["long", "21"]])}
          <button type="button" id="knn-open-test" class="chip">Abrir o teste</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-7 space-y-1">
            <p class="text-[11px] text-slate-500">Acurácia média de validação. Clique em uma célula para ver cada parte. ★ marca a escolhida.</p>
            <div id="knn-validacao-grid"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <div id="knn-validacao-folds" class="${PANEL_CLASS}" aria-live="polite"></div>
            <div id="knn-validacao-result" class="${PANEL_CLASS}" aria-live="polite"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let folds = 5;
      let range = "short";
      let selected = null;
      let opened = false;
      const cache = new Map();

      function render() {
        pressChips(root, "folds", folds);
        pressChips(root, "range", range);
        const ks = range === "short" ? SHORT_KS : LONG_KS;
        const key = `${folds}-${range}`;
        if (!cache.has(key)) cache.set(key, searchGrid(folds, ks));
        const search = cache.get(key);
        const { best } = search;
        const idOf = r => `${r.k}|${r.weights}|${r.p}`;
        const lowest = Math.min(...search.results.map(r => r.mean));
        const spread = best.mean - lowest || 1;

        $("#knn-validacao-grid").innerHTML = `
          <table class="w-full text-xs font-mono text-center">
            <thead><tr class="text-slate-500"><th class="text-left">K</th>${COMBOS.map(([w, p]) => `<th class="font-normal">${comboName(w, p)}</th>`).join("")}</tr></thead>
            <tbody>${ks.map(k => `<tr><th class="text-left">${k}</th>${COMBOS.map(([weights, p]) => {
              const r = search.results.find(c => c.k === k && c.weights === weights && c.p === p);
              const shade = 0.06 + 0.4 * ((r.mean - lowest) / spread);
              return `<td><button type="button" data-knn-cell="${idOf(r)}" class="w-full rounded py-0.5 border ${idOf(r) === (selected || idOf(best)) ? "border-indigo-600" : "border-transparent"}" style="background: rgba(79,70,229,${shade.toFixed(2)})">${idOf(r) === idOf(best) ? "★ " : ""}${pct(r.mean)}</button></td>`;
            }).join("")}</tr>`).join("")}</tbody>
          </table>
        `;
        $("#knn-validacao-grid").querySelectorAll("[data-knn-cell]").forEach(button => {
          button.addEventListener("click", () => { selected = button.getAttribute("data-knn-cell"); render(); });
        });

        const shown = search.results.find(r => idOf(r) === selected) || best;
        $("#knn-validacao-folds").innerHTML = `
          <p class="font-bold">K = ${shown.k}, ${comboName(shown.weights, shown.p)}</p>
          <p class="font-mono text-xs">${shown.scores.map((s, i) => `parte ${i + 1}: ${pct(s, 0)}`).join(" · ")}</p>
          <p>Média ${pct(shown.mean)}, desvio-padrão ${num(shown.std * 100, 1)} pontos.</p>
        `;
        const fits = search.results.length * folds;
        $("#knn-validacao-result").innerHTML = `
          <p><strong>${search.results.length}</strong> combinações × <strong>${folds}</strong> partes = <strong>${fits}</strong> ajustes, mais 1 final com os ${search.train.length} exemplos de treino.</p>
          <p>Escolhida: <strong>K = ${best.k}</strong>, ${comboName(best.weights, best.p)}.${search.ties > 1 ? ` Houve empate entre ${search.ties} combinações: ficou a primeira da grade.` : ""}</p>
          <p>${opened ? `Teste (${search.test.length} exemplos): <strong>${pct(search.testAccuracy())}</strong>.` : "Teste ainda fechado."}</p>
          ${opened ? '<p class="text-xs text-slate-500">Se agora você trocar opções para melhorar este número, ele deixa de ser uma avaliação imparcial.</p>' : ""}
        `;
      }

      bindChips(root, "folds", v => { folds = Number(v); selected = null; render(); });
      bindChips(root, "range", v => { range = v; selected = null; render(); });
      $("#knn-open-test").addEventListener("click", () => { opened = true; render(); });
      return render;
    }
  };
}
