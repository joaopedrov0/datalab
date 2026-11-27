// Estação: o limiar de decisão redistribui os erros; a prevalência muda a precisão.

import { generateScores, thresholdReport, cheapestThreshold, THRESHOLDS } from "../../../../../engine/modelEvaluation.js";
import { STAGE_CLASS, BAR_CLASS, INDIGO, AMBER, GREEN, intro, chipGroup, onChips, syncChips, slider, card, svg, axes, path, text, fmt, pct } from "../ui.js";

export const PREVALENCES = [0.5, 0.1, 0.02];
export const COSTS = [
  { id: "igual", label: "iguais", costFn: 1, costFp: 1 },
  { id: "fn", label: "FN custa 10×", costFn: 10, costFp: 1 },
  { id: "fp", label: "FP custa 10×", costFn: 1, costFp: 10 }
];
export const START_THRESHOLD = { threshold: 0.5, prevalence: 0.1 };

const CELLS = {
  tp: "Verdadeiro positivo (VP)",
  fn: "Falso negativo (FN)",
  fp: "Falso positivo (FP)",
  tn: "Verdadeiro negativo (VN)"
};

const LINES = [
  { key: "precision", name: "precisão", color: INDIGO, dash: "" },
  { key: "recall", name: "recall", color: AMBER, dash: "7 4" },
  { key: "f1", name: "F1", color: GREEN, dash: "2 3" }
];

// Duas faixas espelhadas: defeituosas para cima, boas para baixo, cada uma na própria escala.
function histogramSvg(items, threshold) {
  const bins = 40;
  const count = label => {
    const totals = new Array(bins).fill(0);
    items.filter(i => i.label === label).forEach(i => totals[Math.min(bins - 1, Math.floor(i.score * bins))]++);
    return totals;
  };
  const W = 560, H = 190, left = 12, width = W - 24, middle = 88;
  const bars = (values, up) => {
    const top = Math.max(1, ...values);
    return values.map((v, i) => {
      const h = (v / top) * 68;
      return `<rect x="${left + (i * width) / bins + 1}" y="${up ? middle - h : middle + 2}" width="${width / bins - 2}" height="${h}" fill="${up ? AMBER : INDIGO}" />`;
    }).join("");
  };
  const x = left + threshold * width;
  return svg(W, H, "Distribuição das pontuações por classe e o limiar de alerta", `
    ${bars(count(1), true)}${bars(count(0), false)}
    <line x1="${left}" x2="${left + width}" y1="${middle + 1}" y2="${middle + 1}" stroke="#94a3b8" />
    <line x1="${x}" x2="${x}" y1="4" y2="${H - 22}" stroke="currentColor" stroke-width="2.5" stroke-dasharray="6 4" />
    ${text(left, 14, "▲ defeituosas", { anchor: "start", fill: AMBER, weight: 700 })}
    ${text(left + width, H - 28, "▼ boas", { anchor: "end", fill: INDIGO, weight: 700 })}
    ${[0, 0.25, 0.5, 0.75, 1].map(t => text(left + t * width, H - 6, fmt(t, 2), { anchor: t === 0 ? "start" : t === 1 ? "end" : "middle", size: 11 })).join("")}
  `);
}

function curvesSvg(items, threshold) {
  const { sx, sy, body } = axes({
    width: 560, height: 200, x: [0, 1], y: [0, 1], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0, 0.5, 1],
    xLabel: "limiar", xFormat: v => fmt(v, 2), yFormat: v => pct(v, 0), right: 74
  });
  const reports = THRESHOLDS.map(t => ({ t, ...thresholdReport(items, t) })).filter(r => r.alerts > 0);
  return svg(560, 200, "Precisão, recall e F1 para cada limiar", `
    ${body}
    ${LINES.map((line, i) => `
      ${path(reports.map(r => [sx(r.t), sy(r[line.key])]), line.color, { dash: line.dash })}
      <line x1="494" x2="510" y1="${28 + i * 18}" y2="${28 + i * 18}" stroke="${line.color}" stroke-width="3" stroke-dasharray="${line.dash}" />
      ${text(514, 32 + i * 18, line.name, { anchor: "start", size: 11, fill: line.color })}`).join("")}
    <line x1="${sx(threshold)}" x2="${sx(threshold)}" y1="${sy(0)}" y2="${sy(1)}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4" />
  `);
}

