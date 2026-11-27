// Estação interativa: Particionamento Recursivo do Espaço 2D.

import {
  generatePresetDataset,
  computeClassCounts,
  giniImpurity,
  impurity,
  findBestSplit
} from "../../../../../engine/decisionTree.js";
import { buildSvgTreeMarkup } from "../treeSvg.js";

export function partitionStation() {
  return {
    id: "demo-particionamento",
    title: "Particionamento Recursivo do Espaço 2D",
    intro: `
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <p class="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                  Cada nó faz uma pergunta simples sobre um único eixo ($x_j \\le s$), dividindo o plano em retângulos progressivamente mais puros. Escolha um eixo e aplique cortes — ou clique no gráfico para inserir novos pontos.
                </p>
                <div class="px-3 py-1.5 rounded-lg bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono shrink-0">
                  $$R_1(j, s) = \\{x \\mid x_j \\le s\\}, \\; R_2(j, s) = \\{x \\mid x_j > s\\}$$
                </div>
              </div>
    `,
    stage: `
              <div id="station-1-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <!-- Controles -->
                <div class="flex flex-wrap items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
                  <select id="s1-preset" class="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium">
                    <option value="credit">Cenário: Risco de Crédito</option>
                    <option value="xor">Cenário: Quadrantes XOR</option>
                    <option value="moons">Cenário: Fronteira Curva</option>
                  </select>

                  <div class="inline-flex rounded-md border border-slate-300 dark:border-slate-700 overflow-hidden">
                    <button type="button" data-s1-axis="x" class="s1-axis-btn px-2.5 py-1.5 font-mono font-semibold bg-indigo-600 text-white">Corte em X₁</button>
                    <button type="button" data-s1-axis="y" class="s1-axis-btn px-2.5 py-1.5 font-mono font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300">Corte em X₂</button>
                  </div>

                  <label class="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span class="text-slate-500 font-mono">s =</span>
                    <input id="s1-threshold" type="range" min="10" max="90" value="50" class="w-24 accent-indigo-600">
                    <span id="s1-threshold-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400 w-8">0.50</span>
                  </label>

                  <button type="button" id="s1-apply-btn" class="px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors">
                    Aplicar corte
                  </button>
                  <button type="button" id="s1-auto-btn" class="px-3 py-1.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold hover:opacity-90 transition-opacity">
                    Melhor corte automático
                  </button>
                  <button type="button" id="s1-undo-btn" class="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                    Desfazer
                  </button>
                  <button type="button" id="s1-reset-btn" class="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                    Limpar cortes
                  </button>
                </div>

                <!-- Palco Visual Duplo -->
                <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  <div class="fit-col lg:col-span-6 space-y-2">
                    <div class="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Clique no plano para adicionar ponto:</span>
                      <div class="inline-flex gap-1">
                        <button type="button" data-s1-class="0" class="s1-class-btn px-2 py-0.5 rounded font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">Classe A</button>
                        <button type="button" data-s1-class="1" class="s1-class-btn px-2 py-0.5 rounded font-medium bg-slate-100 dark:bg-slate-800 text-slate-500">Classe B</button>
                      </div>
                    </div>
                    <div class="fit-canvas rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                      <canvas id="s1-canvas" width="440" height="320" class="w-full h-auto block cursor-crosshair"></canvas>
                    </div>
                  </div>

                  <div class="fit-col lg:col-span-6 space-y-2">
                    <div class="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Estrutura da árvore resultante</span>
                      <span id="s1-stats" class="font-mono text-slate-700 dark:text-slate-300">0 cortes &bull; 1 folha</span>
                    </div>
                    <div id="s1-tree-svg" class="fit-svg rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-2 min-h-[260px] flex items-center justify-center"></div>
                  </div>
                </div>
              </div>
    `,
    // Monta os eventos dentro de "container" e devolve a função que redesenha a estação.
    setup(container, viz) {
  let s1Dataset = generatePresetDataset("credit", 0.04, 17);
  let s1Points = s1Dataset.train.slice(0, 48).map(p => ({ ...p }));
  let s1Axis = "x";
  let s1Threshold = 0.5;
  let s1ClickClass = 0;
  let s1Splits = []; // lista sequencial de { leafId, feature, threshold }

  function buildManualTree(points, splits) {
    let nextId = 0;
    function makeLeaf(pts, depth, bounds) {
      const counts = computeClassCounts(pts);
      return {
        id: `m${nextId++}`,
        depth,
        bounds,
        counts,
        impurity: giniImpurity(pts),
        prediction: counts.c1 > counts.c0 ? 1 : 0,
        prob1: counts.total > 0 ? counts.c1 / counts.total : 0.5,
        isLeaf: true,
        _points: pts
      };
    }

    const root = makeLeaf(points, 0, { xMin: 0, xMax: 1, yMin: 0, yMax: 1 });
    let leafCount = 1;

    function findLeafById(node, id) {
      if (!node) return null;
      if (node.isLeaf) return node.id === id ? node : null;
      return findLeafById(node.left, id) || findLeafById(node.right, id);
    }

    splits.forEach(sp => {
      // Se leafId for "auto", pega a folha mais impura com mais pontos
      let targetLeaf = sp.leafId ? findLeafById(root, sp.leafId) : null;
      if (!targetLeaf) {
        const leaves = [];
        const collect = (n) => {
          if (!n) return;
          if (n.isLeaf) leaves.push(n);
          else { collect(n.left); collect(n.right); }
        };
        collect(root);
        leaves.sort((a, b) => (b.impurity * b.counts.total) - (a.impurity * a.counts.total));
        targetLeaf = leaves[0];
      }
      if (!targetLeaf || !targetLeaf.isLeaf) return;

      const leftPts = [];
      const rightPts = [];
      targetLeaf._points.forEach(pt => {
        if (pt[sp.feature] <= sp.threshold) leftPts.push(pt);
        else rightPts.push(pt);
      });

      const b = targetLeaf.bounds;
      const leftBounds = sp.feature === "x" ? { ...b, xMax: sp.threshold } : { ...b, yMax: sp.threshold };
      const rightBounds = sp.feature === "x" ? { ...b, xMin: sp.threshold } : { ...b, yMin: sp.threshold };

      targetLeaf.isLeaf = false;
      targetLeaf.feature = sp.feature;
      targetLeaf.threshold = sp.threshold;
      targetLeaf.left = makeLeaf(leftPts, targetLeaf.depth + 1, leftBounds);
      targetLeaf.right = makeLeaf(rightPts, targetLeaf.depth + 1, rightBounds);
      leafCount++;
    });

    return { root, leafCount };
  }

  function findImpureLeafContaining(tree) {
    const leaves = [];
    const walk = (n) => {
      if (!n) return;
      if (n.isLeaf) leaves.push(n);
      else { walk(n.left); walk(n.right); }
    };
    walk(tree);
    leaves.sort((a, b) => (b.impurity * b.counts.total) - (a.impurity * a.counts.total));
    return leaves[0] || tree;
  }

  function renderStation1() {
    const { root, leafCount } = buildManualTree(s1Points, s1Splits);
    const treeBox = container.querySelector("#s1-tree-svg");
    const statsEl = container.querySelector("#s1-stats");
    const thrValEl = container.querySelector("#s1-threshold-val");
    if (thrValEl) thrValEl.textContent = s1Threshold.toFixed(2);
    if (statsEl) statsEl.textContent = `${s1Splits.length} corte(s) • ${leafCount} folha(s)`;
    const canvas = container.querySelector("#s1-canvas");
    if (viz.station1) {
      viz.station1({
        canvas,
        treeBox,
        root,
        points: s1Points,
        axis: s1Axis,
        threshold: s1Threshold,
        classNames: s1Dataset.classNames
      });
      return;
    }
    if (treeBox) {
      treeBox.innerHTML = buildSvgTreeMarkup(root, {
        featureNames: ["X₁", "X₂"],
        classNames: s1Dataset.classNames,
        width: 520,
        height: 260
      });
    }

    if (!canvas || typeof canvas.getContext !== "function") return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width || 440;
    const h = canvas.height || 320;
    ctx.clearRect(0, 0, w, h);

    function drawLeafRegions(node) {
      if (!node) return;
      if (node.isLeaf) {
        const x0 = node.bounds.xMin * w;
        const y0 = (1 - node.bounds.yMax) * h;
        const rw = (node.bounds.xMax - node.bounds.xMin) * w;
        const rh = (node.bounds.yMax - node.bounds.yMin) * h;
        const alpha = 0.08 + Math.abs(node.prob1 - 0.5) * 0.34;
        ctx.fillStyle = node.prediction === 0
          ? `rgba(79, 70, 229, ${alpha})`
          : `rgba(217, 119, 6, ${alpha})`;
        ctx.fillRect(x0, y0, rw, rh);
        ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x0, y0, rw, rh);
        return;
      }
      drawLeafRegions(node.left);
      drawLeafRegions(node.right);
    }
    drawLeafRegions(root);

    // Linha tracejada do corte candidato atual
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (s1Axis === "x") {
      const px = s1Threshold * w;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
    } else {
      const py = (1 - s1Threshold) * h;
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
    }
    ctx.stroke();
    ctx.restore();

    s1Points.forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x * w, (1 - pt.y) * h, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pt.label === 0 ? "#4f46e5" : "#d97706";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
  }

  container.querySelector("#s1-preset").addEventListener("change", (e) => {
    s1Dataset = generatePresetDataset(e.target.value, 0.04, 17);
    s1Points = s1Dataset.train.slice(0, 48).map(p => ({ ...p }));
    s1Splits = [];
    renderStation1();
  });

  function syncS1AxisButtons() {
    container.querySelectorAll(".s1-axis-btn").forEach(b => {
      const active = b.getAttribute("data-s1-axis") === s1Axis;
      b.className = active
        ? "s1-axis-btn px-2.5 py-1.5 font-mono font-semibold bg-indigo-600 text-white"
        : "s1-axis-btn px-2.5 py-1.5 font-mono font-medium bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300";
    });
  }

  container.querySelectorAll(".s1-axis-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      s1Axis = btn.getAttribute("data-s1-axis");
      syncS1AxisButtons();
      renderStation1();
    });
  });

  container.querySelectorAll(".s1-class-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      s1ClickClass = Number(btn.getAttribute("data-s1-class"));
      container.querySelectorAll(".s1-class-btn").forEach(b => {
        const c = Number(b.getAttribute("data-s1-class"));
        b.className = c === s1ClickClass
          ? (c === 0
              ? "s1-class-btn px-2 py-0.5 rounded font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300"
              : "s1-class-btn px-2 py-0.5 rounded font-semibold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300")
          : "s1-class-btn px-2 py-0.5 rounded font-medium bg-slate-100 dark:bg-slate-800 text-slate-500";
      });
    });
  });

  container.querySelector("#s1-threshold").addEventListener("input", (e) => {
    s1Threshold = Number(e.target.value) / 100;
    renderStation1();
  });

  container.querySelector("#s1-apply-btn").addEventListener("click", () => {
    const { root } = buildManualTree(s1Points, s1Splits);
    // Escolhe a folha cujo intervalo contém o corte candidato (ou a mais impura)
    const leaves = [];
    const walk = (n) => {
      if (!n) return;
      if (n.isLeaf) leaves.push(n);
      else { walk(n.left); walk(n.right); }
    };
    walk(root);
    const matching = leaves.filter(l =>
      s1Axis === "x"
        ? s1Threshold > l.bounds.xMin + 0.02 && s1Threshold < l.bounds.xMax - 0.02
        : s1Threshold > l.bounds.yMin + 0.02 && s1Threshold < l.bounds.yMax - 0.02
    );
    matching.sort((a, b) => (b.impurity * b.counts.total) - (a.impurity * a.counts.total));
    const chosen = matching[0] || findImpureLeafContaining(root);
    if (chosen) {
      s1Splits.push({ leafId: chosen.id, feature: s1Axis, threshold: s1Threshold });
      renderStation1();
    }
  });

  container.querySelector("#s1-auto-btn").addEventListener("click", () => {
    const { root } = buildManualTree(s1Points, s1Splits);
    const targetLeaf = findImpureLeafContaining(root);
    if (!targetLeaf || targetLeaf._points.length < 2) return;
    const best = findBestSplit(targetLeaf._points, "gini", 1);
    if (best) {
      s1Axis = best.feature;
      s1Threshold = Number(best.threshold.toFixed(2));
      const slider = container.querySelector("#s1-threshold");
      if (slider) slider.value = String(Math.round(s1Threshold * 100));
      s1Splits.push({ leafId: targetLeaf.id, feature: best.feature, threshold: best.threshold });
      syncS1AxisButtons();
      renderStation1();
    }
  });

  container.querySelector("#s1-undo-btn").addEventListener("click", () => {
    s1Splits.pop();
    renderStation1();
  });

  container.querySelector("#s1-reset-btn").addEventListener("click", () => {
    s1Splits = [];
    renderStation1();
  });

  const s1Canvas = container.querySelector("#s1-canvas");
  if (s1Canvas && typeof s1Canvas.addEventListener === "function") {
    s1Canvas.addEventListener("click", (e) => {
      if (typeof s1Canvas.getBoundingClientRect !== "function") return;
      const rect = s1Canvas.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      const x = Math.max(0.03, Math.min(0.97, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0.03, Math.min(0.97, 1 - (e.clientY - rect.top) / rect.height));
      s1Points.push({ x, y, label: s1ClickClass });
      renderStation1();
    });
  }

      return renderStation1;
    }
  };
}
