// Estação: confiança alta com lift abaixo de 1, controlando a popularidade do consequente.

import { metricsFromCounts } from "../../../../../engine/associationRules.js";
import { STAGE_CLASS, BAR_CLASS, PANEL_CLASS, intro, bar, card, percent, decimal, integer, onChoice, markPressed } from "../ui.js";

export const TOTAL = 1000;
export const JUICE = 200;

export const BASE_RATE_PRESETS = [
  { id: "popular", name: "Pão popular", bread: 800, both: 150 },
  { id: "independent", name: "Sem relação", bread: 800, both: 160 },
  { id: "less-common", name: "Pão menos comum", bread: 300, both: 150 }
];

// Os recibos com os dois não passam de nenhum dos grupos, e a união não excede o total.
export const clampBoth = (both, bread) => Math.min(Math.max(both, Math.max(0, JUICE + bread - TOTAL)), Math.min(JUICE, bread));

export function baseRateStation() {
  return {
    id: "demo-assoc-confianca-engana",
    title: "Quando a confiança alta engana",
    intro: intro("Em 1.000 recibos de outra loja, 200 têm suco. Controle quantos recibos têm pão, no total e entre os que têm suco. A regra analisada é <strong>Suco → Pão</strong>."),
    stage: `
      <div id="assoc-baserate-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <label class="flex items-center gap-2">
            <span class="text-slate-500">Recibos com pão</span>
            <input id="assoc-br-bread" type="range" min="200" max="950" step="10" value="800" class="w-36 accent-indigo-600">
          </label>
          <label class="flex items-center gap-2">
            <span class="text-slate-500">Com suco e pão</span>
            <input id="assoc-br-both" type="range" min="0" max="${JUICE}" step="5" value="150" class="w-36 accent-indigo-600">
          </label>
          <div class="flex flex-wrap gap-1" role="group" aria-label="Situações prontas">
            ${BASE_RATE_PRESETS.map(p => `<button type="button" data-assoc-br-preset="${p.id}" class="chip">${p.name}</button>`).join("")}
          </div>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div id="assoc-br-bars" class="fit-col fit-scroll space-y-3" aria-live="polite"></div>
          <div id="assoc-br-table" class="fit-col fit-scroll space-y-3"></div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let bread = 800;
      let both = 150;

      function render() {
        const m = metricsFromCounts({ n: TOTAL, countA: JUICE, countB: bread, countBoth: both });
        $("#assoc-br-bread").value = String(bread);
        $("#assoc-br-both").value = String(both);
        const preset = BASE_RATE_PRESETS.find(p => p.bread === bread && p.both === both);
        markPressed(root, "data-assoc-br-preset", preset?.id || "");

        const difference = both * TOTAL - JUICE * bread;
        const reading = difference === 0
          ? "Lift igual a 1: o pão aparece nos recibos com suco na mesma proporção que no geral. A confiança só repete a popularidade do pão."
          : difference < 0
            ? "Lift abaixo de 1: nos recibos com suco, o pão é <strong>menos</strong> comum do que no geral, seja qual for o tamanho da confiança."
            : "Lift acima de 1: o pão é mais comum nos recibos com suco do que no geral. Isso descreve uma associação nestes recibos, não uma causa.";

        $("#assoc-br-bars").innerHTML = `
          ${bar(`Pão entre os ${JUICE} recibos com suco (confiança)`, m.confidence, percent(m.confidence))}
          ${bar(`Pão entre todos os ${integer(TOTAL)} recibos (suporte do pão)`, m.supportB, percent(m.supportB), "#d97706")}
          <div class="grid grid-cols-2 gap-2">
            ${card("Lift", decimal(m.lift), "confiança ÷ suporte do pão")}
            ${card("Suporte da regra", percent(m.support), `${both} de ${integer(TOTAL)} recibos`)}
          </div>
          <p class="text-sm ${PANEL_CLASS}">${reading}</p>
        `;

        const noJuice = TOTAL - JUICE;
        const cell = value => `<td class="font-mono py-1.5">${integer(value)}</td>`;
        $("#assoc-br-table").innerHTML = `
          <table class="w-full text-xs text-center">
            <caption class="text-left text-slate-500 pb-1">Tabela de contingência (recibos observados)</caption>
            <thead><tr class="border-b border-slate-300 dark:border-slate-700"><th></th><th>Com pão</th><th>Sem pão</th><th>Total</th></tr></thead>
            <tbody>
              <tr><th class="text-left">Com suco</th>${cell(both)}${cell(JUICE - both)}${cell(JUICE)}</tr>
              <tr><th class="text-left">Sem suco</th>${cell(bread - both)}${cell(noJuice - (bread - both))}${cell(noJuice)}</tr>
              <tr class="border-t border-slate-300 dark:border-slate-700"><th class="text-left">Total</th>${cell(bread)}${cell(TOTAL - bread)}${cell(TOTAL)}</tr>
            </tbody>
          </table>
          <p class="text-sm">Se suco e pão fossem independentes, a conta esperada seria <span class="font-mono">${JUICE} × ${bread} ÷ ${integer(TOTAL)} = ${integer(m.expectedBoth)}</span> recibos com os dois. Há <strong>${both}</strong>. O lift é o observado dividido pelo esperado.</p>
          <p class="text-xs text-slate-500">Entre os ${noJuice} recibos sem suco, ${percent((bread - both) / noJuice)} têm pão.</p>
        `;
      }

      $("#assoc-br-bread").addEventListener("input", e => {
        bread = Number(e.target.value);
        both = clampBoth(both, bread);
        render();
      });
      $("#assoc-br-both").addEventListener("input", e => {
        both = clampBoth(Number(e.target.value), bread);
        render();
      });
      onChoice(root, "data-assoc-br-preset", id => {
        const preset = BASE_RATE_PRESETS.find(p => p.id === id);
        if (!preset) return;
        ({ bread, both } = preset);
        render();
      });

      return render;
    }
  };
}
