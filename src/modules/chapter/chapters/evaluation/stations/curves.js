// Estação (complemento além do material): curvas ROC e precisão-recall.

import { generateScores, rocCurve, areaUnderRoc, precisionRecallCurve, averagePrecision, thresholdReport } from "../../../../../engine/modelEvaluation.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, INDIGO, AMBER, GREEN, intro, slider, svg, axes, path, text, fmt, pct } from "../ui.js";
import { PREVALENCES } from "./threshold.js";

export const CURVE_STYLES = [
  { color: INDIGO, dash: "", marker: "circle", legend: "● linha cheia" },
  { color: AMBER, dash: "7 4", marker: "square", legend: "■ tracejada" },
  { color: GREEN, dash: "2 3", marker: "diamond", legend: "◆ pontilhada" }
];

function marker(kind, x, y, color) {
  if (kind === "square") return `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${color}" stroke="white" />`;
  if (kind === "diamond") return `<path d="M${x} ${y - 7}L${x + 7} ${y}L${x} ${y + 7}L${x - 7} ${y}Z" fill="${color}" stroke="white" />`;
  return `<circle cx="${x}" cy="${y}" r="5.5" fill="${color}" stroke="white" />`;
}

function chart(series, { label, xLabel, yLabel, diagonal }) {
  const { sx, sy, body } = axes({
    width: 400, height: 330, x: [0, 1], y: [0, 1.02], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0, 0.25, 0.5, 0.75, 1],
    xLabel, yLabel, xFormat: v => fmt(v, 2), yFormat: v => fmt(v, 2)
  });
  return svg(400, 330, label, `
    ${body}
    ${diagonal ? `<line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(1)}" y2="${sy(1)}" stroke="#94a3b8" stroke-dasharray="3 4" />${text(sx(0.64), sy(0.54), "ao acaso", { size: 11 })}` : ""}
    ${series.map(s => path(s.points.map(([x, y]) => [sx(x), sy(y)]), s.style.color, { dash: s.style.dash })).join("")}
    ${series.map(s => marker(s.style.marker, sx(s.mark[0]), sy(s.mark[1]), s.style.color)).join("")}
  `);
}

export function curvesStation() {
  return {
    id: "demo-eval-curvas",
    title: "Além do material: ROC e precisão-recall",
    intro: intro(
      "Em vez de fixar um limiar, desenhe todos de uma vez. Nas três bases, cada classe segue a mesma distribuição de pontuações; muda a proporção de defeituosas. Os marcadores mostram o limiar escolhido."
    ),
    stage: `
      <div id="eval-curves-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${slider("eval-curves-value", "Limiar", 0.01, 0.99, 0.01, 0.5)}
          <span class="text-slate-500">ROC: recall contra a taxa de falsos positivos, FP / (FP + VN).</span>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="fit-col">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">Curva ROC</span>
            <div id="eval-curves-roc" class="fit-svg"></div>
          </div>
          <div class="fit-col">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">Curva precisão-recall</span>
            <div id="eval-curves-pr" class="fit-svg"></div>
          </div>
        </div>
        <div id="eval-curves-readout" class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs" aria-live="polite"></div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let threshold = 0.5;
      // As curvas não dependem do limiar: são calculadas uma vez.
      let bases = null;

      function render() {
        bases ||= PREVALENCES.map((prevalence, i) => {
          const items = generateScores({ prevalence });
          return {
            prevalence,
            items,
            style: CURVE_STYLES[i],
            roc: rocCurve(items).map(p => [p.fpr, p.tpr]),
            pr: precisionRecallCurve(items).map(p => [p.recall, p.precision]),
            auc: areaUnderRoc(items),
            ap: averagePrecision(items)
          };
        });
        const series = bases.map(base => ({ ...base, report: thresholdReport(base.items, threshold) }));

        $("#eval-curves-value-val").textContent = fmt(threshold, 2);
        $("#eval-curves-roc").innerHTML = chart(
          series.map(s => ({ style: s.style, points: s.roc, mark: [s.report.falsePositiveRate, s.report.recall] })),
          { label: "Curvas ROC das três bases", xLabel: "taxa de falsos positivos", yLabel: "recall", diagonal: true }
        );
        $("#eval-curves-pr").innerHTML = chart(
          series.map(s => ({ style: s.style, points: s.pr, mark: [s.report.recall, s.report.alerts ? s.report.precision : 1] })),
          { label: "Curvas precisão-recall das três bases", xLabel: "recall", yLabel: "precisão", diagonal: false }
        );
        $("#eval-curves-readout").innerHTML = series.map(s => `
          <div class="${BOX_CLASS}">
            <span class="block font-semibold" style="color:${s.style.color}">${s.style.legend}: ${pct(s.prevalence, 0)} defeituosas</span>
            <span class="block font-mono">AUC ROC ${fmt(s.auc, 3)} &middot; precisão média ${fmt(s.ap, 3)}</span>
            <span class="block text-[11px] text-slate-500">no limiar: recall ${pct(s.report.recall)}, falsos positivos ${pct(s.report.falsePositiveRate)}, precisão ${s.report.alerts ? pct(s.report.precision) : "sem alertas"}</span>
          </div>
        `).join("");
      }

      $("#eval-curves-value").addEventListener("input", e => {
        threshold = Number(e.target.value);
        render();
      });

      return render;
    }
  };
}
