// Estação interativa: colunas irrelevantes atrapalham a distância, e prever custa caro.

import { makeCrescents, pipelineAccuracy } from "../../../../../engine/knn.js";
import { pct, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, BOX_CLASS, BLUE, GRAY, introText, chips, bindChips, pressChips, svgText } from "./shared.js";

export const NOISE_COUNTS = [0, 2, 4, 8, 16, 32];
export const NOISE_SEEDS = 10;
export const BASE_SIZES = [1000, 100000, 10000000];

export function noiseExperiment(columns, k) {
  const keys = ["x", "y", ...Array.from({ length: columns }, (_, j) => `n${j + 1}`)];
  const scores = Array.from({ length: NOISE_SEEDS }, (_, i) => {
    const rows = makeCrescents({ size: 240, noise: 0.2, seed: i + 1, noiseColumns: columns });
    return pipelineAccuracy(rows.slice(0, 140), rows.slice(140), { keys, k });
  });
  return {
    columns,
    mean: scores.reduce((s, v) => s + v, 0) / scores.length,
    min: Math.min(...scores),
    max: Math.max(...scores)
  };
}

// Busca por força bruta: uma distância por exemplo guardado, para cada consulta.
export const bruteForceCost = (examples, features, queries = 1) => ({
  distances: examples * queries,
  differences: examples * features * queries,
  storedValues: examples * features
});

const big = value => value.toLocaleString("pt-BR");

export function limitsStation() {
  return {
    id: "demo-knn-limites",
    title: "Onde o KNN sofre",
    intro: introText("Acrescente colunas de puro ruído, sem relação com a classe. Mesmo padronizadas, elas entram na distância como as duas úteis. Cada nova quantidade escolhida acrescenta um ponto à curva."),
    stage: `
      <div id="knn-limites-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("noise", "Colunas de ruído", NOISE_COUNTS.map(n => [n, n]))}
          ${chips("noisek", "K", [1, 5, 15].map(k => [k, k]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-7 space-y-2">
            <p class="text-[11px] text-slate-500">Acurácia média de teste em ${NOISE_SEEDS} sorteios; a barra vertical vai do pior ao melhor.</p>
            <div id="knn-limites-plot" class="fit-svg ${BOX_CLASS}"></div>
            <div id="knn-limites-result" class="${PANEL_CLASS}" aria-live="polite"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <div class="text-xs">${chips("size", "Exemplos guardados", BASE_SIZES.map(n => [n, big(n)]))}</div>
            <div id="knn-limites-cost" class="${PANEL_CLASS} space-y-1"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let columns = 0;
      let k = 5;
      let size = BASE_SIZES[0];
      const measured = new Map();

      function render() {
        pressChips(root, "noise", columns);
        pressChips(root, "noisek", k);
        pressChips(root, "size", size);
        const key = `${k}-${columns}`;
        if (!measured.has(key)) measured.set(key, noiseExperiment(columns, k));
        const now = measured.get(key);

        const w = 520;
        const h = 240;
        const sx = i => 66 + (i / (NOISE_COUNTS.length - 1)) * (w - 90);
        const sy = v => h - 30 - ((v - 0.4) / 0.6) * (h - 46);
        const points = NOISE_COUNTS
          .map((n, i) => ({ i, result: measured.get(`${k}-${n}`) }))
          .filter(p => p.result)
          .map(p => ({ i: p.i, ...p.result }));
        $("#knn-limites-plot").innerHTML = `
          <svg viewBox="0 0 ${w} ${h}" class="w-full h-auto block" role="img" aria-label="Acurácia conforme crescem as colunas de ruído">
            ${[0.4, 0.6, 0.8, 1].map(v => `<line x1="46" x2="${w - 8}" y1="${sy(v)}" y2="${sy(v)}" stroke="${GRAY}" stroke-opacity="0.3" />${svgText(40, sy(v) + 4, `${Math.round(v * 100)}%`, { anchor: "end" })}`).join("")}
            ${NOISE_COUNTS.map((n, i) => svgText(sx(i), h - 10, n)).join("")}
            <polyline points="${points.map(p => `${sx(p.i)},${sy(p.mean)}`).join(" ")}" fill="none" stroke="${BLUE}" stroke-width="2.4" />
            ${points.map(p => `<line x1="${sx(p.i)}" x2="${sx(p.i)}" y1="${sy(p.min)}" y2="${sy(p.max)}" stroke="${GRAY}" stroke-width="3" /><circle cx="${sx(p.i)}" cy="${sy(p.mean)}" r="${p.columns === columns ? 7 : 4}" fill="${BLUE}" />`).join("")}
          </svg>
        `;
        $("#knn-limites-result").innerHTML = `${columns} coluna(s) de ruído, K = ${k}: média <strong>${pct(now.mean)}</strong> (de ${pct(now.min, 0)} a ${pct(now.max, 0)}).`;
        const features = 2 + columns;
        const cost = bruteForceCost(size, features, 1000);
        $("#knn-limites-cost").innerHTML = `
          <p class="font-bold">Custo da busca direta</p>
          <p>${big(size)} exemplos com ${features} atributos: <strong>${big(cost.storedValues)}</strong> valores guardados.</p>
          <p>Para 1.000 previsões: <strong>${big(cost.distances)}</strong> distâncias, ou ${big(cost.differences)} diferenças entre atributos.</p>
          <p>Árvores KD ou Ball podem evitar parte das comparações, sobretudo com poucos atributos. A busca continua exata: muda o caminho até os vizinhos, não quem eles são (salvo empates).</p>
        `;
      }

      bindChips(root, "noise", v => { columns = Number(v); render(); });
      bindChips(root, "noisek", v => { k = Number(v); render(); });
      bindChips(root, "size", v => { size = Number(v); render(); });
      return render;
    }
  };
}
