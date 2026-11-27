// Estação: o ponto de partida muda o resultado; k-means++ e várias partidas.

import { INITIALIZERS, runKMeans, kMeans } from "../../../../../engine/clustering.js";
import { initData } from "../data.js";
import { scatterSvg, integer } from "../scatter.js";
import { intro, STAGE_CLASS, BAR_CLASS, chipGroup, onChips, pressChips, card, note } from "../ui.js";

export const INIT_K = 5;
export const INIT_RUNS = 200;
export const SHOWN_SEEDS = 12;
export const INIT_METHODS = [["random", "Aleatória"], ["k-means++", "k-means++"]];

const cache = new Map();
const memo = (key, build) => {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
};

export function singleStart(method, seed) {
  const { points } = initData();
  const starts = INITIALIZERS[method](points, INIT_K, seed);
  return { points, starts, ...runKMeans(points, starts) };
}

export const bestInertia = () => memo("best", () => kMeans(initData().points, INIT_K, { restarts: 50 }).inertia);

export const reachedBest = inertia => inertia <= bestInertia() * 1.001;

export const manyStarts = method => memo(method, () => {
  const inertias = Array.from({ length: INIT_RUNS }, (_, i) => singleStart(method, i + 1).inertia);
  return { inertias, hits: inertias.filter(reachedBest).length };
});

function stripSvg(selectedMethod, current) {
  const max = Math.max(...INIT_METHODS.flatMap(([id]) => manyStarts(id).inertias));
  const W = 420, H = 124;
  const sx = v => 12 + (v / max) * (W - 24);
  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Inércia final de ${INIT_RUNS} partidas de cada método">
      ${INIT_METHODS.map(([id, name], row) => {
        const y = 28 + row * 42;
        return `<text x="12" y="${y - 12}" font-size="12" font-weight="${id === selectedMethod ? 700 : 400}" fill="#94a3b8">${name}</text>` +
          manyStarts(id).inertias.map((v, i) => `<circle cx="${sx(v)}" cy="${y + ((i * 7) % 17) - 8}" r="2.6" fill="${row ? "#d97706" : "#4f46e5"}" fill-opacity="0.45" />`).join("");
      }).join("")}
      <line x1="${sx(current)}" y1="4" x2="${sx(current)}" y2="${H - 20}" stroke="#059669" stroke-width="2.5" stroke-dasharray="5 3" />
      <text x="12" y="${H - 4}" font-size="12" fill="#94a3b8">inércia final: 0</text>
      <text x="${W - 12}" y="${H - 4}" text-anchor="end" font-size="12" fill="#94a3b8">${integer(max)}</text>
    </svg>
  `;
}

export function initStation() {
  return {
    id: "clu-demo-partida",
    title: "Onde começar muda o fim",
    intro: intro("Há cinco nuvens e k = 5. O K-means pode parar em uma solução bem pior que outra. Troque o sorteio e compare centros iniciais aleatórios com o <strong>k-means++</strong>, que favorece centros afastados uns dos outros."),
    stage: `
      <div id="clu-init-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Partida", "data-clu-init-method", INIT_METHODS)}
          <div class="flex items-center gap-2">
            <button type="button" id="clu-init-prev" class="chip" aria-label="Sorteio anterior">Anterior</button>
            <span id="clu-init-seed" class="font-mono" aria-live="polite"></span>
            <button type="button" id="clu-init-next" class="chip" aria-label="Próximo sorteio">Próximo</button>
          </div>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-7"><div id="clu-init-plot" class="fit-svg"></div></div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-3 text-xs">
            <div id="clu-init-cards" class="grid grid-cols-2 gap-2" aria-live="polite"></div>
            <span class="block text-slate-500">${INIT_RUNS} partidas de cada método (linha verde: a atual)</span>
            <div id="clu-init-strip"></div>
            <div id="clu-init-summary"></div>
            ${note("Quadrados tracejados: centros iniciais. Uma proteção comum é repetir com várias partidas e ficar com a de menor inércia.")}
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let method = "random";
      let seed = 1;

      function render() {
        const run = singleStart(method, seed);
        pressChips(root, "data-clu-init-method", method);
        $("#clu-init-seed").textContent = `sorteio ${seed} de ${SHOWN_SEEDS}`;
        $("#clu-init-plot").innerHTML = scatterSvg({
          points: run.points, labels: run.labels, centroids: run.centroids, starts: run.starts,
          label: `Resultado do sorteio ${seed}`
        });
        $("#clu-init-cards").innerHTML =
          card("Inércia final", integer(run.inertia), reachedBest(run.inertia) ? "é a menor encontrada" : `a menor encontrada é ${integer(bestInertia())}`) +
          card("Atualizações até parar", String(run.iterations), "parar não garante a melhor solução");
        $("#clu-init-strip").innerHTML = stripSvg(method, run.inertia);
        $("#clu-init-summary").innerHTML = `
          <table class="w-full text-left">
            <thead><tr class="text-slate-500"><th class="font-normal">Método</th><th class="font-normal text-right">Chegaram à menor inércia</th></tr></thead>
            <tbody>${INIT_METHODS.map(([id, name]) => `
              <tr class="border-t border-slate-100 dark:border-slate-800"><td class="py-1">${name}</td><td class="py-1 text-right font-mono">${manyStarts(id).hits} de ${INIT_RUNS}</td></tr>`).join("")}
            </tbody>
          </table>`;
      }

      onChips(root, "data-clu-init-method", value => { method = value || method; render(); });
      $("#clu-init-prev").addEventListener("click", () => { seed = seed === 1 ? SHOWN_SEEDS : seed - 1; render(); });
      $("#clu-init-next").addEventListener("click", () => { seed = seed === SHOWN_SEEDS ? 1 : seed + 1; render(); });

      return render;
    }
  };
}
