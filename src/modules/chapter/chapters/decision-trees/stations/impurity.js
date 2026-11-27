// Estação interativa: Pureza dos Nós: Gini, Entropia e Ganho de Informação.

import {
  impurity,
  evaluateSplit
} from "../../../../../engine/decisionTree.js";

export function impurityStation() {
  return {
    id: "demo-impureza",
    title: "Pureza dos Nós: Gini, Entropia e Ganho de Informação",
    intro: `
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <p class="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                  Deslize a barra de corte sobre as 20 amostras ordenadas (ou clique em qualquer bolinha para inverter sua classe) e veja em tempo real por que o algoritmo prefere cortes que maximizam o ganho $\\Delta I$.
                </p>
                <div class="px-3 py-1.5 rounded-lg bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono shrink-0">
                  $$G(S) = 1 - \\sum p_k^2 \\qquad H(S) = -\\sum p_k \\log_2 p_k$$
                </div>
              </div>
    `,
    stage: `
              <div id="station-2-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-slate-500">Distribuição:</span>
                    <button type="button" data-s2-preset="clean" class="s2-preset-btn px-2.5 py-1 rounded-md font-semibold bg-indigo-600 text-white">Bem separado</button>
                    <button type="button" data-s2-preset="mixed" class="s2-preset-btn px-2.5 py-1 rounded-md font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Misturado no meio</button>
                    <button type="button" data-s2-preset="double" class="s2-preset-btn px-2.5 py-1 rounded-md font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Duas fronteiras</button>
                  </div>

                  <div class="inline-flex rounded-md border border-slate-300 dark:border-slate-700 overflow-hidden">
                    <button type="button" data-s2-crit="gini" class="s2-crit-btn px-3 py-1 font-semibold bg-indigo-600 text-white">Índice Gini</button>
                    <button type="button" data-s2-crit="entropy" class="s2-crit-btn px-3 py-1 font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300">Entropia (Shannon)</button>
                  </div>
                </div>

                <!-- Fila interativa das 20 amostras -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between text-xs">
                    <span class="text-slate-500">Clique em uma amostra para alternar classe (Indigo vs Âmbar):</span>
                    <span id="s2-split-summary" class="font-mono font-semibold text-indigo-600 dark:text-indigo-400">Corte entre #10 e #11</span>
                  </div>
                  <div id="s2-dots-row" class="relative p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1 overflow-x-auto"></div>
                  <div class="flex items-center gap-3">
                    <span class="text-[11px] font-mono text-slate-400 shrink-0">Limiar k =</span>
                    <input id="s2-cut-slider" type="range" min="1" max="19" value="10" class="flex-1 accent-indigo-600">
                  </div>
                </div>

                <!-- Gráficos SVG lado a lado: Curva de Impureza + Perfil de Ganho -->
                <div class="fit-grid grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div class="fit-col p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950 space-y-2">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-semibold text-slate-800 dark:text-slate-200">Curvas de Impureza ($p \\in [0, 1]$)</span>
                      <span id="s2-node-metrics" class="font-mono text-[11px] text-slate-500"></span>
                    </div>
                    <div id="s2-impurity-curve" class="fit-svg"></div>
                  </div>

                  <div class="fit-col p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950 space-y-2">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-semibold text-slate-800 dark:text-slate-200">Ganho $\\Delta I$ por posição de corte</span>
                      <span id="s2-gain-badge" class="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"></span>
                    </div>
                    <div id="s2-gain-chart" class="fit-svg"></div>
                  </div>
                </div>
              </div>
    `,
    // Monta os eventos dentro de "container" e devolve a função que redesenha a estação.
    setup(container, viz) {
  const S2_PRESETS = {
    clean: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    mixed: [0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1],
    double: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1]
  };
  let s2Labels = [...S2_PRESETS.clean];
  let s2Criterion = "gini";
  let s2Cut = 10;

  function renderStation2() {
    const pts = s2Labels.map((label, idx) => ({ x: idx + 1, y: 0.5, label }));
    const evaluated = evaluateSplit(pts, "x", s2Cut + 0.5, s2Criterion);

    // Calcular todos os 19 cortes candidatos para encontrar o ótimo
    const gains = [];
    let bestGain = -1;
    let bestCut = 1;
    for (let k = 1; k <= 19; k++) {
      const ev = evaluateSplit(pts, "x", k + 0.5, s2Criterion);
      gains.push({ k, gain: ev.gain });
      if (ev.gain > bestGain) {
        bestGain = ev.gain;
        bestCut = k;
      }
    }

    const summaryEl = container.querySelector("#s2-split-summary");
    if (summaryEl) summaryEl.textContent = `Corte entre #${s2Cut} e #${s2Cut + 1}`;

    const dotsRow = container.querySelector("#s2-dots-row");
    if (dotsRow) {
      dotsRow.innerHTML = s2Labels.map((lbl, idx) => {
        const pos = idx + 1;
        const divider = pos === s2Cut
          ? `<span class="w-0.5 h-8 bg-emerald-500 rounded-full mx-1 shrink-0" title="Corte atual"></span>`
          : "";
        return `
          <button type="button" data-s2-dot="${idx}" title="Amostra #${pos} — clique para inverter classe"
                  class="w-6 h-6 rounded-full text-[10px] font-mono font-bold text-white shrink-0 transition-transform hover:scale-110 ${
                    lbl === 0 ? "bg-indigo-600" : "bg-amber-600"
                  }">
            ${pos}
          </button>
          ${divider}
        `;
      }).join("");

      dotsRow.querySelectorAll("[data-s2-dot]").forEach(btn => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-s2-dot"));
          s2Labels[idx] = s2Labels[idx] === 0 ? 1 : 0;
          renderStation2();
        });
      });
    }

    const leftP = evaluated.left.length > 0
      ? evaluated.left.filter(p => p.label === 1).length / evaluated.left.length
      : 0;
    const rightP = evaluated.right.length > 0
      ? evaluated.right.filter(p => p.label === 1).length / evaluated.right.length
      : 0;
    const parentP = pts.filter(p => p.label === 1).length / pts.length;

    const metricsEl = container.querySelector("#s2-node-metrics");
    if (metricsEl) {
      metricsEl.textContent = `Pai=${evaluated.parentImpurity.toFixed(3)} • Esq=${evaluated.leftImpurity.toFixed(3)} • Dir=${evaluated.rightImpurity.toFixed(3)}`;
    }

    const gainBadge = container.querySelector("#s2-gain-badge");
    if (gainBadge) {
      gainBadge.textContent = `Atual: ${evaluated.gain.toFixed(3)} | Ótimo (#${bestCut}): ${bestGain.toFixed(3)}`;
    }

    // SVG 1: Curvas de Gini e Entropia [0, 1]
    const curveEl = container.querySelector("#s2-impurity-curve");
    if (curveEl) {
      const W = 380, H = 190, px = 36, py = 20, pw = W - px - 16, ph = H - py - 28;
      const giniPath = [];
      const entPath = [];
      for (let i = 0; i <= 50; i++) {
        const p = i / 50;
        const g = 2 * p * (1 - p);
        const h = p === 0 || p === 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
        const cx = (px + p * pw).toFixed(1);
        giniPath.push(`${i === 0 ? "M" : "L"} ${cx} ${(py + (1 - g) * ph).toFixed(1)}`);
        entPath.push(`${i === 0 ? "M" : "L"} ${cx} ${(py + (1 - h) * ph).toFixed(1)}`);
      }
      const valAt = (p) => s2Criterion === "entropy"
        ? (p === 0 || p === 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)))
        : 2 * p * (1 - p);

      const markers = [
        { p: parentP, label: "Pai", color: "#64748b" },
        { p: leftP, label: "Esq", color: "#4f46e5" },
        { p: rightP, label: "Dir", color: "#d97706" }
      ];

      if (viz.impurityCurve) {
        viz.impurityCurve(curveEl, { markers, criterion: s2Criterion });
      } else curveEl.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block">
          <line x1="${px}" y1="${py + ph}" x2="${px + pw}" y2="${py + ph}" stroke="rgba(148,163,184,0.5)" />
          <line x1="${px}" y1="${py}" x2="${px}" y2="${py + ph}" stroke="rgba(148,163,184,0.5)" />
          <path d="${entPath.join(" ")}" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="4 3" />
          <path d="${giniPath.join(" ")}" fill="none" stroke="#4f46e5" stroke-width="2" />
          ${markers.map(m => {
            const mx = px + m.p * pw;
            const my = py + (1 - valAt(m.p)) * ph;
            return `
              <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="5" fill="${m.color}" stroke="#ffffff" stroke-width="1.5" />
              <text x="${mx.toFixed(1)}" y="${(my - 8).toFixed(1)}" text-anchor="middle" fill="${m.color}" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">${m.label}</text>
            `;
          }).join("")}
          <text x="${px}" y="${H - 8}" font-size="9.5" class="fill-slate-400 font-mono">p=0</text>
          <text x="${px + pw / 2}" y="${H - 8}" text-anchor="middle" font-size="9.5" class="fill-slate-400 font-mono">p=0.5</text>
          <text x="${px + pw}" y="${H - 8}" text-anchor="end" font-size="9.5" class="fill-slate-400 font-mono">p=1</text>
          <text x="${px + 8}" y="${py + 10}" font-size="9" class="fill-indigo-600 font-mono">— Gini</text>
          <text x="${px + 58}" y="${py + 10}" font-size="9" class="fill-slate-400 font-mono">-- Entropia</text>
        </svg>
      `;
    }

    // SVG 2: Perfil de Ganho por corte candidato
    const gainEl = container.querySelector("#s2-gain-chart");
    if (gainEl) {
      const W = 380, H = 190, px = 32, py = 20, pw = W - px - 16, ph = H - py - 28;
      const maxG = Math.max(0.05, bestGain * 1.15);
      const barW = pw / 19 - 3;
      if (viz.gainChart) {
        viz.gainChart(gainEl, { gains, cut: s2Cut, bestCut, bestGain });
      } else gainEl.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block">
          <line x1="${px}" y1="${py + ph}" x2="${px + pw}" y2="${py + ph}" stroke="rgba(148,163,184,0.5)" />
          ${gains.map((g, i) => {
            const x = px + i * (pw / 19) + 1.5;
            const bh = (g.gain / maxG) * ph;
            const y = py + ph - bh;
            const isCurrent = g.k === s2Cut;
            const isBest = g.k === bestCut;
            const fill = isCurrent ? "#10b981" : isBest ? "#4f46e5" : "rgba(148, 163, 184, 0.45)";
            return `
              <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, bh).toFixed(1)}" rx="2" fill="${fill}" />
              ${g.k % 3 === 1 || isCurrent ? `<text x="${(x + barW / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="8.5" class="fill-slate-400 font-mono">${g.k}</text>` : ""}
            `;
          }).join("")}
        </svg>
      `;
    }
  }

  container.querySelectorAll(".s2-preset-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-s2-preset");
      s2Labels = [...(S2_PRESETS[key] || S2_PRESETS.clean)];
      container.querySelectorAll(".s2-preset-btn").forEach(b => {
        const active = b.getAttribute("data-s2-preset") === key;
        b.className = active
          ? "s2-preset-btn px-2.5 py-1 rounded-md font-semibold bg-indigo-600 text-white"
          : "s2-preset-btn px-2.5 py-1 rounded-md font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300";
      });
      renderStation2();
    });
  });

  container.querySelectorAll(".s2-crit-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      s2Criterion = btn.getAttribute("data-s2-crit");
      container.querySelectorAll(".s2-crit-btn").forEach(b => {
        const active = b.getAttribute("data-s2-crit") === s2Criterion;
        b.className = active
          ? "s2-crit-btn px-3 py-1 font-semibold bg-indigo-600 text-white"
          : "s2-crit-btn px-3 py-1 font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300";
      });
      renderStation2();
    });
  });

  container.querySelector("#s2-cut-slider").addEventListener("input", (e) => {
    s2Cut = Number(e.target.value);
    renderStation2();
  });

      return renderStation2;
    }
  };
}
