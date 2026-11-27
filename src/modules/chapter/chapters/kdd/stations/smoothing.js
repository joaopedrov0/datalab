// Estação interativa: suavizar por faixas (binning) e ajustar por regressão.

import { ROOM_PRICES, RENTALS, binValues, smoothBin, regressionSmoothing } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, table, note, num, svg, scale, text, INDIGO, AMBER, RED, GRAY } from "../ui.js";

const MODES = [{ id: "bins", label: "Ordenar em faixas (binning)" }, { id: "regression", label: "Ajustar por regressão" }];
const BINNING = [{ id: "frequency", label: "Mesma quantidade" }, { id: "width", label: "Mesma largura" }];
const SMOOTH = [{ id: "mean", label: "Média da faixa" }, { id: "median", label: "Mediana" }, { id: "boundaries", label: "Limite mais próximo" }];
const BIN_COUNTS = [{ id: "3", label: "3" }, { id: "4", label: "4" }, { id: "6", label: "6" }];

export function smoothingStation() {
  return {
    id: "kdd-suavizar",
    title: "Suavizar: faixas e regressão",
    intro: intro("Outra ação para valores ruidosos é suavizá-los. No binning, os valores são ordenados, divididos em faixas e trocados por um representante da faixa. Na regressão, a relação entre colunas indica um valor esperado."),
    stage: stage("kdd-suavizar-stage",
      chipGroup("data-kdd-smooth-mode", MODES, "Ação"),
      `<div id="kdd-bin-panel" class="fit-col space-y-3">
        <div class="flex flex-wrap gap-x-4 gap-y-2 text-xs">
          ${chipGroup("data-kdd-binning", BINNING, "Faixas com")}
          ${chipGroup("data-kdd-bins", BIN_COUNTS, "Quantas")}
          ${chipGroup("data-kdd-smooth", SMOOTH, "Trocar por")}
        </div>
        <div id="kdd-bin-result" class="fit-col fit-scroll space-y-2" aria-live="polite"></div>
      </div>
      <div id="kdd-regression-panel" class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4 hidden">
        <div class="fit-col lg:col-span-8 space-y-1">
          <span class="block text-[11px] text-slate-500">Área e aluguel de 18 imóveis fictícios. Vermelho: pontos que destoam; losango âmbar: valor ajustado.</span>
          <div id="kdd-regression-plot" class="fit-svg"></div>
        </div>
        <div id="kdd-regression-side" class="fit-col fit-scroll lg:col-span-4 space-y-2"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let mode = "bins";
      let binning = "frequency";
      let bins = 4;
      let by = "mean";

      function renderBins() {
        const result = binValues(ROOM_PRICES, bins, binning);
        $("#kdd-bin-result").innerHTML = table(["Faixa (diárias)", "Qtd.", "Valores ordenados", "Depois de suavizar"], result.map((bin, i) => {
          const smoothed = smoothBin(bin.values, by);
          const summary = !smoothed.length ? "—" : by === "boundaries" ? smoothed.map(v => num(v)).join(", ") : `todos viram ${num(smoothed[0], 1)}`;
          return [
            `${i + 1}: ${num(bin.from)} a ${num(bin.to)}`,
            String(bin.values.length),
            `<span class="font-mono">${bin.values.map(v => num(v)).join(", ") || "vazia"}</span>`,
            `<span class="font-mono">${summary}</span>`
          ];
        })) + note(binning === "width"
          ? "Com faixas de mesma largura, o maior valor estica a régua: quase tudo cai na primeira faixa, e pode haver faixas vazias."
          : "Com a mesma quantidade por faixa, nenhuma fica vazia, mas a última junta preços comuns e extremos. A média dela deixa de representar os preços comuns; a mediana resiste melhor.");
      }

      function renderRegression() {
        const result = regressionSmoothing(RENTALS);
        const adjusted = result.adjusted.filter(p => p.was !== undefined);
        const W = 640, H = 380;
        const x = scale(25, 105, 56, W - 14);
        const y = scale(0, 5200, H - 28, 10);
        const line = (fit, color, dash) => `<line x1="${x(28)}" y1="${y(fit.predict(28))}" x2="${x(102)}" y2="${y(fit.predict(102))}" stroke="${color}" stroke-width="2.5" stroke-dasharray="${dash}" />`;
        $("#kdd-regression-plot").innerHTML = svg(W, H, "Área e aluguel com duas retas de regressão",
          [0, 1000, 2000, 3000, 4000, 5000].map(v => `<line x1="56" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}" stroke="${GRAY}" stroke-opacity="0.25" />${text(50, y(v) + 4, num(v), { anchor: "end", size: 11 })}`).join("")
          + [30, 50, 70, 90].map(v => text(x(v), H - 8, `${v} m²`, { size: 11 })).join("")
          + line(result.all, GRAY, "7 6") + line(result.robust, AMBER, "")
          + RENTALS.map(p => `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="5" fill="${result.flagged.includes(p) ? RED : INDIGO}" />`).join("")
          + adjusted.map(p => `<line x1="${x(p.x)}" y1="${y(p.was)}" x2="${x(p.x)}" y2="${y(p.y)}" stroke="${RED}" stroke-dasharray="3 3" /><path d="M${x(p.x)} ${y(p.y) - 7}l7 7l-7 7l-7-7z" fill="${AMBER}" />`).join(""));
        $("#kdd-regression-side").innerHTML = [
          note(`<strong>Tracejada cinza:</strong> reta com todos os pontos, ${num(result.all.slope, 1)} reais por m².`),
          note(`<strong>Contínua âmbar:</strong> reta refeita sem os pontos que destoam, ${num(result.robust.slope, 1)} reais por m².`),
          table(["Área", "Lançado", "Ajustado"], adjusted.map(p => [`${p.x} m²`, num(p.was), num(p.y)])),
          note("Destoa quem fica a mais de 3 desvios robustos da reta (calculados com a mediana). O valor ajustado é uma estimativa, não o lançamento correto: registre o que foi alterado.")
        ].join("");
      }

      function render() {
        pressChips(root, "data-kdd-smooth-mode", id => id === mode);
        pressChips(root, "data-kdd-binning", id => id === binning);
        pressChips(root, "data-kdd-bins", id => Number(id) === bins);
        pressChips(root, "data-kdd-smooth", id => id === by);
        // A classe "hidden" vence as regras de display de fit-col e fit-grid só com prioridade explícita.
        const show = (selector, visible) => {
          const panel = $(selector);
          panel.hidden = !visible;
          if (panel.style) panel.style.display = visible ? "" : "none";
          panel.classList.toggle("hidden", !visible);
        };
        show("#kdd-bin-panel", mode === "bins");
        show("#kdd-regression-panel", mode === "regression");
        if (mode === "bins") renderBins();
        else renderRegression();
      }

      onChips(root, "data-kdd-smooth-mode", id => { mode = id || mode; render(); });
      onChips(root, "data-kdd-binning", id => { binning = id || binning; render(); });
      onChips(root, "data-kdd-bins", id => { bins = Number(id) || bins; render(); });
      onChips(root, "data-kdd-smooth", id => { by = id || by; render(); });
      return render;
    }
  };
}
