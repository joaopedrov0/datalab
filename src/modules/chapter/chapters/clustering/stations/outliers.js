// Estação: um ponto distante puxa a média e pode capturar um centroide.

import { kMeans, distance, bestMatch } from "../../../../../engine/clustering.js";
import { outlierData } from "../data.js";
import { scatterSvg, decimal } from "../scatter.js";
import { intro, STAGE_CLASS, BAR_CLASS, chipGroup, onChips, pressChips, card, note } from "../ui.js";

export const OUTLIER_MIN = 40;
export const OUTLIER_MAX = 100;
export const OUTLIER_STEP = 4;

export function outlierResult(x, k = 2) {
  const base = outlierData();
  const points = [...base.points, [x, 30]];
  const result = kMeans(points, k);
  const distances = points.map((p, i) => distance(p, result.centroids[result.labels[i]]));
  const farthest = distances.indexOf(Math.max(...distances));
  const outlier = points.length - 1;
  const ownGroup = result.labels[outlier];
  return {
    points, ...result, outlier, farthest,
    outlierDistance: distances[outlier],
    alone: result.labels.filter(l => l === ownGroup).length === 1,
    // Quantos dos 40 pontos originais ficaram fora do grupo da sua nuvem.
    mismatched: bestMatch(base.truth, result.labels.slice(0, outlier)).mismatched
  };
}

export function outlierReading(result) {
  if (result.mismatched > 0) {
    return result.alone
      ? "O avulso tomou um centroide e as duas nuvens passaram a dividir o outro. A distância dele ao centroide é zero: procurar o ponto mais distante já não o encontra."
      : "O terceiro centroide foi usado para repartir uma nuvem, e o avulso divide o grupo com parte dela.";
  }
  if (result.alone) {
    return "Com um centroide sobrando, o avulso ficou sozinho e as nuvens se mantiveram. Um grupo minúsculo é motivo para investigar o registro.";
  }
  return result.farthest === result.outlier
    ? "O avulso entra no grupo mais próximo e arrasta esse centroide. Ele é o ponto mais distante do próprio centro, o que indica que vale conferir o registro, sem provar que é um erro."
    : "Perto das nuvens, o avulso não se destaca: há ponto comum mais distante do próprio centroide que ele.";
}

export function outliersStation() {
  return {
    id: "clu-demo-extremos",
    title: "Um ponto distante puxa a média",
    intro: intro("Há duas nuvens de 20 pontos e mais um ponto avulso. Afaste-o. Como o centroide é uma <strong>média</strong> e a inércia eleva distâncias ao quadrado, um único registro pode mudar a solução."),
    stage: `
      <div id="clu-out-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <label class="flex items-center gap-2 flex-1 min-w-[16rem]">
            <span class="text-slate-500">Posição horizontal do ponto avulso</span>
            <input id="clu-out-slider" type="range" min="${OUTLIER_MIN}" max="${OUTLIER_MAX}" step="${OUTLIER_STEP}" value="${OUTLIER_MIN}" class="flex-1 max-w-xs accent-indigo-600">
            <span id="clu-out-value" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 w-8"></span>
          </label>
          ${chipGroup("k", "data-clu-out-k", [[2, "2"], [3, "3"]])}
        </div>
        <div id="clu-out-plot" class="fit-svg"></div>
        <div id="clu-out-cards" class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs" aria-live="polite"></div>
        <div id="clu-out-reading"></div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let x = OUTLIER_MIN;
      let k = 2;

      function render() {
        const result = outlierResult(x, k);
        pressChips(root, "data-clu-out-k", k);
        $("#clu-out-value").textContent = String(x);
        $("#clu-out-plot").innerHTML = scatterSvg({
          points: result.points, labels: result.labels, centroids: result.centroids,
          flags: [result.farthest], xDomain: [0, 110], yDomain: [10, 50], width: 660, height: 240,
          label: `Ponto avulso na posição ${x}, com k = ${k}`
        });
        $("#clu-out-cards").innerHTML =
          card("Distância do avulso ao seu centroide", decimal(result.outlierDistance, 1), result.alone ? "ele virou um grupo só dele" : "ele divide o grupo com outros pontos") +
          card("O avulso é o mais distante do próprio centroide?", result.farthest === result.outlier ? "Sim" : "Não", "anel verde: o ponto mais distante") +
          card("Pontos das nuvens fora do grupo esperado", `${result.mismatched} de 40`);
        $("#clu-out-reading").innerHTML = note(outlierReading(result));
      }

      $("#clu-out-slider").addEventListener("input", e => { x = Number(e.target.value); render(); });
      onChips(root, "data-clu-out-k", value => { k = Number(value) || k; render(); });

      return render;
    }
  };
}
