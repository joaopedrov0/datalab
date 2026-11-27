// Estação: separação aleatória contra separação temporal.

import { temporalExperiment, OBSERVED_DAYS, FUTURE_DAYS } from "../../../../../engine/modelEvaluation.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, INDIGO, AMBER, GREEN, GRAY, intro, chipGroup, onChips, syncChips, card, svg, axes, path, text, fmt } from "../ui.js";

export const SPLIT_VIEWS = [
  { id: "random", label: "Teste sorteado", color: AMBER },
  { id: "temporal", label: "Teste nos últimos dias", color: INDIGO },
  { id: "future", label: "Futuro de verdade", color: GREEN }
];
export const TRENDS = [
  { id: "cresce", label: "vendas crescem", value: 0.6 },
  { id: "estavel", label: "vendas estáveis", value: 0 }
];
export const DEMAND_MODELS = [
  { id: "tree", label: "Árvore" },
  { id: "linear", label: "Linear" }
];

function chart(experiment, view) {
  const run = experiment[view.id];
  const rows = experiment.rows;
  const total = OBSERVED_DAYS + FUTURE_DAYS;
  const values = rows.map(r => r.vendas);
  const floor = Math.floor(Math.min(...values) / 50) * 50;
  const ceil = Math.ceil(Math.max(...values) / 50) * 50;
  const step = (ceil - floor) / 4;
  const { sx, sy, body } = axes({
    width: 760, height: 280, x: [0, total], y: [floor, ceil], xTicks: [0, 60, 120, 180, 240, 300],
    yTicks: Array.from({ length: 5 }, (_, i) => floor + i * step), xLabel: "dia", yLabel: "pães vendidos", yFormat: v => fmt(v, 0)
  });
  const trained = new Set(run.train.map(r => r.dia));
  const tested = new Set(run.test.map(r => r.dia));
  const last = Math.max(...run.test.map(r => r.dia), ...run.train.map(r => r.dia));
  const curve = rows.filter(r => r.dia <= last).map(r => [sx(r.dia), sy(run.predict(r))]);
  return svg(760, 280, `Vendas diárias, previsões e linhas de teste: ${view.label}`, `
    ${body}
    <line x1="${sx(OBSERVED_DAYS - 0.5)}" x2="${sx(OBSERVED_DAYS - 0.5)}" y1="${sy(floor)}" y2="${sy(ceil)}" stroke="currentColor" stroke-dasharray="5 4" />
    ${text(sx(OBSERVED_DAYS) + 6, sy(ceil) + 10, "hoje", { anchor: "start", size: 11 })}
    ${rows.map(r => {
      const x = sx(r.dia);
      const y = sy(r.vendas);
      if (tested.has(r.dia)) return `<rect x="${(x - 3).toFixed(1)}" y="${(y - 3).toFixed(1)}" width="6" height="6" fill="${view.color}" />`;
      if (trained.has(r.dia)) return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4" fill="${GRAY}" />`;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="none" stroke="${GRAY}" stroke-opacity="0.5" />`;
    }).join("")}
    ${path(curve, "currentColor", { width: 1.4 })}
  `);
}

export function temporalStation() {
  return {
    id: "demo-eval-temporal",
    title: "Quando a ordem do tempo importa",
    intro: intro(
      "Uma padaria fictícia quer prever as vendas dos próximos 60 dias a partir do número do dia e de um indicador de fim de semana. Compare o erro estimado por duas divisões dos 240 dias observados com o erro que ocorre depois."
    ),
    stage: `
      <div id="eval-temporal-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Ver", "data-eval-split", SPLIT_VIEWS.map(v => [v.id, v.label]))}
          ${chipGroup("Cenário", "data-eval-trend", TRENDS.map(t => [t.id, t.label]))}
          ${chipGroup("Modelo", "data-eval-demand-model", DEMAND_MODELS.map(m => [m.id, m.label]))}
        </div>
        <span class="block text-xs text-slate-500">Quadrados: dias de teste. Pontos cheios: treino. Pontos vazados: fora desta rodada. Linha: previsão.</span>
        <div id="eval-temporal-chart" class="fit-svg"></div>
        <div id="eval-temporal-cards" class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs" aria-live="polite"></div>
        <div id="eval-temporal-note" class="${BOX_CLASS} text-xs" aria-live="polite"></div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let viewId = "random";
      let trendId = "cresce";
      let model = "tree";

      function render() {
        const view = SPLIT_VIEWS.find(v => v.id === viewId) || SPLIT_VIEWS[0];
        const trend = TRENDS.find(t => t.id === trendId) || TRENDS[0];
        syncChips(root, "data-eval-split", value => value === view.id);
        syncChips(root, "data-eval-trend", value => value === trend.id);
        syncChips(root, "data-eval-demand-model", value => value === model);

        const experiment = temporalExperiment({ trend: trend.value, model });
        $("#eval-temporal-chart").innerHTML = chart(experiment, view);
        const details = {
          random: "estimativa: 60 dias sorteados entre os 240",
          temporal: "estimativa: treino nos dias 0 a 179, teste de 180 a 239",
          future: "o que ocorre: ajuste nos 240, medida nos 60 seguintes"
        };
        $("#eval-temporal-cards").innerHTML = SPLIT_VIEWS.map(v =>
          card(`MAE: ${v.label.toLowerCase()}`, `${fmt(experiment[v.id].mae, 1)} pães`, details[v.id])
        ).join("");
        $("#eval-temporal-note").innerHTML =
          trend.value === 0
            ? "Sem tendência, o passado se parece com o futuro, e as três medidas ficam próximas. Qual fica um pouco acima varia com a amostra."
            : model === "tree"
              ? "Com o sorteio, os dias de teste ficam cercados por dias de treino, e a árvore só precisa preencher lacunas. Depois do último dia conhecido, ela repete o valor de uma folha: não prolonga o crescimento."
              : "Estes dados foram gerados por uma regra linear, que a regressão linear consegue prolongar. Aqui as duas divisões dão erros parecidos. Isso só se mantém enquanto a tendência continuar.";
      }

      onChips(root, "data-eval-split", value => {
        viewId = value;
        render();
      });
      onChips(root, "data-eval-trend", value => {
        trendId = value;
        render();
      });
      onChips(root, "data-eval-demand-model", value => {
        model = value === "linear" ? "linear" : "tree";
        render();
      });

      return render;
    }
  };
}
