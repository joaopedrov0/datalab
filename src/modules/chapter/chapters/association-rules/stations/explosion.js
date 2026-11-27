// Estação: quantos conjuntos e regras existem quando o catálogo cresce.

import { searchSpace } from "../../../../../engine/associationRules.js";
import { STAGE_CLASS, BAR_CLASS, PANEL_CLASS, intro, card, decimal, integer } from "../ui.js";

export const PRODUCT_STEPS = [3, 5, 6, 10, 20, 30, 50, 100];
export const CHECKS_PER_SECOND = 1e9;

// Números enormes saem em notação científica; os demais, por extenso.
export function describeBig(value) {
  const digits = value.toString();
  if (digits.length <= 12) return integer(Number(value));
  const exponent = digits.length - 1;
  return `≈ ${decimal(Number(value) / 10 ** exponent, 2)} × 10^${exponent}`;
}

export function describeTime(count) {
  const seconds = Number(count) / CHECKS_PER_SECOND;
  if (seconds < 1) return "menos de 1 segundo";
  if (seconds < 3600) return `cerca de ${decimal(seconds, 1)} segundos`;
  const years = seconds / (365.25 * 24 * 3600);
  if (years < 1) return `cerca de ${decimal(seconds / 86400, 1)} dias`;
  if (years < 1e6) return `cerca de ${integer(Math.round(years))} anos`;
  const exponent = Math.floor(Math.log10(years));
  return `cerca de ${decimal(years / 10 ** exponent, 1)} × 10^${exponent} anos`;
}

export function explosionStation() {
  return {
    id: "demo-assoc-explosao",
    title: "A explosão de combinações",
    intro: intro("Calcular as medidas de uma regra é fácil. O problema é a quantidade de regras possíveis. Aumente o número de produtos do catálogo."),
    stage: `
      <div id="assoc-explosion-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <label class="flex items-center gap-2 flex-1 min-w-[16rem]">
            <span class="text-slate-500">Produtos no catálogo (d)</span>
            <input id="assoc-ex-slider" type="range" min="0" max="${PRODUCT_STEPS.length - 1}" value="2" class="flex-1 max-w-sm accent-indigo-600">
            <span id="assoc-ex-value" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 w-10"></span>
          </label>
        </div>
        <span class="block text-xs text-slate-500">Barras em escala logarítmica. A marca 10^k vale 1 seguido de k zeros, e cada marca é um milhão de vezes a anterior.</span>
        <div id="assoc-ex-chart" class="fit-svg"></div>
        <div id="assoc-ex-readout" class="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-live="polite"></div>
        <p id="assoc-ex-note" class="text-sm ${PANEL_CLASS}"></p>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let index = 2;
      // Escala fixa, para as barras crescerem de um passo para o outro.
      const MAX_LOG = 48;
      const TICKS = [0, 6, 12, 18, 24, 30, 36, 42, 48];

      function render() {
        const space = searchSpace(PRODUCT_STEPS[index]);
        $("#assoc-ex-value").textContent = String(space.items);
        const W = 760, H = 220, left = 130, width = W - left - 28;
        const rows = [
          { name: "Pares de itens", value: space.pairs, color: "#059669" },
          { name: "Itemsets", value: space.itemsets, color: "#4f46e5" },
          { name: "Regras", value: space.rules, color: "#d97706" }
        ];
        $("#assoc-ex-chart").innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Com ${space.items} produtos: ${rows.map(r => `${r.name}, ${describeBig(BigInt(r.value))}`).join("; ")}">
            ${TICKS.map(t => `<line x1="${left + (t / MAX_LOG) * width}" y1="6" x2="${left + (t / MAX_LOG) * width}" y2="${H - 26}" stroke="#94a3b8" stroke-opacity="0.35" /><text x="${left + (t / MAX_LOG) * width}" y="${H - 8}" text-anchor="middle" font-size="13" fill="#94a3b8">10^${t}</text>`).join("")}
            ${rows.map((row, i) => {
              const length = Math.max(3, (Math.log10(Number(row.value)) / MAX_LOG) * width);
              return `<text x="${left - 10}" y="${38 + i * 62}" text-anchor="end" font-size="14" fill="#64748b">${row.name}</text><rect x="${left}" y="${18 + i * 62}" width="${length}" height="30" rx="4" fill="${row.color}" />`;
            }).join("")}
          </svg>
        `;
        $("#assoc-ex-readout").innerHTML = [
          card("Pares de itens", integer(space.pairs), "d(d−1)/2: cresce com o quadrado de d"),
          card("Itemsets não vazios", describeBig(space.itemsets), "2^d − 1: mais que dobra a cada produto novo"),
          card("Regras possíveis", describeBig(space.rules), "3^d − 2^(d+1) + 1")
        ].join("");
        $("#assoc-ex-note").textContent = `Supondo 1 bilhão de itemsets conferidos por segundo (uma hipótese otimista), olhar todos levaria ${describeTime(space.itemsets)}. Em catálogos grandes, é preciso descartar quase tudo sem olhar.`;
      }

      $("#assoc-ex-slider").addEventListener("input", e => {
        index = Number(e.target.value);
        render();
      });

      return render;
    }
  };
}
