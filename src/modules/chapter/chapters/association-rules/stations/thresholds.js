// Estação: efeito dos limiares numa base maior, incluindo o problema do item raro.

import { apriori, generateRules, itemsetKey, searchSpace } from "../../../../../engine/associationRules.js";
import { storeReceipts, STORE_PRODUCTS, STORE_LINKS, STORE_SIZE, nameOf, namesOf } from "../data.js";
import { STAGE_CLASS, BAR_CLASS, PANEL_CLASS, intro, card, percent, decimal, integer, onChoice, markPressed } from "../ui.js";

export const SUPPORT_CHOICES = [0.2, 0.1, 0.05, 0.02, 0.01, 0.005];
export const CONFIDENCE_CHOICES = [0.3, 0.5, 0.7];
export const MIN_LIFT = 1.2;
const SHOWN = 7;

export function thresholdsStation() {
  let receipts = null;
  const mined = new Map();

  return {
    id: "demo-assoc-limiares",
    title: "Escolher os limiares",
    intro: intro(`Agora são ${integer(STORE_SIZE)} recibos sintéticos com ${STORE_PRODUCTS.length} produtos. Baixe o suporte mínimo aos poucos e veja o que aparece, quanto trabalho isso custa e quantas regras sobram para ler.`),
    stage: `
      <div id="assoc-thresholds-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Suporte mínimo">
            <span class="text-slate-500">Suporte mín.:</span>
            ${SUPPORT_CHOICES.map(v => `<button type="button" data-assoc-th-support="${v}" class="chip">${percent(v, v < 0.01 ? 1 : 0)}</button>`).join("")}
          </div>
          <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Confiança mínima">
            <span class="text-slate-500">Confiança mín.:</span>
            ${CONFIDENCE_CHOICES.map(v => `<button type="button" data-assoc-th-confidence="${v}" class="chip">${percent(v, 0)}</button>`).join("")}
          </div>
          <label class="flex items-center gap-2 cursor-pointer"><input id="assoc-th-lift" type="checkbox" class="accent-indigo-600"><span>Exigir lift de ${decimal(MIN_LIFT, 1)} ou mais</span></label>
          <label class="flex items-center gap-2 cursor-pointer"><input id="assoc-th-reveal" type="checkbox" class="accent-indigo-600"><span>Revelar as ligações programadas</span></label>
        </div>
        <div id="assoc-th-cards" class="grid grid-cols-2 lg:grid-cols-4 gap-2" aria-live="polite"></div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div id="assoc-th-rules" class="fit-col fit-scroll lg:col-span-8"></div>
          <div id="assoc-th-notes" class="fit-col fit-scroll lg:col-span-4 space-y-2 text-xs"></div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let minSupport = 0.1;
      let minConfidence = 0.5;
      let useLift = false;
      let reveal = false;

      function mine(value) {
        receipts ||= storeReceipts();
        if (!mined.has(value)) mined.set(value, apriori(receipts, { minSupport: value }));
        return mined.get(value);
      }

      function render() {
        markPressed(root, "data-assoc-th-support", minSupport);
        markPressed(root, "data-assoc-th-confidence", minConfidence);
        const result = mine(minSupport);
        const rules = generateRules(result, { minConfidence, minLift: useLift ? MIN_LIFT : 0 });

        $("#assoc-th-cards").innerHTML = [
          card("Mínimo em recibos", integer(result.minCount), `de ${integer(result.n)}`),
          card("Conjuntos contados", integer(result.counted), `de ${integer(Number(searchSpace(STORE_PRODUCTS.length).itemsets))} possíveis`),
          card("Conjuntos frequentes", integer(result.frequent.length), "com um ou mais itens"),
          card("Regras que passam", integer(rules.length), useLift ? "com o filtro de lift" : "sem filtro de lift")
        ].join("");

        $("#assoc-th-rules").innerHTML = rules.length ? `
          <table class="w-full text-xs">
            <caption class="text-left text-slate-500 pb-1">${rules.length > SHOWN ? `As ${SHOWN} de maior lift, entre ${integer(rules.length)}` : "Todas as regras que passam, por lift"}</caption>
            <thead><tr class="border-b border-slate-300 dark:border-slate-700 text-left"><th class="py-1">Regra</th><th>Recibos</th><th>Suporte</th><th>Confiança</th><th>Lift</th></tr></thead>
            <tbody>${rules.slice(0, SHOWN).map(rule => `<tr class="border-b border-slate-100 dark:border-slate-800"><td class="py-1">${namesOf(rule.antecedent)} → ${namesOf(rule.consequent)}</td><td class="font-mono">${rule.countBoth}</td><td class="font-mono">${percent(rule.support)}</td><td class="font-mono">${percent(rule.confidence, 0)}</td><td class="font-mono">${decimal(rule.lift)}</td></tr>`).join("")}</tbody>
          </table>
        ` : `<p class="text-sm">Nenhuma regra passa por estes limiares.</p>`;

        const status = STORE_LINKS.map(link => {
          const found = result.counts.has(itemsetKey([link.from, link.to]));
          return `<li>${nameOf(link.from)} e ${nameOf(link.to)}: <strong>${found ? "o par é frequente" : "o par ficou de fora"}</strong></li>`;
        }).join("");
        $("#assoc-th-notes").innerHTML = reveal ? `
          <p>Os produtos são sorteados de forma independente, exceto por três ligações programadas:</p>
          <ul class="list-disc pl-4 space-y-1">${status}</ul>
          <p class="${PANEL_CLASS}">Queijo curado e geleia são raros. Um suporte mínimo alto elimina o par antes de qualquer cálculo de confiança ou lift.</p>
          <p>Uma regra cujos itens não se ligam por nenhuma dessas três relações deve o seu resultado ao sorteio ou à popularidade do consequente.</p>
        ` : `
          <p class="${PANEL_CLASS}">Compare 10% com 5% e depois com 1%. O que muda na lista? Quando ela deixa de caber numa leitura atenta?</p>
          <p>Em 10%, marque o filtro de lift e veja o que acontece com as regras.</p>
        `;
      }

      onChoice(root, "data-assoc-th-support", value => {
        minSupport = Number(value) || minSupport;
        render();
      });
      onChoice(root, "data-assoc-th-confidence", value => {
        minConfidence = Number(value) || minConfidence;
        render();
      });
      $("#assoc-th-lift").addEventListener("change", e => { useLift = e.target.checked; render(); });
      $("#assoc-th-reveal").addEventListener("change", e => { reveal = e.target.checked; render(); });

      return render;
    }
  };
}
