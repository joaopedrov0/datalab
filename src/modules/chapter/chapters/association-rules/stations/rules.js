// Estação: gerar regras a partir de um conjunto frequente.

import { apriori, rulesFromItemset, generateRules, meetsConfidence, itemsetKey } from "../../../../../engine/associationRules.js";
import { RECEIPTS, namesOf } from "../data.js";
import { STAGE_CLASS, BAR_CLASS, PANEL_CLASS, intro, percent, decimal, onChoice, markPressed } from "../ui.js";

export const RULES_MIN_COUNT = 3;

export function rulesStation() {
  const result = apriori(RECEIPTS, { minCount: RULES_MIN_COUNT });
  const sources = result.frequent.filter(f => f.items.length > 1).sort((a, b) => b.items.length - a.items.length);
  const totalRules = generateRules(result, { minConfidence: 0 }).length;

  return {
    id: "demo-assoc-gerar-regras",
    title: "Dos conjuntos frequentes às regras",
    intro: intro(`Cada conjunto frequente é dividido em antecedente e consequente de todas as formas. A base não precisa ser lida de novo, porque as contagens do Apriori (mínimo de ${RULES_MIN_COUNT} recibos) bastam.`),
    stage: `
      <div id="assoc-rules-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <label class="flex items-center gap-2">
            <span class="text-slate-500">Confiança mínima</span>
            <input id="assoc-gr-conf" type="range" min="0" max="100" step="5" value="70" class="w-40 accent-indigo-600">
            <span id="assoc-gr-conf-value" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 w-10"></span>
          </label>
          <span id="assoc-gr-total" class="text-slate-500" aria-live="polite"></span>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-4 space-y-1">
            <span class="block text-xs text-slate-500">Conjunto frequente de origem (recibos)</span>
            <div class="flex flex-col items-start gap-1 text-xs" role="group" aria-label="Conjunto frequente de origem">
              ${sources.map(s => `<button type="button" data-assoc-gr-source="${s.items.join(",")}" class="chip">${namesOf(s.items)} (${s.count})</button>`).join("")}
            </div>
          </div>
          <div id="assoc-gr-detail" class="fit-col fit-scroll lg:col-span-8 space-y-2" aria-live="polite"></div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let source = sources[0].items;
      let minConfidence = 0.7;

      function render() {
        markPressed(root, "data-assoc-gr-source", source.join(","));
        $("#assoc-gr-conf-value").textContent = percent(minConfidence, 0);
        // Primeiro os antecedentes maiores: é a ordem em que as regras são geradas.
        const rules = rulesFromItemset(result, source)
          .sort((a, b) => b.antecedent.length - a.antecedent.length || b.confidence - a.confidence);
        const passing = generateRules(result, { minConfidence }).length;
        $("#assoc-gr-total").textContent = `Somando todos os conjuntos, passam ${passing} de ${totalRules} regras.`;

        $("#assoc-gr-detail").innerHTML = `
          <p class="text-sm">{${namesOf(source)}} está em <strong>${result.counts.get(itemsetKey(source))}</strong> recibos e gera ${rules.length} regras, todas com o mesmo suporte.</p>
          <table class="w-full text-xs">
            <thead><tr class="border-b border-slate-300 dark:border-slate-700 text-left"><th class="py-1">Regra</th><th>Confiança</th><th>Lift</th><th>Passa?</th></tr></thead>
            <tbody>${rules.map(rule => {
              const ok = meetsConfidence(rule, minConfidence);
              return `<tr class="border-b border-slate-100 dark:border-slate-800 ${ok ? "font-semibold" : "text-slate-500"}">
                <td class="py-1">${namesOf(rule.antecedent)} → ${namesOf(rule.consequent)}</td>
                <td class="font-mono">${rule.countBoth}/${rule.countA} = ${percent(rule.confidence)}</td>
                <td class="font-mono">${decimal(rule.lift)}</td>
                <td>${ok ? "✓ sim" : "× não"}</td></tr>`;
            }).join("")}</tbody>
          </table>
          <p class="text-xs ${PANEL_CLASS}">${source.length > 2
            ? "Passar um item do antecedente para o consequente deixa o antecedente menos exigente: ele aparece em tantos recibos ou mais. Com o mesmo numerador, a confiança não sobe. Se uma regra falha, também falham as que têm o antecedente contido no dela."
            : "Um par gera só os dois sentidos. O lift é o mesmo; a confiança muda conforme a frequência do item que está no antecedente. Escolha o trio para ver outra propriedade."}</p>
        `;
      }

      $("#assoc-gr-conf").addEventListener("input", e => {
        minConfidence = Number(e.target.value) / 100;
        render();
      });
      onChoice(root, "data-assoc-gr-source", value => {
        if (!value) return;
        source = value.split(",");
        render();
      });

      return render;
    }
  };
}
