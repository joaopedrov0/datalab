// Estação: sabedoria das multidões com palpites sintéticos, e quando a média não ajuda.

import { crowdGuesses, crowdSummary, crowdRmse } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, BUTTON_CLASS, INDIGO, AMBER, GREEN, GRAY, intro, chips, bindChips, pressChips, metric, lineChart, decimal } from "../ui.js";

export const TRUTH = 730;
export const BAND = 100;
export const CROWD_SIZES = [5, 10, 50, 200];
export const CROWD_SCENARIOS = {
  independent: { label: "Cada um erra por si", bias: 0, rho: 0, text: "Os erros são individuais e centrados no valor certo: sobras e faltas tendem a se cancelar. O erro esperado da média cai quando entram mais pessoas." },
  bias: { label: "Viés comum", bias: 150, rho: 0, text: "Todos tendem a chutar 150 a mais, como se o formato do frasco enganasse o olhar. A média reduz o ruído individual e se aproxima, com firmeza, do valor errado." },
  shared: { label: "Erros correlacionados", bias: 0, rho: 0.5, text: "Metade da variância do erro atinge todos juntos, como quando um palpite é dito em voz alta antes dos outros. Essa parte não se cancela, e o sentido dela muda de um sorteio para outro." }
};

function dotPlot(guesses, summary) {
  const W = 600, H = 300, left = 44, right = 10, top = 10, bottom = 24, max = 1500;
  const y = v => H - bottom - (Math.max(0, Math.min(max, v)) / max) * (H - top - bottom);
  const x = i => left + 6 + (i / Math.max(1, guesses.length - 1)) * (W - left - right - 12);
  const rule = (value, color, dash, width = 2) => `<line x1="${left}" y1="${y(value)}" x2="${W - right}" y2="${y(value)}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" />`;
  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Palpites individuais, valor verdadeiro ${TRUTH} e média ${Math.round(summary.mean)}">
      ${[0, 500, 1000, 1500].map(t => `<text x="${left - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="${GRAY}">${t}</text>`).join("")}
      ${rule(TRUTH - BAND, GRAY, "3 4", 1.5)}${rule(TRUTH + BAND, GRAY, "3 4", 1.5)}${rule(TRUTH, GREEN, "", 2.5)}
      ${guesses.map((g, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(g).toFixed(1)}" r="${guesses.length > 60 ? 2.5 : 4}" fill="${INDIGO}" opacity="0.75" />`).join("")}
      ${rule(summary.mean, AMBER, "9 5", 3)}
      <text x="${left}" y="${H - 6}" font-size="11.5" fill="${GRAY}">linha cheia: verdade · pontilhadas: ±${BAND} · tracejado grosso: média · pontos: pessoas</text>
    </svg>
  `;
}

export function crowdStation() {
  return {
    id: "demo-rf-multidao",
    title: "A sabedoria das multidões",
    intro: intro(`Um frasco tem <strong>${TRUTH} sementes</strong> e várias pessoas tentam adivinhar a quantidade (palpites simulados). Compare a média com os palpites isolados e descubra quando juntar opiniões deixa de ajudar.`),
    stage: `
      <div id="rf-crowd-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-crowd-scenario", "Cenário", Object.entries(CROWD_SCENARIOS).map(([id, s]) => [id, s.label]))}
          ${chips("rf-crowd-size", "Pessoas", CROWD_SIZES.map(n => [n, n]))}
          <button type="button" id="rf-crowd-draw" class="${BUTTON_CLASS}">Nova multidão</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-7 space-y-2">
            <div id="rf-crowd-plot" class="fit-svg ${BOX_CLASS}"></div>
            <div id="rf-crowd-metrics" class="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-live="polite"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <p id="rf-crowd-text" class="text-sm text-slate-600 dark:text-slate-300"></p>
            <div id="rf-crowd-curve" class="fit-svg ${BOX_CLASS}"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let scenario = "independent";
      let size = 50;
      let seed = 1;

      function render() {
        const config = CROWD_SCENARIOS[scenario];
        const guesses = crowdGuesses({ n: size, truth: TRUTH, bias: config.bias, rho: config.rho, seed });
        const s = crowdSummary(guesses, TRUTH, BAND);
        pressChips(root, "rf-crowd-scenario", scenario);
        pressChips(root, "rf-crowd-size", size);
        $("#rf-crowd-plot").innerHTML = dotPlot(guesses, s);
        $("#rf-crowd-metrics").innerHTML =
          metric("Erro da média", Math.round(s.error), `média ${Math.round(s.mean)}`)
          + metric("Erro de 1 pessoa", Math.round(s.meanIndividualError), "em média")
          + metric(`Fora de ±${BAND}`, `${s.outsideBand} de ${size}`)
          + metric("Melhores que a média", `${s.closerThanMean} de ${size}`, "pessoas mais perto");
        $("#rf-crowd-text").textContent = config.text;
        const values = Array.from({ length: 200 }, (_, i) => [i + 1, crowdRmse(i + 1, config)]);
        $("#rf-crowd-curve").innerHTML = lineChart({
          title: "Erro esperado da média conforme o número de pessoas",
          series: [{ name: "erro esperado da média (RMSE)", color: INDIGO, values }],
          xDomain: [1, 200], yDomain: [0, 270], xTicks: [1, 50, 100, 150, 200], yTicks: [0, 100, 200],
          xLabel: `pessoas (com ${size}: ${decimal(crowdRmse(size, config), 0)} sementes)`, markerX: size, width: 420, height: 230
        });
      }

      bindChips(root, "rf-crowd-scenario", value => { scenario = value; render(); });
      bindChips(root, "rf-crowd-size", value => { size = Number(value); render(); });
      $("#rf-crowd-draw").addEventListener("click", () => { seed++; render(); });
      return render;
    }
  };
}
