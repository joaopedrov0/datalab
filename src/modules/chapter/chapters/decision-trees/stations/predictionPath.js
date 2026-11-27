// Estação interativa: Rastreando uma Predição (Caixa-Branca).

import {
  generatePresetDataset,
  trainDecisionTree,
  predictWithPath
} from "../../../../../engine/decisionTree.js";
import { escapeHtml, buildSvgTreeMarkup } from "../treeSvg.js";

export function predictionPathStation() {
  return {
    id: "demo-caminho-predicao",
    title: "Rastreando uma Predição (Caixa-Branca)",
    intro: `
              <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
                Diferente de modelos caixa-preta, uma árvore de decisão explica exatamente <em>por que</em> tomou cada decisão. Ajuste os atributos da amostra de teste ou clique no mapa 2D para acompanhar o trajeto até a folha.
              </p>
    `,
    stage: `
              <div id="station-4-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-slate-500">Perfis rápidos:</span>
                    <button type="button" data-s4-profile="approved" class="px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold hover:opacity-85">Aprovado claro</button>
                    <button type="button" data-s4-profile="border" class="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium hover:opacity-85">Caso limítrofe</button>
                    <button type="button" data-s4-profile="risk" class="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-semibold hover:opacity-85">Alto risco</button>
                  </div>

                  <div class="flex flex-wrap items-center gap-4">
                    <label class="inline-flex items-center gap-2">
                      <span class="font-mono text-slate-500">Renda (X₁):</span>
                      <input id="s4-x" type="range" min="5" max="95" value="72" class="w-24 accent-indigo-600">
                      <span id="s4-x-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 w-9">0.72</span>
                    </label>
                    <label class="inline-flex items-center gap-2">
                      <span class="font-mono text-slate-500">Histórico (X₂):</span>
                      <input id="s4-y" type="range" min="5" max="95" value="68" class="w-24 accent-indigo-600">
                      <span id="s4-y-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 w-9">0.68</span>
                    </label>
                  </div>
                </div>

                <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div class="fit-col lg:col-span-7 space-y-2">
                    <div id="s4-tree-svg" class="fit-svg rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-2 overflow-x-auto"></div>
                    <div class="fit-canvas fit-canvas-small rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                      <canvas id="s4-canvas" width="480" height="190" class="w-full h-auto block cursor-crosshair"></canvas>
                    </div>
                  </div>

                  <div class="fit-col fit-scroll lg:col-span-5 space-y-3">
                    <div class="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                      <span class="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Caminho das Regras Executadas</span>
                      <ol id="s4-steps-list" class="space-y-2 text-xs"></ol>
                    </div>

                    <div id="s4-result-card" class="p-4 rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/30 space-y-2"></div>
                  </div>
                </div>
              </div>
    `,
    // Monta os eventos dentro de "container" e devolve a função que redesenha a estação.
    setup(container, viz) {
  const s4Dataset = generatePresetDataset("credit", 0.04, 7);
  const s4Tree = trainDecisionTree(s4Dataset.train, { maxDepth: 3, minSamplesSplit: 4, criterion: "gini" });
  let s4Sample = { x: 0.72, y: 0.68 };

  function renderStation4() {
    const xSlider = container.querySelector("#s4-x");
    const ySlider = container.querySelector("#s4-y");
    const xVal = container.querySelector("#s4-x-val");
    const yVal = container.querySelector("#s4-y-val");
    if (xSlider) xSlider.value = String(Math.round(s4Sample.x * 100));
    if (ySlider) ySlider.value = String(Math.round(s4Sample.y * 100));
    if (xVal) xVal.textContent = s4Sample.x.toFixed(2);
    if (yVal) yVal.textContent = s4Sample.y.toFixed(2);

    const trace = predictWithPath(s4Tree, s4Sample);
    const treeSvgBox = container.querySelector("#s4-tree-svg");
    if (treeSvgBox) {
      treeSvgBox.innerHTML = buildSvgTreeMarkup(s4Tree, {
        featureNames: s4Dataset.featureNames,
        classNames: s4Dataset.classNames,
        highlightPath: trace.path,
        width: 560,
        height: 250
      });
    }

    const stepsList = container.querySelector("#s4-steps-list");
    if (stepsList) {
      stepsList.innerHTML = trace.steps.map((st, idx) => {
        const featName = st.feature === "x" ? s4Dataset.featureNames[0] : s4Dataset.featureNames[1];
        return `
          <li class="p-2 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <span>
              <strong class="font-mono text-indigo-600 dark:text-indigo-400">${idx + 1}.</strong>
              ${escapeHtml(featName)} = <code class="font-mono font-bold">${st.value.toFixed(2)}</code>
              &le; ${st.threshold.toFixed(2)}?
            </span>
            <span class="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
              st.passedLeft
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
            }">
              ${st.passedLeft ? "Sim (Esq)" : "Não (Dir)"}
            </span>
          </li>
        `;
      }).join("");
    }

    const resultCard = container.querySelector("#s4-result-card");
    if (resultCard && trace.leaf) {
      const predName = s4Dataset.classNames[trace.prediction];
      const confPct = Math.round((trace.prediction === 1 ? trace.prob1 : 1 - trace.prob1) * 100);
      resultCard.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-mono uppercase tracking-wider text-slate-500">Veredito da Folha ${trace.leaf.id}</span>
          <span class="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">${confPct}% confiança</span>
        </div>
        <div class="text-lg font-bold text-slate-900 dark:text-white">${escapeHtml(predName)}</div>
        <div class="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div class="h-full ${trace.prediction === 0 ? "bg-indigo-600" : "bg-amber-600"}" style="width: ${confPct}%"></div>
        </div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
          Amostras nesta folha: ${trace.leaf.counts.total} (${trace.leaf.counts.c0} ${escapeHtml(s4Dataset.classNames[0])} / ${trace.leaf.counts.c1} ${escapeHtml(s4Dataset.classNames[1])})
        </p>
      `;
    }

    const canvas = container.querySelector("#s4-canvas");
    if (!canvas || typeof canvas.getContext !== "function") return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width || 480;
    const h = canvas.height || 190;
    ctx.clearRect(0, 0, w, h);

    function drawMiniRegions(node) {
      if (!node) return;
      if (node.isLeaf) {
        const isActiveLeaf = trace.leaf && trace.leaf.id === node.id;
        const x0 = node.bounds.xMin * w;
        const y0 = (1 - node.bounds.yMax) * h;
        const rw = (node.bounds.xMax - node.bounds.xMin) * w;
        const rh = (node.bounds.yMax - node.bounds.yMin) * h;
        ctx.fillStyle = node.prediction === 0
          ? (isActiveLeaf ? "rgba(79, 70, 229, 0.28)" : "rgba(79, 70, 229, 0.09)")
          : (isActiveLeaf ? "rgba(217, 119, 6, 0.28)" : "rgba(217, 119, 6, 0.09)");
        ctx.fillRect(x0, y0, rw, rh);
        ctx.strokeStyle = isActiveLeaf ? "#4f46e5" : "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = isActiveLeaf ? 2 : 1;
        ctx.strokeRect(x0, y0, rw, rh);
        return;
      }
      drawMiniRegions(node.left);
      drawMiniRegions(node.right);
    }
    drawMiniRegions(s4Tree);

    s4Dataset.train.forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x * w, (1 - pt.y) * h, 3, 0, Math.PI * 2);
      ctx.fillStyle = pt.label === 0 ? "rgba(79,70,229,0.5)" : "rgba(217,119,6,0.5)";
      ctx.fill();
    });

    // Ponto de consulta
    ctx.beginPath();
    ctx.arc(s4Sample.x * w, (1 - s4Sample.y) * h, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#10b981";
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  container.querySelectorAll("[data-s4-profile]").forEach(btn => {
    btn.addEventListener("click", () => {
      const p = btn.getAttribute("data-s4-profile");
      if (p === "approved") s4Sample = { x: 0.78, y: 0.76 };
      else if (p === "border") s4Sample = { x: 0.50, y: 0.40 };
      else s4Sample = { x: 0.22, y: 0.28 };
      renderStation4();
    });
  });

  container.querySelector("#s4-x").addEventListener("input", (e) => {
    s4Sample.x = Number(e.target.value) / 100;
    renderStation4();
  });
  container.querySelector("#s4-y").addEventListener("input", (e) => {
    s4Sample.y = Number(e.target.value) / 100;
    renderStation4();
  });

  const s4Canvas = container.querySelector("#s4-canvas");
  if (s4Canvas && typeof s4Canvas.addEventListener === "function") {
    s4Canvas.addEventListener("click", (e) => {
      if (typeof s4Canvas.getBoundingClientRect !== "function") return;
      const rect = s4Canvas.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      s4Sample = {
        x: Math.max(0.03, Math.min(0.97, (e.clientX - rect.left) / rect.width)),
        y: Math.max(0.03, Math.min(0.97, 1 - (e.clientY - rect.top) / rect.height))
      };
      renderStation4();
    });
  }

      return renderStation4;
    }
  };
}
