// Estação: a escala das colunas decide quem é considerado parecido.

import { kMeans, bestMatch, meanPoint } from "../../../../../engine/clustering.js";
import { fitStandardizer } from "../../../../../engine/validation.js";
import { SCALE_DATASETS } from "../data.js";
import { scatterSvg, range, decimal } from "../scatter.js";
import { intro, STAGE_CLASS, BAR_CLASS, chipGroup, onChips, pressChips, card, note } from "../ui.js";

export function standardizeRows(points) {
  const keys = points[0].map((_, j) => String(j));
  const rows = points.map(p => ({ ...p }));
  const { transform, stats } = fitStandardizer(rows, keys);
  return { points: rows.map(row => { const t = transform(row); return keys.map(key => t[key]); }), stats };
}

export function scaleResult(datasetId, standardized, seed) {
  const { points, truth } = SCALE_DATASETS.find(d => d.id === datasetId).build(seed);
  const used = standardized ? standardizeRows(points).points : points;
  const { labels } = kMeans(used, 2);
  // O desenho fica nas unidades originais; o centroide exibido é a média dos membros.
  const centroids = [0, 1].map(g => meanPoint(points.filter((_, i) => labels[i] === g)));
  return { points, truth, labels, centroids, ...bestMatch(truth, labels) };
}

const READINGS = {
  "frequency|false": "Sem padronizar, uma diferença de centenas de reais pesa muito mais que uma de várias compras. O corte sai pelo gasto e mistura os dois perfis.",
  "frequency|true": "Com média 0 e desvio 1 em cada coluna, a frequência passa a pesar. Nesta base, o corte recupera os perfis usados para gerar os dados.",
  "spending|false": "Aqui o gasto separa os perfis. Como a nota varia poucos pontos, quase não pesa na distância, e o resultado acompanha os perfis.",
  "spending|true": "Padronizar deu à nota o mesmo peso do gasto. Ela tem dois patamares bem marcados, sem relação com os perfis procurados, e o corte passou a seguir a nota."
};

export function scaleStation() {
  return {
    id: "clu-demo-escala",
    title: "A escala decide quem é parecido",
    intro: intro("A distância soma as diferenças das colunas, cada uma em sua unidade. Em duas bases de 80 clientes fictícios, compare o K-means (k = 2) com e sem padronização. Os dados são sintéticos, por isso sabemos qual perfil gerou cada ponto."),
    stage: `
      <div id="clu-scale-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Base", "data-clu-scale-data", SCALE_DATASETS.map(d => [d.id, d.label]))}
          ${chipGroup("Colunas", "data-clu-scale-std", [["no", "Originais"], ["yes", "Padronizadas"]])}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-8"><div id="clu-scale-plot" class="fit-svg"></div></div>
          <div class="fit-col fit-scroll lg:col-span-4 space-y-3 text-xs">
            <div id="clu-scale-cards" class="space-y-2" aria-live="polite"></div>
            <div id="clu-scale-reading"></div>
            ${note("Os eixos mostram sempre as unidades originais, cada um com sua escala. Anel verde: ponto em grupo diferente do perfil que o gerou.")}
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let datasetId = SCALE_DATASETS[0].id;
      let standardized = false;

      function render() {
        const dataset = SCALE_DATASETS.find(d => d.id === datasetId);
        const result = scaleResult(datasetId, standardized);
        const { stats } = standardizeRows(result.points);
        pressChips(root, "data-clu-scale-data", datasetId);
        pressChips(root, "data-clu-scale-std", standardized ? "yes" : "no");
        $("#clu-scale-plot").innerHTML = scatterSvg({
          points: result.points, labels: result.labels, centroids: result.centroids,
          flags: result.isMismatch.flatMap((wrong, i) => (wrong ? [i] : [])),
          xDomain: range(result.points.map(p => p[0])), yDomain: range(result.points.map(p => p[1])),
          width: 640, height: 400, ticks: true, xLabel: "Gasto anual (reais)", yLabel: dataset.yLabel,
          label: `Clientes agrupados com colunas ${standardized ? "padronizadas" : "originais"}`
        });
        $("#clu-scale-cards").innerHTML =
          card("Em desacordo com o perfil gerador", `${result.mismatched} de ${result.points.length}`) +
          card("Desvio-padrão das colunas", `${decimal(stats["0"].std, 0)} e ${decimal(stats["1"].std)}`, `gasto e ${dataset.yLabel.toLowerCase()}`);
        $("#clu-scale-reading").innerHTML = note(READINGS[`${datasetId}|${standardized}`]);
      }

      onChips(root, "data-clu-scale-data", value => { datasetId = value || datasetId; render(); });
      onChips(root, "data-clu-scale-std", value => { standardized = value === "yes"; render(); });

      return render;
    }
  };
}