export function thresholdStation() {
  return {
    id: "demo-eval-limiar",
    title: "O limiar move a matriz de confusão",
    intro: intro(
      "Um modelo dá a cada uma de 1000 peças uma pontuação de defeito entre 0 e 1 (dados sintéticos). Há alerta quando ela alcança o <strong>limiar</strong>; a classe positiva é <em>defeituosa</em>. Mova o limiar e depois torne os defeitos raros."
    ),
    stage: `
      <div id="eval-threshold-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${slider("eval-threshold-value", "Limiar", 0.01, 0.99, 0.01, START_THRESHOLD.threshold)}
          ${chipGroup("Defeituosas", "data-eval-prevalence", PREVALENCES.map(p => [String(p), pct(p, 0)]))}
          ${chipGroup("Custo dos erros", "data-eval-cost", COSTS.map(c => [c.id, c.label]))}
          <button type="button" id="eval-threshold-best" class="chip" aria-pressed="false">Ir ao menor custo</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-7 space-y-2">
            <div id="eval-threshold-histogram" class="fit-svg"></div>
            <div id="eval-threshold-curves" class="fit-svg"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <div id="eval-threshold-matrix" class="grid grid-cols-[auto_1fr_1fr] gap-1.5 text-center text-xs items-stretch" aria-live="polite"></div>
            <div id="eval-threshold-metrics" class="grid grid-cols-2 gap-2 text-xs" aria-live="polite"></div>
            <p class="text-[11px] text-slate-500">Em um projeto real, o limiar é escolhido em dados de validação, não no teste.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let { threshold, prevalence } = START_THRESHOLD;
      let costId = "igual";

      const cost = () => COSTS.find(c => c.id === costId) || COSTS[0];

      function render() {
        const items = generateScores({ prevalence });
        const report = thresholdReport(items, threshold);
        const { counts } = report;
        const best = cheapestThreshold(items, cost());
        const total = cost().costFn * counts.fn + cost().costFp * counts.fp;
        const positives = counts.tp + counts.fn;

        $("#eval-threshold-value-val").textContent = fmt(threshold, 2);
        syncChips(root, "data-eval-prevalence", value => Number(value) === prevalence);
        syncChips(root, "data-eval-cost", value => value === costId);
        $("#eval-threshold-histogram").innerHTML = histogramSvg(items, threshold);
        $("#eval-threshold-curves").innerHTML = curvesSvg(items, threshold);

        const cell = key => `<div class="cm-cell ${key === "tp" || key === "tn" ? "is-hit" : "is-miss"}" style="padding:0.35rem">
          <span class="block text-xl font-bold font-mono">${counts[key]}</span><span class="block text-[10px] uppercase tracking-wider">${CELLS[key]}</span></div>`;
        $("#eval-threshold-matrix").innerHTML = `
          <span></span><span class="text-slate-500 font-semibold">Previsto: defeito</span><span class="text-slate-500 font-semibold">Previsto: boa</span>
          <span class="self-center text-slate-500 font-semibold text-right">Real: defeito</span>${cell("tp")}${cell("fn")}
          <span class="self-center text-slate-500 font-semibold text-right">Real: boa</span>${cell("fp")}${cell("tn")}
        `;

        $("#eval-threshold-metrics").innerHTML = [
          card("Acurácia", pct(report.accuracy), `nunca alertar: ${pct(1 - prevalence)}`),
          card("Precisão", pct(report.precision), report.alerts ? `${counts.tp} de ${report.alerts} alertas` : "sem alertas: definida como 0"),
          card("Recall (sensibilidade)", pct(report.recall), `${counts.tp} de ${positives} defeituosas`),
          card("F1", fmt(report.f1, 3), "média harmônica de P e R"),
          card("Custo neste limiar", String(total), `${cost().costFn} × FN + ${cost().costFp} × FP`),
          card("Menor custo possível", String(best.cost), `no limiar ${fmt(best.threshold, 2)}, nestas peças`)
        ].join("");
      }

      $("#eval-threshold-value").addEventListener("input", e => {
        threshold = Number(e.target.value);
        render();
      });
      onChips(root, "data-eval-prevalence", value => {
        prevalence = Number(value) || START_THRESHOLD.prevalence;
        render();
      });
      onChips(root, "data-eval-cost", value => {
        costId = value;
        render();
      });
      $("#eval-threshold-best").addEventListener("click", () => {
        threshold = cheapestThreshold(generateScores({ prevalence }), cost()).threshold;
        $("#eval-threshold-value").value = String(threshold);
        render();
      });

      return render;
    }
  };
}
