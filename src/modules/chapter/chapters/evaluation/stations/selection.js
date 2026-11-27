// Estação: escolher a profundidade pelo teste infla o número relatado.

import { selectionTrial, selectionStudy, SEARCH_DEPTHS } from "../../../../../engine/modelEvaluation.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, INDIGO, AMBER, GREEN, intro, svg, axes, path, text, fmt, pct } from "../ui.js";

export const START_TRIAL = 4;
export const STUDY_SIZE = 40;

const SERIES = [
  { key: "cv", name: "validação cruzada (no treino)", color: INDIGO, dash: "", legend: "linha cheia" },
  { key: "test", name: "teste (30 exemplos)", color: AMBER, dash: "7 4", legend: "tracejada" },
  { key: "future", name: "2000 exemplos novos", color: GREEN, dash: "2 3", legend: "pontilhada" }
];

function chart(trial, reveal) {
  const values = trial.rows.flatMap(r => [r.cv, r.test, r.future]);
  const floor = Math.floor(Math.min(...values) * 10) / 10;
  const ticks = Array.from({ length: Math.round((1 - floor) * 10) + 1 }, (_, i) => floor + i / 10);
  const { sx, sy, body } = axes({
    width: 520, height: 300, x: [1, 8], y: [floor, 1], xTicks: SEARCH_DEPTHS, yTicks: ticks,
    xLabel: "profundidade máxima", yLabel: "acurácia", yFormat: v => pct(v, 0)
  });
  const visible = SERIES.filter(s => reveal || s.key !== "future");
  return svg(520, 300, "Acurácia por profundidade na validação, no teste e em dados novos", `
    ${body}
    ${visible.map(s => path(trial.rows.map(r => [sx(r.depth), sy(r[s.key])]), s.color, { dash: s.dash })).join("")}
    <circle cx="${sx(trial.byTest.depth)}" cy="${sy(trial.byTest.test)}" r="8" fill="none" stroke="${AMBER}" stroke-width="3" />
    ${text(sx(trial.byTest.depth), sy(trial.byTest.test) - 13, "A", { fill: AMBER, weight: 700, size: 14 })}
    <rect x="${sx(trial.byCv.depth) - 7}" y="${sy(trial.byCv.cv) - 7}" width="14" height="14" fill="none" stroke="${INDIGO}" stroke-width="3" />
    ${text(sx(trial.byCv.depth), sy(trial.byCv.cv) + 22, "B", { fill: INDIGO, weight: 700, size: 14 })}
  `);
}

export function selectionStation() {
  return {
    id: "demo-eval-hiperparametros",
    title: "Quem escolhe não pode ser o teste",
    intro: intro(
      "São oito profundidades, 80 exemplos de treino e 30 de teste. A estratégia A fica com a maior nota no teste. A B decide por validação cruzada no treino e só então olha o teste. Qual número relatado se confirma em dados novos?"
    ),
    stage: `
      <div id="eval-selection-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <button type="button" id="eval-selection-next" class="chip" aria-pressed="false">Outra amostra</button>
          <span id="eval-selection-trial" class="font-mono text-slate-500"></span>
          <label class="flex items-center gap-2 cursor-pointer"><input id="eval-selection-reveal" type="checkbox" class="accent-indigo-600"><span>Revelar o acerto em 2000 exemplos novos</span></label>
          <button type="button" id="eval-selection-study" class="chip" aria-pressed="false">Repetir em ${STUDY_SIZE} amostras</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-7">
            <div class="flex flex-wrap gap-3 text-[11px]">
              ${SERIES.map(s => `<span style="color:${s.color}">${s.name}: ${s.legend}</span>`).join("")}
            </div>
            <div id="eval-selection-chart" class="fit-svg"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <div id="eval-selection-cards" class="space-y-2 text-xs" aria-live="polite"></div>
            <div id="eval-selection-summary" class="text-xs" aria-live="polite"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let seed = START_TRIAL;
      let reveal = false;
      let study = null;
      const cache = new Map();

      function render() {
        if (!cache.has(seed)) cache.set(seed, selectionTrial(seed));
        const trial = cache.get(seed);
        $("#eval-selection-trial").textContent = `amostra ${seed}`;
        $("#eval-selection-chart").innerHTML = chart(trial, reveal);
        const shown = value => (reveal ? pct(value) : "oculto");
        const box = (title, color, depth, lines) => `
          <div class="${BOX_CLASS}" style="border-left:4px solid ${color}">
            <strong>${title}</strong> &middot; profundidade ${depth}
            ${lines.map(([name, value]) => `<span class="flex justify-between gap-2"><span class="text-slate-500">${name}</span><span class="font-mono font-bold">${value}</span></span>`).join("")}
          </div>`;
        $("#eval-selection-cards").innerHTML =
          box("A: escolhe pelo teste", AMBER, trial.byTest.depth, [
            ["Número relatado (teste)", pct(trial.byTest.test)],
            ["Acerto em dados novos", shown(trial.byTest.future)]
          ]) +
          box("B: escolhe por validação", INDIGO, trial.byCv.depth, [
            ["Nota que decidiu (validação)", pct(trial.byCv.cv)],
            ["Número relatado (teste)", pct(trial.byCv.test)],
            ["Acerto em dados novos", shown(trial.byCv.future)]
          ]) +
          `<p class="text-slate-500">Em empate, vale a menor profundidade. Uma amostra sozinha pode contrariar a tendência.</p>`;

        $("#eval-selection-summary").innerHTML = !study ? "" : `
          <table class="w-full border-collapse">
            <caption class="text-left font-semibold pb-1">Médias de ${STUDY_SIZE} amostras</caption>
            <thead><tr class="text-slate-500 border-b border-slate-300 dark:border-slate-700"><th class="text-left">Estratégia</th><th class="text-right">Relatado</th><th class="text-right">Dados novos</th><th class="text-right">Diferença</th></tr></thead>
            <tbody>
              ${[["A (pelo teste)", study.byTest], ["B (por validação)", study.byCv]].map(([name, s]) => `
                <tr class="border-b border-slate-200 dark:border-slate-800"><th class="text-left font-medium">${name}</th><td class="text-right font-mono">${pct(s.reported)}</td><td class="text-right font-mono">${pct(s.future)}</td><td class="text-right font-mono">${fmt((s.reported - s.future) * 100, 1)} p.p.</td></tr>`).join("")}
            </tbody>
          </table>
          <p class="mt-1 text-slate-500">Em B, a nota de validação que decidiu tem média ${pct(study.byCv.cv)}: por ser a maior de oito, não serve como resultado final.</p>
        `;
      }

      $("#eval-selection-next").addEventListener("click", () => {
        seed++;
        render();
      });
      $("#eval-selection-reveal").addEventListener("change", e => {
        reveal = e.target.checked;
        render();
      });
      $("#eval-selection-study").addEventListener("click", () => {
        study ||= selectionStudy(STUDY_SIZE);
        reveal = true;
        $("#eval-selection-reveal").checked = true;
        render();
      });

      return render;
    }
  };
}
