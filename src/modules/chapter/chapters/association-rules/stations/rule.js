// Estação: suporte, confiança e lift de uma regra e da regra invertida.

import { ruleMetrics } from "../../../../../engine/associationRules.js";
import { ITEMS, RECEIPTS, nameOf } from "../data.js";
import { STAGE_CLASS, BAR_CLASS, PANEL_CLASS, intro, bar, percent, decimal, onChoice, markPressed } from "../ui.js";

const group = (attribute, label) => `
  <div class="flex flex-wrap items-center gap-1" role="group" aria-label="${label}">
    <span class="text-slate-500">${label}:</span>
    ${ITEMS.map(id => `<button type="button" ${attribute}="${id}" class="chip">${nameOf(id)}</button>`).join("")}
  </div>
`;

export function ruleStation() {
  return {
    id: "demo-assoc-regra",
    title: "Uma regra, três medidas",
    intro: intro("A regra A → B se lê “nos recibos com A, também aparece B”. Escolha os dois lados, compare com a regra invertida e observe qual das medidas muda."),
    stage: `
      <div id="assoc-rule-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${group("data-assoc-rule-a", "Se leva (A)")}
          ${group("data-assoc-rule-b", "Também leva (B)")}
          <button type="button" id="assoc-rule-swap" class="chip">Inverter a regra</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div id="assoc-rule-bars" class="fit-col fit-scroll space-y-3" aria-live="polite"></div>
          <div id="assoc-rule-table" class="fit-col fit-scroll space-y-3"></div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let a = "manteiga";
      let b = "pao";

      function render() {
        markPressed(root, "data-assoc-rule-a", a);
        markPressed(root, "data-assoc-rule-b", b);
        if (a === b) {
          $("#assoc-rule-bars").innerHTML = `<p class="text-sm">Antecedente e consequente não podem ter item em comum. Escolha outro.</p>`;
          $("#assoc-rule-table").innerHTML = "";
          return;
        }
        const forward = ruleMetrics(RECEIPTS, [a], [b]);
        const backward = ruleMetrics(RECEIPTS, [b], [a]);
        const difference = forward.countBoth * forward.n - forward.countA * forward.countB;

        $("#assoc-rule-bars").innerHTML = `
          <h4 class="text-sm font-bold text-slate-900 dark:text-white">${nameOf(a)} → ${nameOf(b)}</h4>
          ${bar(`Suporte: recibos com os dois, entre os ${forward.n}`, forward.support, `${forward.countBoth}/${forward.n} = ${percent(forward.support)}`, "#059669")}
          ${bar(`Confiança: recibos com ${nameOf(b)}, entre os ${forward.countA} com ${nameOf(a)}`, forward.confidence, `${forward.countBoth}/${forward.countA} = ${percent(forward.confidence)}`)}
          ${bar(`Base de comparação: ${nameOf(b)} em todos os recibos`, forward.supportB, `${forward.countB}/${forward.n} = ${percent(forward.supportB)}`, "#d97706")}
          <p class="text-sm ${PANEL_CLASS}">Lift = confiança ÷ base = ${percent(forward.confidence)} ÷ ${percent(forward.supportB)} = <strong>${decimal(forward.lift)}</strong>. ${
            difference === 0
              ? `Saber que há ${nameOf(a)} não muda a proporção de ${nameOf(b)}.`
              : difference > 0
                ? `Nos recibos com ${nameOf(a)}, ${nameOf(b)} é mais comum do que no geral.`
                : `Nos recibos com ${nameOf(a)}, ${nameOf(b)} é menos comum do que no geral.`
          }</p>
        `;

        const row = (label, x, y) => `<tr class="border-b border-slate-100 dark:border-slate-800"><th class="text-left py-1.5 font-semibold">${label}</th><td class="font-mono">${x}</td><td class="font-mono">${y}</td><td class="text-slate-500">${x === y ? "igual" : "muda"}</td></tr>`;
        $("#assoc-rule-table").innerHTML = `
          <table class="w-full text-xs text-center">
            <thead><tr class="border-b border-slate-300 dark:border-slate-700"><th class="text-left py-1">Medida</th><th>${nameOf(a)} → ${nameOf(b)}</th><th>${nameOf(b)} → ${nameOf(a)}</th><th>Ao inverter</th></tr></thead>
            <tbody>
              ${row("Suporte", percent(forward.support), percent(backward.support))}
              ${row("Confiança", percent(forward.confidence), percent(backward.confidence))}
              ${row("Lift", decimal(forward.lift), decimal(backward.lift))}
            </tbody>
          </table>
          <p class="text-xs text-slate-500">O numerador das duas confianças é o mesmo (${forward.countBoth} recibos). O que muda é o grupo olhado: ${forward.countA} recibos com ${nameOf(a)} ou ${backward.countA} com ${nameOf(b)}. Se os dois grupos têm o mesmo tamanho, as confianças coincidem. Suporte e lift nunca dependem do sentido.</p>
          <p class="text-xs text-slate-500">Experimente Café → Pão e Leite → Pão: confiança acima de 50% com lift abaixo de 1.</p>
        `;
      }

      onChoice(root, "data-assoc-rule-a", id => { a = id || a; render(); });
      onChoice(root, "data-assoc-rule-b", id => { b = id || b; render(); });
      $("#assoc-rule-swap").addEventListener("click", () => {
        [a, b] = [b, a];
        render();
      });

      return render;
    }
  };
}
