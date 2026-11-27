// Estação interativa: regressão com KNN, pesos e efeito de um valor atípico.

import { regress } from "../../../../../engine/knn.js";
import { ASSEMBLY, ASSEMBLY_OUTLIER } from "../data.js";
import { num, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, BOX_CLASS, BLUE, GREEN, GRAY, introText, chips, slider, bindChips, pressChips, svgText } from "./shared.js";

const W = 560;
const H = 380;
const MAX_Y = 150;
const sx = v => 46 + ((v - 6) / 42) * (W - 62);
const sy = v => H - 34 - (v / MAX_Y) * (H - 54);

export const assemblyData = outlier => ASSEMBLY.map((row, i) =>
  outlier && i === ASSEMBLY_OUTLIER.index ? { ...row, minutes: ASSEMBLY_OUTLIER.minutes } : row);

export function regressionStation() {
  return {
    id: "demo-knn-regressao",
    title: "Regressão: a média dos vizinhos",
    intro: introText("Quando a resposta é um número, não há votação: o KNN calcula a média dos vizinhos. Aqui, o número de peças de um móvel estima os minutos de montagem. Ligue o valor atípico e veja até onde ele alcança."),
    stage: `
      <div id="knn-regressao-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("regk", "K", [1, 3, 5, 8].map(k => [k, k]))}
          ${chips("regweight", "Média", [["uniform", "Simples"], ["distance", "Ponderada por 1/distância"]])}
          ${chips("outlier", "Valor atípico", [["off", "Não"], ["on", "Sim"]])}
          ${slider("knn-reg-x", "Peças", 6, 48, 0.5, 23.5)}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-8">
            <div id="knn-regressao-plot" class="fit-svg ${BOX_CLASS}"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-4 space-y-2">
            <div id="knn-regressao-result" class="${PANEL_CLASS} space-y-1" aria-live="polite"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let k = 3;
      let weights = "uniform";
      let outlier = false;
      let x = 23.5;

      function render() {
        pressChips(root, "regk", k);
        pressChips(root, "regweight", weights);
        pressChips(root, "outlier", outlier ? "on" : "off");
        $("#knn-reg-x").value = String(x);
        $("#knn-reg-x-out").textContent = num(x, 1);

        const rows = assemblyData(outlier);
        const options = { keys: ["pieces"], targetKey: "minutes", k, weights };
        const result = regress(rows, { pieces: x }, options);
        const other = regress(assemblyData(!outlier), { pieces: x }, options);
        const chosen = new Set(result.neighbors.map(n => n.index));
        const path = Array.from({ length: 421 }, (_, i) => {
          const at = 6 + i / 10;
          return `${i ? "L" : "M"}${sx(at).toFixed(1)},${sy(regress(rows, { pieces: at }, options).value).toFixed(1)}`;
        }).join("");

        $("#knn-regressao-plot").innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Minutos de montagem por número de peças e curva prevista">
            ${[0, 30, 60, 90, 120, 150].map(v => `<line x1="46" x2="${W - 16}" y1="${sy(v)}" y2="${sy(v)}" stroke="${GRAY}" stroke-opacity="0.25" />${svgText(38, sy(v) + 4, v, { anchor: "end" })}`).join("")}
            ${[10, 20, 30, 40].map(v => svgText(sx(v), H - 18, v)).join("")}
            ${svgText(W / 2, H - 3, "peças")}
            ${svgText(8, 12, "minutos", { anchor: "start" })}
            <path d="${path}" fill="none" stroke="${GREEN}" stroke-width="2.2" />
            <line x1="${sx(x)}" x2="${sx(x)}" y1="${sy(0)}" y2="${sy(MAX_Y)}" stroke="${GRAY}" stroke-dasharray="5 4" />
            ${rows.map((row, i) => `<circle cx="${sx(row.pieces)}" cy="${sy(row.minutes)}" r="${chosen.has(i) ? 8 : 5.5}" fill="${outlier && i === ASSEMBLY_OUTLIER.index ? "#dc2626" : BLUE}" stroke="${chosen.has(i) ? GRAY : "none"}" stroke-width="3.5" />`).join("")}
            ${outlier ? svgText(sx(ASSEMBLY[ASSEMBLY_OUTLIER.index].pieces), sy(ASSEMBLY_OUTLIER.minutes) - 13, "atípico", { color: "#dc2626", weight: 700 }) : ""}
            <rect x="${sx(x) - 7}" y="${sy(result.value) - 7}" width="14" height="14" fill="${GREEN}" transform="rotate(45 ${sx(x)} ${sy(result.value)})" />
          </svg>
        `;
        $("#knn-regressao-result").innerHTML = `
          <p class="text-base font-bold text-slate-900 dark:text-white">Previsão: ${num(result.value, 1)} min</p>
          <table class="w-full text-xs font-mono">
            <thead><tr class="text-slate-500"><th class="text-left">peças</th><th class="text-right">minutos</th><th class="text-right">distância</th><th class="text-right">peso</th></tr></thead>
            <tbody>${result.neighbors.map(n => `<tr><td>${n.row.pieces}</td><td class="text-right">${n.row.minutes}</td><td class="text-right">${num(n.distance, 1)}</td><td class="text-right">${num(n.weight)}</td></tr>`).join("")}</tbody>
          </table>
          <p>${outlier ? "Sem" : "Com"} o valor atípico, a previsão seria <strong>${num(other.value, 1)} min</strong>.</p>
          ${result.boundaryTie ? '<p class="text-amber-700 dark:text-amber-400">Empate na borda: há outro exemplo à mesma distância do último escolhido. A ordem da base decidiu, e outra ordem daria outra resposta.</p>' : ""}
          ${k === ASSEMBLY.length && weights === "uniform" ? "<p>Com K igual ao total de exemplos, a média simples é a mesma para qualquer móvel.</p>" : ""}
        `;
      }

      bindChips(root, "regk", v => { k = Number(v); render(); });
      bindChips(root, "regweight", v => { weights = v; render(); });
      bindChips(root, "outlier", v => { outlier = v === "on"; render(); });
      $("#knn-reg-x").addEventListener("input", e => { x = Number(e.target.value); render(); });
      return render;
    }
  };
}
