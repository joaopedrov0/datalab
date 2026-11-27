// Estação: formatos em que o K-means falha, comparado com dois outros métodos.

import { kMeans, dbscan, singleLinkage, bestMatch } from "../../../../../engine/clustering.js";
import { SHAPES } from "../data.js";
import { scatterSvg } from "../scatter.js";
import { intro, STAGE_CLASS, BAR_CLASS, chipGroup, onChips, pressChips, card, note } from "../ui.js";

export const MIN_POINTS = 4;
export const METHODS = [["kmeans", "K-means"], ["single", "Hierárquico (ligação simples)"], ["dbscan", "DBSCAN"]];

const cache = new Map();
export function shapeResult(shapeId, method) {
  const key = `${shapeId}|${method}`;
  if (!cache.has(key)) {
    const shape = SHAPES.find(s => s.id === shapeId);
    const { points, truth } = shape.build();
    let labels;
    let centroids = [];
    if (method === "kmeans") ({ labels, centroids } = kMeans(points, shape.k));
    else if (method === "single") labels = singleLinkage(points, shape.k);
    else labels = dbscan(points, { eps: shape.eps, minPoints: MIN_POINTS });
    cache.set(key, {
      shape, points, labels, centroids, ...bestMatch(truth, labels),
      groups: new Set(labels.filter(l => l >= 0)).size,
      noise: labels.filter(l => l < 0).length
    });
  }
  return cache.get(key);
}

export const SHAPE_READINGS = {
  round: "Nuvens compactas, de tamanhos parecidos e afastadas: é um cenário favorável ao K-means.",
  long: "O K-means corta através das faixas, porque assim os pontos ficam mais perto dos centroides. Nesta base, os métodos de vizinhança acompanham cada faixa.",
  sizes: "Os três métodos discordam em parte dos pontos. O K-means entrega à nuvem pequena a borda da grande. A ligação simples e o DBSCAN sofrem com a diferença de densidade.",
  rings: "Com k = 2, a fronteira entre dois centroides é uma reta, que não consegue contornar o anel interno. Os métodos de vizinhança separam os anéis nesta base.",
  moons: "A fronteira reta do K-means corta as curvas. Os outros dois acompanham o formato nesta base, mas dependem de haver um vão entre as curvas."
};

export function shapesStation() {
  return {
    id: "clu-demo-formatos",
    title: "Formatos em que o K-means falha",
    intro: intro("Atribuir ao centro mais próximo divide o plano em regiões de bordas retas. Troque o formato e o método. O <strong>hierárquico</strong> de ligação simples vai unindo os grupos com os pontos mais próximos; o <strong>DBSCAN</strong> expande regiões densas e pode marcar pontos como ruído."),
    stage: `
      <div id="clu-shape-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Formato", "data-clu-shape", SHAPES.map(s => [s.id, s.label]))}
          ${chipGroup("Método", "data-clu-method", METHODS)}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-8"><div id="clu-shape-plot" class="fit-svg"></div></div>
          <div class="fit-col fit-scroll lg:col-span-4 space-y-3 text-xs">
            <div id="clu-shape-cards" class="space-y-2" aria-live="polite"></div>
            <div id="clu-shape-reading"></div>
            ${note("Anel verde: discorda do grupo que gerou o ponto. Xis cinza: ruído do DBSCAN, também contado como discordância.")}
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let shapeId = "rings";
      let method = "kmeans";

      function render() {
        const result = shapeResult(shapeId, method);
        pressChips(root, "data-clu-shape", shapeId);
        pressChips(root, "data-clu-method", method);
        $("#clu-shape-plot").innerHTML = scatterSvg({
          points: result.points, labels: result.labels, centroids: result.centroids,
          flags: result.isMismatch.flatMap((wrong, i) => (wrong && result.labels[i] >= 0 ? [i] : [])),
          label: `${result.shape.label}: grupos encontrados`
        });
        const setting = method === "dbscan"
          ? `raio ${result.shape.eps}, mínimo de ${MIN_POINTS} pontos; ruído: ${result.noise}`
          : `número de grupos pedido: ${result.shape.k}`;
        $("#clu-shape-cards").innerHTML =
          card("Em desacordo com os grupos geradores", `${result.mismatched} de ${result.points.length}`) +
          card("Grupos entregues", String(result.groups), setting);
        $("#clu-shape-reading").innerHTML = note(SHAPE_READINGS[shapeId]);
      }

      onChips(root, "data-clu-shape", value => { shapeId = value || shapeId; render(); });
      onChips(root, "data-clu-method", value => { method = value || method; render(); });

      return render;
    }
  };
}
