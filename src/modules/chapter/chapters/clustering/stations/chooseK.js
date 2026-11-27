// Estação: escolher k com o cotovelo e a silhueta, e o que eles não respondem.

import { sweepK } from "../../../../../engine/clustering.js";
import { K_DATASETS } from "../data.js";
import { scatterSvg, lineSvg, integer, decimal } from "../scatter.js";
import { intro, STAGE_CLASS, BAR_CLASS, chipGroup, onChips, pressChips, note } from "../ui.js";

export const MAX_K = 8;

const cache = new Map();
export function sweepDataset(id) {
  if (!cache.has(id)) {
    const { points } = K_DATASETS.find(d => d.id === id).build();
    cache.set(id, { points, rows: sweepK(points, MAX_K) });
  }
  return cache.get(id);
}

export const bestSilhouetteK = rows => rows.slice(1).reduce((best, r) => (r.silhouette > best.silhouette ? r : best)).k;

export const K_READINGS = {
  separated: "A inércia cai muito até k = 4 e pouco depois. A silhueta também é maior em 4. Aqui os dois critérios concordam.",
  pairs: "A silhueta é maior em k = 2 (os dois pares), mas a inércia ainda cai bem até 4. As duas leituras são defensáveis: há grupos dentro de grupos.",
  uniform: "Os pontos foram sorteados sem grupos, e o K-means entrega k grupos mesmo assim. A inércia continua caindo e algum k terá a maior silhueta. Compare os valores com os das outras bases."
};

export function chooseKStation() {
  return {
    id: "clu-demo-escolha-k",
    title: "Quantos grupos?",
    intro: intro("A inércia tende a cair quando k aumenta, então buscar a menor levaria a um grupo por ponto. O <strong>cotovelo</strong> procura onde a queda desacelera. A <strong>silhueta média</strong>, de −1 a 1, compara a proximidade com o próprio grupo e com o grupo vizinho."),
    stage: `
      <div id="clu-k-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Base", "data-clu-k-data", K_DATASETS.map(d => [d.id, d.label]))}
          ${chipGroup("k", "data-clu-k-value", Array.from({ length: MAX_K }, (_, i) => [i + 1, String(i + 1)]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-6"><div id="clu-k-plot" class="fit-svg"></div></div>
          <div class="fit-col fit-scroll lg:col-span-6 space-y-2">
            <div id="clu-k-elbow"></div>
            <div id="clu-k-silhouette"></div>
            <div id="clu-k-reading" aria-live="polite"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let datasetId = K_DATASETS[0].id;
      let k = 2;

      function render() {
        const { points, rows } = sweepDataset(datasetId);
        const row = rows[k - 1];
        pressChips(root, "data-clu-k-data", datasetId);
        pressChips(root, "data-clu-k-value", k);
        $("#clu-k-plot").innerHTML = scatterSvg({ points, labels: row.labels, centroids: row.centroids, label: `Resultado com k = ${k}` });
        $("#clu-k-elbow").innerHTML = lineSvg({ values: rows.map(r => ({ x: r.k, y: r.inertia })), selected: k, title: "Inércia", format: integer });
        $("#clu-k-silhouette").innerHTML = lineSvg({ values: rows.map(r => ({ x: r.k, y: r.silhouette })), selected: k, title: "Silhueta média", format: v => decimal(v), yMax: 1 });
        $("#clu-k-reading").innerHTML = note(`<strong>Leitura:</strong> ${K_READINGS[datasetId]}`);
      }

      onChips(root, "data-clu-k-data", value => { datasetId = value || datasetId; render(); });
      onChips(root, "data-clu-k-value", value => { k = Number(value) || k; render(); });

      return render;
    }
  };
}
