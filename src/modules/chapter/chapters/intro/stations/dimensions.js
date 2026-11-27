// Estação interativa: o que acontece com as distâncias quando as variáveis se multiplicam.

import { randomDistances, distanceContrast, histogram } from "../../../../../engine/dimensionality.js";

export const DIMENSIONS = [1, 2, 3, 10, 30, 100, 300];

const percent = value => `${(value * 100).toFixed(0)}%`;

export function dimensionsStation() {
  return {
    id: "demo-dimensionalidade",
    title: "Muitas variáveis: quando tudo fica longe",
    intro: `
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
        Mais colunas parecem trazer mais informação, mas mudam a geometria dos dados. Sorteamos 500 pontos ao acaso e medimos a distância de cada um até um ponto de consulta. Aumente o número de variáveis.
      </p>
    `,
    stage: `
      <div id="dimensions-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div class="flex flex-wrap items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
          <label class="flex items-center gap-2 flex-1 min-w-[16rem]">
            <span class="text-slate-500">Variáveis (dimensões)</span>
            <input id="dim-slider" type="range" min="0" max="${DIMENSIONS.length - 1}" value="1" class="flex-1 max-w-sm accent-indigo-600">
            <span id="dim-value" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 w-10"></span>
          </label>
        </div>
        <span class="text-xs text-slate-500">Quantos pontos estão a cada distância, como fração da distância do ponto mais afastado</span>
        <div id="dim-histogram" class="fit-svg"></div>
        <div id="dim-readout" class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs" aria-live="polite"></div>
      </div>
    `,
    setup(container) {
      const $ = selector => container.querySelector(selector);
      let index = 1;

      function render() {
        const dimensions = DIMENSIONS[index];
        const distances = randomDistances(dimensions);
        const { farthest, ratio } = distanceContrast(distances);
        const counts = histogram(distances.map(d => d / farthest), 40, 1);
        const W = 760, H = 300, base = H - 28, left = 12, width = W - 24;
        const tallest = Math.max(...counts);

        $("#dim-value").textContent = String(dimensions);
        $("#dim-histogram").innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Histograma das distâncias em ${dimensions} dimensões">
            ${counts.map((count, i) => {
              const h = (count / tallest) * (base - 16);
              return `<rect x="${left + i * (width / 40) + 1}" y="${base - h}" width="${width / 40 - 2}" height="${h}" fill="#4f46e5" rx="2" />`;
            }).join("")}
            <line x1="${left}" y1="${base}" x2="${left + width}" y2="${base}" stroke="#94a3b8" />
            <line x1="${left + ratio * width}" y1="8" x2="${left + ratio * width}" y2="${base}" stroke="#059669" stroke-width="2.5" stroke-dasharray="6 4" />
            ${[0, 0.25, 0.5, 0.75, 1].map(t => `<text x="${left + t * width}" y="${H - 8}" text-anchor="${t === 0 ? "start" : t === 1 ? "end" : "middle"}" font-size="13" fill="#94a3b8">${percent(t)}</text>`).join("")}
          </svg>
        `;

        const card = (title, value, detail) => `
          <div class="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
            <span class="block text-slate-500">${title}</span>
            <span class="block font-mono font-bold text-base text-slate-900 dark:text-white">${value}</span>
            <span class="block text-[11px] text-slate-500">${detail}</span>
          </div>
        `;
        $("#dim-readout").innerHTML = [
          card("Vizinho mais próximo / mais distante", percent(ratio), "linha verde tracejada"),
          card("O mais distante está a quantas vezes o mais próximo", `${(1 / ratio).toFixed(1).replace(".", ",")}×`, "perto de 1×, a diferença quase some"),
          card("Leitura", ratio < 0.1 ? "Há vizinhos de verdade" : ratio < 0.5 ? "O contraste diminui" : "Todos ficam parecidos", "para métodos baseados em distância")
        ].join("");
      }

      $("#dim-slider").addEventListener("input", e => {
        index = Number(e.target.value);
        render();
      });

      return render;
    }
  };
}
