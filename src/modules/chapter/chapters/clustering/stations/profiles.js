// Estação: interpretar os grupos de uma segmentação de clientes.

import { kMeans, meanPoint } from "../../../../../engine/clustering.js";
import { profileData, PROFILE_FEATURES } from "../data.js";
import { scatterSvg, range, marker, decimal } from "../scatter.js";
import { intro, STAGE_CLASS, BAR_CLASS, chipGroup, onChips, pressChips, note } from "../ui.js";
import { standardizeRows } from "./scale.js";

// "numbering" troca só os números dos grupos: a partição é a mesma.
export function profileResult(numbering = 0) {
  const { points, truth } = profileData();
  const scaled = standardizeRows(points).points;
  const result = kMeans(scaled, 3);
  const labels = result.labels.map(l => (l + numbering) % 3);
  const groups = [0, 1, 2].map(g => ({
    size: labels.filter(l => l === g).length,
    mean: meanPoint(points.filter((_, i) => labels[i] === g)),
    z: meanPoint(scaled.filter((_, i) => labels[i] === g))
  }));
  return { points, truth, scaled, labels, overall: meanPoint(points), groups };
}

export const level = z => (z > 0.5 ? "bem acima" : z < -0.5 ? "bem abaixo" : "perto da média");

export function profilesStation() {
  return {
    id: "clu-demo-perfis",
    title: "O que significa cada grupo?",
    intro: intro("Uma loja agrupou 95 clientes fictícios por três colunas padronizadas, com k = 3. O algoritmo devolve números de grupo e centroides; o sentido vem da análise. Leia as médias nas unidades originais, compare com a base inteira e depois troque a numeração."),
    stage: `
      <div id="clu-profile-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Numeração dos grupos", "data-clu-numbering", [[0, "Primeira"], [1, "Segunda"], [2, "Terceira"]])}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-5">
            <div id="clu-profile-plot" class="fit-svg"></div>
            ${note("O desenho mostra duas das três colunas.")}
          </div>
          <div class="fit-col fit-scroll lg:col-span-7 space-y-3 text-xs">
            <div id="clu-profile-table" class="overflow-x-auto" aria-live="polite"></div>
            ${note("<strong>Uma leitura possível:</strong> um grupo frequente, de compras pequenas; um ocasional, de compras altas; e um que não volta há mais tempo. Os nomes são interpretação e precisam ser conferidos com quem conhece o negócio.")}
            ${note("O número não ordena os grupos: o grupo 1 não é melhor que o 3. Para priorizar um deles, o critério vem de fora do algoritmo, como a margem ou o objetivo da campanha.")}
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let numbering = 0;

      function render() {
        const { points, labels, overall, groups } = profileResult(numbering);
        const flat = points.map(p => [p[0], p[2]]);
        pressChips(root, "data-clu-numbering", numbering);
        $("#clu-profile-plot").innerHTML = scatterSvg({
          points: flat, labels, centroids: groups.map(g => [g.mean[0], g.mean[2]]),
          xDomain: range(flat.map(p => p[0])), yDomain: range(flat.map(p => p[1])),
          width: 420, height: 380, ticks: true, xLabel: PROFILE_FEATURES[0].label, yLabel: PROFILE_FEATURES[2].label,
          label: "Visitas por mês e dias sem voltar, por grupo"
        });
        $("#clu-profile-table").innerHTML = `
          <table class="w-full text-left">
            <thead>
              <tr>
                <th class="py-1 font-normal text-slate-500">Média</th>
                ${groups.map((g, i) => `<th class="py-1 text-right"><svg viewBox="0 0 14 14" class="inline-block w-3 h-3 mr-1" aria-hidden="true">${marker(i, 7, 7, 5)}</svg>Grupo ${i + 1}<span class="block font-normal text-slate-500">${g.size} clientes</span></th>`).join("")}
                <th class="py-1 text-right font-normal text-slate-500">Todos</th>
              </tr>
            </thead>
            <tbody>
              ${PROFILE_FEATURES.map((feature, j) => `
                <tr class="border-t border-slate-100 dark:border-slate-800">
                  <th class="py-1.5 font-normal">${feature.label}</th>
                  ${groups.map(g => `<td class="py-1.5 text-right"><span class="font-mono font-bold">${decimal(g.mean[j], feature.digits)}</span><span class="block text-[11px] text-slate-500">${level(g.z[j])} (${g.z[j] >= 0 ? "+" : "−"}${decimal(Math.abs(g.z[j]), 1)} dp)</span></td>`).join("")}
                  <td class="py-1.5 text-right font-mono text-slate-500">${decimal(overall[j], feature.digits)}</td>
                </tr>`).join("")}
            </tbody>
          </table>
          <p class="text-[11px] text-slate-500 pt-1">dp: desvios-padrão acima (+) ou abaixo (−) da média da base.</p>`;
      }

      onChips(root, "data-clu-numbering", value => { numbering = Number(value) || 0; render(); });

      return render;
    }
  };
}
