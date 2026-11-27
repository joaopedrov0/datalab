// Estação: amostragem bootstrap e as linhas que ficam de fora.

import { bootstrapSample, makeRng, expectedUniqueFraction, simulateUniqueFraction } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BUTTON_CLASS, intro, chips, bindChips, pressChips, metric, percent } from "../ui.js";

export const BOOTSTRAP_SIZES = [10, 30, 100];

export const bootstrapDraw = (size, draw) => [0, 1, 2].map(t => bootstrapSample(size, makeRng(draw, 700 + t)));

export function bootstrapStation() {
  return {
    id: "demo-rf-bootstrap",
    title: "Bagging: uma amostra para cada árvore",
    intro: intro("<em>Bootstrap</em> é sortear, <strong>com reposição</strong>, tantas linhas quantas o treino tem: algumas saem repetidas e outras não saem. <em>Bagging</em> treina um modelo em cada sorteio e junta as respostas."),
    stage: `
      <div id="rf-bootstrap-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-bootstrap-size", "Linhas no treino", BOOTSTRAP_SIZES.map(n => [n, n]))}
          <button type="button" id="rf-bootstrap-draw" class="${BUTTON_CLASS}">Sortear outra vez</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-8 space-y-2">
            <p class="text-xs text-slate-500">Amostra da árvore 1. Cada quadro é uma linha original; <strong>×2</strong> indica quantas vezes ela entrou. Borda tracejada: ficou de fora.</p>
            <div id="rf-bootstrap-grid" class="grid grid-cols-5 sm:grid-cols-10 gap-1"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-4 space-y-2">
            <div id="rf-bootstrap-metrics" class="grid grid-cols-2 gap-2" aria-live="polite"></div>
            <div id="rf-bootstrap-trees" class="space-y-1 text-xs"></div>
            <p class="text-sm text-slate-600 dark:text-slate-300">Um sorteio isolado oscila. Com muitas linhas, a fração distinta esperada se aproxima de 63,2%: cada árvore deixa de ver, em média, perto de 36,8% do treino.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let size = 30;
      let draw = 1;

      function render() {
        const samples = bootstrapDraw(size, draw);
        const { counts } = samples[0];
        const inside = counts.filter(c => c > 0).length;
        pressChips(root, "rf-bootstrap-size", size);
        $("#rf-bootstrap-grid").innerHTML = counts.map((c, i) => `
          <div class="rounded-md border-2 text-center leading-tight ${c ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950" : "border-dashed border-amber-600"}">
            <span class="block text-[9px] text-slate-500">${i + 1}</span>
            <span class="block font-mono font-bold text-[11px]">${c ? `×${c}` : "fora"}</span>
          </div>
        `).join("");
        $("#rf-bootstrap-trees").innerHTML = samples.map((s, t) =>
          `<p class="text-slate-600 dark:text-slate-300"><strong>Árvore ${t + 1}:</strong> ${s.counts.filter(c => c > 0).length} linhas distintas, ${s.counts.filter(c => c === 0).length} de fora.</p>`
        ).join("");
        $("#rf-bootstrap-metrics").innerHTML =
          metric("Sorteios", counts.reduce((a, b) => a + b, 0), "igual ao treino")
          + metric("Distintas", `${inside} de ${size}`, percent(inside / size, 0))
          + metric("Esperado", percent(expectedUniqueFraction(size)), "1 − (1 − 1/n)ⁿ")
          + metric("Em 500 sorteios", percent(simulateUniqueFraction(size)), "fração média");
      }

      bindChips(root, "rf-bootstrap-size", value => { size = Number(value); render(); });
      $("#rf-bootstrap-draw").addEventListener("click", () => { draw++; render(); });
      return render;
    }
  };
}
