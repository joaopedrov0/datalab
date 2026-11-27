// Estação: recibos como transações, itemsets e suporte.

import { supportCount, searchSpace } from "../../../../../engine/associationRules.js";
import { ITEMS, RECEIPTS, nameOf, namesOf } from "../data.js";
import { STAGE_CLASS, BAR_CLASS, intro, card, percent, onChoice } from "../ui.js";

export function transactionsStation() {
  return {
    id: "demo-assoc-transacoes",
    title: "Recibos, itemsets e suporte",
    intro: intro("Cada recibo de um mercadinho é uma <strong>transação</strong>: o conjunto de itens levados juntos. Monte um <strong>itemset</strong> (um conjunto de itens) e veja em quantos recibos ele cabe inteiro."),
    stage: `
      <div id="assoc-transactions-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <span class="text-slate-500">Itens do conjunto:</span>
          <div class="flex flex-wrap gap-1" role="group" aria-label="Itens do conjunto">
            ${ITEMS.map(id => `<button type="button" data-assoc-tx-item="${id}" class="chip">${nameOf(id)}</button>`).join("")}
          </div>
          <button type="button" id="assoc-tx-clear" class="chip">Limpar</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-7">
            <table class="w-full text-xs text-center">
              <caption class="text-left text-slate-500 pb-1">A mesma base como tabela de presença: 1 quer dizer que o item está no recibo.</caption>
              <thead><tr class="border-b border-slate-300 dark:border-slate-700"><th class="text-left py-1">Recibo</th>${ITEMS.map(id => `<th>${nameOf(id)}</th>`).join("")}<th>Contém?</th></tr></thead>
              <tbody id="assoc-tx-rows"></tbody>
            </table>
          </div>
          <div id="assoc-tx-readout" class="fit-col fit-scroll lg:col-span-5 space-y-2" aria-live="polite"></div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const selected = new Set(["cafe", "pao"]);

      function render() {
        const items = ITEMS.filter(id => selected.has(id));
        root.querySelectorAll("[data-assoc-tx-item]").forEach(button => {
          button.setAttribute("aria-pressed", String(selected.has(button.getAttribute("data-assoc-tx-item"))));
        });

        $("#assoc-tx-rows").innerHTML = RECEIPTS.map((receipt, i) => {
          const match = items.length > 0 && items.every(item => receipt.includes(item));
          return `<tr class="border-b border-slate-100 dark:border-slate-800 ${match ? "bg-emerald-100 dark:bg-emerald-950 font-semibold" : ""}">
            <td class="text-left py-0.5">${i + 1}</td>
            ${ITEMS.map(id => `<td class="${selected.has(id) ? "underline decoration-indigo-500 decoration-2" : ""} ${receipt.includes(id) ? "" : "text-slate-400"}">${receipt.includes(id) ? 1 : 0}</td>`).join("")}
            <td>${items.length ? (match ? "sim" : "não") : "-"}</td></tr>`;
        }).join("");

        const space = searchSpace(ITEMS.length);
        if (!items.length) {
          $("#assoc-tx-readout").innerHTML = `<p class="text-sm">Escolha pelo menos um item.</p>`;
          return;
        }
        const count = supportCount(RECEIPTS, items);
        $("#assoc-tx-readout").innerHTML = [
          card(`Conjunto escolhido (${items.length}-itemset)`, namesOf(items), "um conjunto com k itens é um k-itemset"),
          card("Contagem de suporte", `${count} de ${RECEIPTS.length}`, "recibos que têm todos os itens escolhidos"),
          card("Suporte", percent(count / RECEIPTS.length), "contagem dividida pelo total de recibos"),
          `<p class="text-xs text-slate-500">Um recibo com itens a mais também conta. Quantidade, preço e ordem dos itens ficam de fora. Com ${ITEMS.length} produtos já existem ${space.itemsets} conjuntos não vazios.</p>`
        ].join("");
      }

      onChoice(root, "data-assoc-tx-item", id => {
        if (!id) return;
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        render();
      });
      $("#assoc-tx-clear").addEventListener("click", () => {
        selected.clear();
        render();
      });

      return render;
    }
  };
}
