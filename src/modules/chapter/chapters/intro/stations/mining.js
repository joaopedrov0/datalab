// Estação interativa: consultar uma hipótese versus minerar todos os pares.

import { PRODUCTS, generateOrders, pairStats, minePairs, isPlanted } from "../../../../../engine/baskets.js";

// O primeiro sorteio foi escolhido porque, com 40 pedidos, o par campeão é fruto do acaso.
export const MINING_SEEDS = [21, 3, 11, 7, 29];
export const ORDER_COUNTS = [40, 400, 2000];

const nameOf = id => PRODUCTS.find(p => p.id === id)?.name || id;
const optionsFor = selected => PRODUCTS.map(p => `<option value="${p.id}" ${p.id === selected ? "selected" : ""}>${p.name}</option>`).join("");

export function miningStation() {
  return {
    id: "demo-consultar-minerar",
    title: "Consultar ou minerar?",
    intro: `
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
        Numa consulta, você já sabe o que perguntar. Na mineração, o computador testa muitas possibilidades e aponta as que se destacam. Compare as duas nos pedidos de uma loja e depois mude a quantidade de dados.
      </p>
    `,
    stage: `
      <div id="mining-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div class="flex flex-wrap items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
          <span class="text-slate-500">Pedidos na base:</span>
          <div class="inline-flex gap-1" role="group" aria-label="Quantidade de pedidos">
            ${ORDER_COUNTS.map(n => `<button type="button" data-order-count="${n}" class="chip">${n}</button>`).join("")}
          </div>
          <button type="button" id="mining-resample" class="chip">Sortear outra amostra</button>
          <label class="flex items-center gap-2 ml-auto cursor-pointer">
            <input id="mining-reveal" type="checkbox" class="accent-indigo-600">
            <span>Revelar a relação que existe de verdade nestes dados sintéticos</span>
          </label>
        </div>

        <div class="fit-grid grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="fit-col fit-scroll space-y-3">
            <h4 class="text-sm font-bold text-slate-900 dark:text-white">Consulta: você traz a pergunta</h4>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span>Quantos pedidos têm</span>
              <select id="mining-a" class="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">${optionsFor("fone")}</select>
              <span>e</span>
              <select id="mining-b" class="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">${optionsFor("cabo")}</select>
              <span>juntos?</span>
            </div>
            <div id="mining-answer" class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-sm" aria-live="polite"></div>
            <div class="space-y-1">
              <span class="block text-xs text-slate-500">Primeiros pedidos da base</span>
              <ol id="mining-orders" class="text-xs font-mono space-y-0.5 text-slate-600 dark:text-slate-300"></ol>
            </div>
          </div>

          <div class="fit-col fit-scroll space-y-2">
            <h4 class="text-sm font-bold text-slate-900 dark:text-white">Mineração: o computador testa os ${(PRODUCTS.length * (PRODUCTS.length - 1)) / 2} pares</h4>
            <p class="text-xs text-slate-500">"2,0×" quer dizer: os dois aparecem juntos o dobro do esperado se um não dependesse do outro. Só entram pares vistos em pelo menos 2 pedidos.</p>
            <ol id="mining-ranking" class="space-y-1"></ol>
            <p id="mining-reading" class="text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-800" aria-live="polite"></p>
          </div>
        </div>
      </div>
    `,
    setup(container) {
      const $ = selector => container.querySelector(selector);
      let count = ORDER_COUNTS[0];
      let seedIndex = 0;
      let reveal = false;

      const decimal = value => value.toFixed(1).replace(".", ",");

      function render() {
        const orders = generateOrders(count, MINING_SEEDS[seedIndex]);
        const a = $("#mining-a").value || "fone";
        const b = $("#mining-b").value || "cabo";

        container.querySelectorAll("[data-order-count]").forEach(button => {
          button.setAttribute("aria-pressed", String(Number(button.getAttribute("data-order-count")) === count));
        });

        if (a === b) {
          $("#mining-answer").textContent = "Escolha dois produtos diferentes.";
        } else {
          const stats = pairStats(orders, a, b);
          $("#mining-answer").innerHTML = `<strong>${stats.together}</strong> de ${count} pedidos têm ${nameOf(a)} e ${nameOf(b)}. A resposta é exata, mas só cobre o par que você escolheu.`;
        }

        $("#mining-orders").innerHTML = orders.slice(0, 5).map((order, i) =>
          `<li>#${i + 1} ${[...order].map(nameOf).join(", ") || "(sem acessórios)"}</li>`
        ).join("");

        const top = minePairs(orders).slice(0, 6);
        const scale = Math.max(...top.map(p => p.ratio), 1);
        $("#mining-ranking").innerHTML = top.map(pair => `
          <li class="rank-row ${reveal && isPlanted(pair) ? "is-planted" : ""}">
            <span class="w-40 shrink-0">${nameOf(pair.a)} + ${nameOf(pair.b)}</span>
            <span class="flex-1 h-2 rounded bg-slate-200 dark:bg-slate-700 overflow-hidden"><span class="block h-full bg-indigo-600" style="width:${(pair.ratio / scale) * 100}%"></span></span>
            <span class="font-mono w-11 text-right">${decimal(pair.ratio)}×</span>
            <span class="font-mono w-20 text-right text-slate-500">${pair.together} pedidos</span>
          </li>
        `).join("");

        const winner = top[0];
        const reading = !winner
          ? "Nenhum par apareceu o suficiente nesta amostra."
          : !reveal
            ? "Antes de revelar: você apostaria que o primeiro da lista é um padrão de verdade? Olhe quantos pedidos o sustentam."
            : isPlanted(winner)
              ? `O primeiro da lista é a relação plantada (marcada em verde). Os demais pares são variação do acaso: nenhum foi programado.`
              : `Nesta amostra, o campeão (${nameOf(winner.a)} + ${nameOf(winner.b)}, ${winner.together} pedidos) é puro acaso. A relação plantada é Celular + Capinha.`;
        $("#mining-reading").textContent = reading;
      }

      container.querySelectorAll("[data-order-count]").forEach(button => {
        button.addEventListener("click", () => {
          count = Number(button.getAttribute("data-order-count"));
          render();
        });
      });
      $("#mining-resample").addEventListener("click", () => {
        seedIndex = (seedIndex + 1) % MINING_SEEDS.length;
        render();
      });
      $("#mining-reveal").addEventListener("change", e => {
        reveal = e.target.checked;
        render();
      });
      $("#mining-a").addEventListener("change", render);
      $("#mining-b").addEventListener("change", render);

      return render;
    }
  };
}
