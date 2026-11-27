// Estação interativa: a escala dos atributos decide quem fica perto.

import { fitScaler, classify, squaredShares, pipelineAccuracy, makeCrescents } from "../../../../../engine/knn.js";
import { MEMBERS, MEMBER_KEYS, MEMBER_QUERY } from "../data.js";
import { num, pct, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, BOX_CLASS, GREEN, introText, chips, bindChips, pressChips, mark, svgText } from "./shared.js";

const W = 460;
const H = 360;
const METHODS = [["none", "Sem transformar"], ["minmax", "Min-max"], ["zscore", "Padronização (z-score)"]];

// Média de 30 sorteios das meias-luas, com o segundo atributo multiplicado por "factor".
export function scaleExperiment(factor, seeds = 30) {
  const totals = { none: 0, minmax: 0, zscore: 0 };
  for (let seed = 1; seed <= seeds; seed++) {
    const rows = makeCrescents({ size: 240, noise: 0.28, seed }).map(r => ({ ...r, y: r.y * factor }));
    Object.keys(totals).forEach(scaling => {
      totals[scaling] += pipelineAccuracy(rows.slice(0, 90), rows.slice(90), { keys: ["x", "y"], k: 5, scaling }) / seeds;
    });
  }
  return totals;
}

export function scalingStation() {
  return {
    id: "demo-knn-escala",
    title: "A escala muda os vizinhos",
    intro: introText("Seis alunos de uma academia são descritos por idade e mensalidade em reais. As diferenças de gasto são numericamente bem maiores que as de idade. Compare quem é o vizinho mais próximo do aluno novo em cada escala."),
    stage: `
      <div id="knn-escala-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("scale", "Escala", METHODS)}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-5 space-y-1">
            <p class="text-[11px] text-slate-500">Mesma unidade nos dois eixos, como na conta. ● Plano livre, ■ Plano guiado.</p>
            <div id="knn-escala-plot" class="fit-svg ${BOX_CLASS}"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-7 space-y-2">
            <div id="knn-escala-table" aria-live="polite"></div>
            <div id="knn-escala-result" class="${PANEL_CLASS}"></div>
            <div id="knn-escala-experiment" class="${PANEL_CLASS}"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let method = "none";
      let experiment = null;

      function render() {
        pressChips(root, "scale", method);
        const scaler = fitScaler(MEMBERS, MEMBER_KEYS, method);
        const rows = MEMBERS.map(scaler.transform);
        const query = scaler.transform(MEMBER_QUERY);
        const result = classify(rows, query, { keys: MEMBER_KEYS, k: 1 });
        const k3 = classify(rows, query, { keys: MEMBER_KEYS, k: 3 });
        const nearest = result.neighbors[0];

        // Mesmo fator nos dois eixos: o desenho mostra as distâncias como o algoritmo as calcula.
        const all = [...rows, query];
        const range = key => [Math.min(...all.map(r => r[key])), Math.max(...all.map(r => r[key]))];
        const [x0, x1] = range("age");
        const [y0, y1] = range("spend");
        const unit = Math.min((W - 70) / (x1 - x0), (H - 80) / (y1 - y0));
        const sx = v => W / 2 + (v - (x0 + x1) / 2) * unit;
        const sy = v => H / 2 - (v - (y0 + y1) / 2) * unit;

        $("#knn-escala-plot").innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Alunos no plano idade por gasto, na escala escolhida">
            <line x1="${sx(query.age)}" y1="${sy(query.spend)}" x2="${sx(nearest.row.age)}" y2="${sy(nearest.row.spend)}" stroke="${GREEN}" stroke-width="2.5" />
            ${rows.map(r => mark(sx(r.age), sy(r.spend), r.label === "Plano guiado", 7) + svgText(sx(r.age), sy(r.spend) - 12, r.name, { weight: 700, size: 14 })).join("")}
            <circle cx="${sx(query.age)}" cy="${sy(query.spend)}" r="8" fill="#ffffff" stroke="${GREEN}" stroke-width="3" />
            ${svgText(sx(query.age), sy(query.spend) + 22, "novo", { color: GREEN, weight: 700 })}
            ${svgText(W / 2, H - 6, "horizontal: idade · vertical: gasto")}
          </svg>
        `;
        const show = value => num(value, method === "none" ? 0 : 2);
        $("#knn-escala-table").innerHTML = `
          <table class="w-full text-xs font-mono">
            <thead><tr class="text-slate-500"><th class="text-left">aluno</th><th class="text-right">idade</th><th class="text-right">gasto</th><th class="text-right">distância</th><th class="text-right">parcela da idade</th></tr></thead>
            <tbody>
              <tr class="font-bold"><td>novo</td><td class="text-right">${show(query.age)}</td><td class="text-right">${show(query.spend)}</td><td></td><td></td></tr>
              ${result.ranked.map((n, i) => `<tr class="${i === 0 ? "font-bold text-emerald-700 dark:text-emerald-400" : ""}"><td>${n.row.name} ${n.row.label === "Plano guiado" ? "■" : "●"}</td><td class="text-right">${show(n.row.age)}</td><td class="text-right">${show(n.row.spend)}</td><td class="text-right">${num(n.distance, 3)}</td><td class="text-right">${pct(squaredShares(n.row, query, MEMBER_KEYS).age, 0)}</td></tr>`).join("")}
            </tbody>
          </table>
        `;
        const note = method === "none"
          ? "Para A e C, a idade responde por menos de 2% da distância ao quadrado. D vence por ter gasto quase igual, apesar de 25 anos a mais."
          : "Com as colunas em escalas comparáveis, C passa a ser o mais próximo: tem idade e gasto parecidos com os do aluno novo.";
        $("#knn-escala-result").innerHTML = `<p>K = 1: <strong>${result.label}</strong> (aluno ${nearest.row.name}). K = 3: <strong>${k3.label}</strong>.</p><p>${note}</p>`;

        experiment ??= { original: scaleExperiment(1), stretched: scaleExperiment(1000) };
        const line = (name, e) => `<tr><td>${name}</td>${METHODS.map(([m]) => `<td class="text-right ${m === method ? "font-bold text-indigo-700 dark:text-indigo-300" : ""}">${pct(e[m])}</td>`).join("")}</tr>`;
        $("#knn-escala-experiment").innerHTML = `
          <p class="text-xs">Dados sintéticos de duas colunas: acurácia média de teste em 30 sorteios (K = 5).</p>
          <table class="w-full text-xs font-mono">
            <thead><tr class="text-slate-500"><th class="text-left">segunda coluna</th><th class="text-right">bruta</th><th class="text-right">min-max</th><th class="text-right">z-score</th></tr></thead>
            <tbody>${line("original", experiment.original)}${line("× 1000", experiment.stretched)}</tbody>
          </table>
        `;
      }

      bindChips(root, "scale", v => { method = v; render(); });
      return render;
    }
  };
}
