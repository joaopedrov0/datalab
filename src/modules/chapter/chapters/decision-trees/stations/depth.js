// Estação interativa: Profundidade, Poda e Overfitting.

import {
  generatePresetDataset,
  impurity,
  trainDecisionTree,
  evaluateAccuracy,
  getTreeMetrics,
  computeDepthCurve
} from "../../../../../engine/decisionTree.js";
import { buildSvgTreeMarkup } from "../treeSvg.js";

export function depthStation() {
  return {
    id: "demo-profundidade-poda",
    title: "Profundidade, Poda e Overfitting",
    intro: `
              <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
                Árvores rasas subajustam (<em>underfitting</em>); árvores profundas demais memorizam ruído (<em>overfitting</em>). Passe o mouse ou clique em qualquer nó da árvore para iluminar sua região exata no plano 2D (<em>linked brushing</em>).
              </p>
    `,
    stage: `
              <div id="station-3-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <!-- Controles de Hiperparâmetros -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pb-4 border-b border-slate-100 dark:border-slate-800 text-xs">
                  <div class="space-y-1">
                    <label class="text-slate-500 font-medium block">Dataset</label>
                    <select id="s3-preset" class="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium">
                      <option value="credit">Risco de Crédito</option>
                      <option value="moons">Fronteira Curva</option>
                      <option value="xor">Quadrantes XOR</option>
                      <option value="concentric">Anel Central</option>
                    </select>
                  </div>

                  <div class="space-y-1">
                    <div class="flex justify-between">
                      <label class="text-slate-500 font-medium">Profundidade Máx.</label>
                      <span id="s3-depth-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">3</span>
                    </div>
                    <input id="s3-depth" type="range" min="1" max="7" value="3" class="w-full accent-indigo-600">
                  </div>

                  <div class="space-y-1">
                    <div class="flex justify-between">
                      <label class="text-slate-500 font-medium">Mín. Amostras</label>
                      <span id="s3-minsplit-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">4</span>
                    </div>
                    <input id="s3-minsplit" type="range" min="2" max="20" value="4" class="w-full accent-indigo-600">
                  </div>

                  <div class="space-y-1">
                    <div class="flex justify-between">
                      <label class="text-slate-500 font-medium">Ruído nos Rótulos</label>
                      <span id="s3-noise-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">12%</span>
                    </div>
                    <input id="s3-noise" type="range" min="0" max="30" value="12" class="w-full accent-indigo-600">
                  </div>

                  <div class="flex flex-col justify-between">
                    <div class="flex items-center justify-between">
                      <span class="text-slate-500 font-medium">Critério</span>
                      <select id="s3-criterion" class="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]">
                        <option value="gini">Gini</option>
                        <option value="entropy">Entropia</option>
                      </select>
                    </div>
                    <label class="inline-flex items-center gap-2 cursor-pointer pt-1">
                      <input id="s3-show-test" type="checkbox" checked class="accent-indigo-600">
                      <span class="text-slate-700 dark:text-slate-300 font-medium">Mostrar pontos de teste</span>
                    </label>
                  </div>
                </div>

                <!-- Canvas 2D + Árvore Sincronizada -->
                <div class="s3-main grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div class="s3-plane fit-col lg:col-span-6 space-y-2">
                    <div class="fit-canvas rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                      <canvas id="s3-canvas" width="460" height="330" class="w-full h-auto block"></canvas>
                    </div>
                    <div id="s3-hovered-node-info" class="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-600 dark:text-slate-300">
                      Passe o mouse em um nó da árvore ao lado para inspecionar sua região.
                    </div>
                  </div>

                  <div class="s3-side fit-col lg:col-span-6 space-y-3">
                    <div id="s3-tree-svg" class="fit-svg rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-2 overflow-x-auto"></div>
                    <!-- Métricas compactas -->
                    <div class="grid grid-cols-4 gap-2 text-center text-xs">
                      <div class="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                        <span class="block text-[10px] text-slate-400">Treino</span>
                        <span id="s3-acc-train" class="font-mono font-bold text-slate-900 dark:text-white">--</span>
                      </div>
                      <div class="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                        <span class="block text-[10px] text-slate-400">Teste</span>
                        <span id="s3-acc-test" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">--</span>
                      </div>
                      <div class="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                        <span class="block text-[10px] text-slate-400">Folhas</span>
                        <span id="s3-leaf-count" class="font-mono font-bold text-slate-900 dark:text-white">--</span>
                      </div>
                      <div class="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                        <span class="block text-[10px] text-slate-400">Prof. Real</span>
                        <span id="s3-real-depth" class="font-mono font-bold text-slate-900 dark:text-white">--</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Curva de Validação por Profundidade -->
                <div class="s3-curve fit-col p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950 space-y-1.5">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold text-slate-800 dark:text-slate-200">Curva de Generalização: Acurácia Treino vs. Teste por Profundidade</span>
                    <span class="text-[11px] font-mono text-slate-400">Linha tracejada = profundidade atual</span>
                  </div>
                  <div id="s3-depth-curve" class="fit-svg"></div>
                </div>
              </div>
    `,
    // Monta os eventos dentro de "container" e devolve a função que redesenha a estação.
    setup(container, viz) {
  let s3Preset = "credit";
  let s3MaxDepth = 3;
  let s3MinSplit = 4;
  let s3Noise = 0.12;
  let s3Criterion = "gini";
  let s3ShowTest = true;
  let s3HoveredNodeId = null;
  let s3Dataset = generatePresetDataset(s3Preset, s3Noise, 101);
  let s3Tree = null;

  function findNodeById(node, id) {
    if (!node || !id) return null;
    if (node.id === id) return node;
    return findNodeById(node.left, id) || findNodeById(node.right, id);
  }

  function drawStation3Canvas() {
    const canvas = container.querySelector("#s3-canvas");
    if (!canvas || typeof canvas.getContext !== "function" || !s3Tree) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width || 460;
    const h = canvas.height || 330;
    ctx.clearRect(0, 0, w, h);

    function drawLeaves(node) {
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
        ctx.strokeStyle = "rgba(148, 163, 184, 0.38)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x0, y0, rw, rh);
        return;
      }
      drawLeaves(node.left);
      drawLeaves(node.right);
    }
    drawLeaves(s3Tree);

    // Linked Brushing: destacar região exata do nó sob o cursor
    const hoveredNode = findNodeById(s3Tree, s3HoveredNodeId);
    if (hoveredNode) {
      const b = hoveredNode.bounds;
      ctx.save();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 3;
      ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
      const x0 = b.xMin * w;
      const y0 = (1 - b.yMax) * h;
      const rw = (b.xMax - b.xMin) * w;
      const rh = (b.yMax - b.yMin) * h;
      ctx.fillRect(x0, y0, rw, rh);
      ctx.strokeRect(x0, y0, rw, rh);
      ctx.restore();
    }

    // Pontos de Treino (círculos sólidos)
    s3Dataset.train.forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x * w, (1 - pt.y) * h, 4, 0, Math.PI * 2);
      ctx.fillStyle = pt.label === 0 ? "#4f46e5" : "#d97706";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Pontos de Teste (losangos abertos)
    if (s3ShowTest) {
      s3Dataset.test.forEach(pt => {
        const px = pt.x * w;
        const py = (1 - pt.y) * h;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = pt.label === 0 ? "rgba(79,70,229,0.2)" : "rgba(217,119,6,0.2)";
        ctx.strokeStyle = pt.label === 0 ? "#312e81" : "#92400e";
        ctx.lineWidth = 1.5;
        ctx.fillRect(-3.5, -3.5, 7, 7);
        ctx.strokeRect(-3.5, -3.5, 7, 7);
        ctx.restore();
      });
    }
  }

  function updateHoveredNodeInfo() {
    const infoEl = container.querySelector("#s3-hovered-node-info");
    if (!infoEl) return;
    const node = findNodeById(s3Tree, s3HoveredNodeId);
    if (!node) {
      infoEl.textContent = "Passe o mouse em um nó da árvore ao lado para inspecionar sua região.";
      return;
    }
    const featName = node.feature === "x" ? s3Dataset.featureNames[0] : s3Dataset.featureNames[1];
    infoEl.textContent = node.isLeaf
      ? `Folha ${node.id}: prediz "${s3Dataset.classNames[node.prediction]}" | n=${node.counts.total} | Impureza=${node.impurity.toFixed(3)}`
      : `Nó ${node.id}: regra ${featName} ≤ ${node.threshold.toFixed(2)} | n=${node.counts.total} | Ganho=${node.gain.toFixed(3)}`;
  }

  // Linked brushing compartilhado entre o baseline e as variantes de árvore
  function hoverS3Node(nodeId) {
    s3HoveredNodeId = nodeId;
    drawStation3Canvas();
    updateHoveredNodeInfo();
    viz.s3Highlight?.(container.querySelector("#s3-tree-svg"), nodeId);
  }

  function toggleS3Node(nodeId) {
    hoverS3Node(s3HoveredNodeId === nodeId ? null : nodeId);
  }

  function renderStation3() {
    s3Tree = trainDecisionTree(s3Dataset.train, {
      maxDepth: s3MaxDepth,
      minSamplesSplit: s3MinSplit,
      criterion: s3Criterion
    });
    const trainAcc = evaluateAccuracy(s3Tree, s3Dataset.train);
    const testAcc = evaluateAccuracy(s3Tree, s3Dataset.test);
    const metrics = getTreeMetrics(s3Tree);

    const depthVal = container.querySelector("#s3-depth-val");
    const splitVal = container.querySelector("#s3-minsplit-val");
    const noiseVal = container.querySelector("#s3-noise-val");
    if (depthVal) depthVal.textContent = String(s3MaxDepth);
    if (splitVal) splitVal.textContent = String(s3MinSplit);
    if (noiseVal) noiseVal.textContent = `${Math.round(s3Noise * 100)}%`;

    const accTrainEl = container.querySelector("#s3-acc-train");
    const accTestEl = container.querySelector("#s3-acc-test");
    const leafEl = container.querySelector("#s3-leaf-count");
    const realDepthEl = container.querySelector("#s3-real-depth");
    if (accTrainEl) accTrainEl.textContent = `${(trainAcc * 100).toFixed(1)}%`;
    if (accTestEl) accTestEl.textContent = `${(testAcc * 100).toFixed(1)}%`;
    if (leafEl) leafEl.textContent = String(metrics.leafCount);
    if (realDepthEl) realDepthEl.textContent = String(metrics.actualDepth);

    const treeContainer = container.querySelector("#s3-tree-svg");
    if (treeContainer && viz.s3Tree) {
      viz.s3Tree(treeContainer, {
        tree: s3Tree,
        featureNames: s3Dataset.featureNames,
        classNames: s3Dataset.classNames,
        selectedId: s3HoveredNodeId,
        onHover: hoverS3Node,
        onToggle: toggleS3Node
      });
    } else if (treeContainer) {
      treeContainer.innerHTML = buildSvgTreeMarkup(s3Tree, {
        featureNames: s3Dataset.featureNames,
        classNames: s3Dataset.classNames,
        selectedNodeId: s3HoveredNodeId,
        interactiveNodes: true,
        width: 540,
        height: 260
      });
      treeContainer.querySelectorAll("[data-tree-node]").forEach(g => {
        const nid = g.getAttribute("data-tree-node");
        g.addEventListener("mouseenter", () => hoverS3Node(nid));
        g.addEventListener("mouseleave", () => hoverS3Node(null));
        g.addEventListener("click", () => toggleS3Node(nid));
      });
    }

    // Curva de Acurácia por Profundidade
    const curveEl = container.querySelector("#s3-depth-curve");
    if (curveEl) {
      const curve = computeDepthCurve(s3Dataset.train, s3Dataset.test, {
        maxDepthLimit: 7,
        minSamplesSplit: s3MinSplit,
        criterion: s3Criterion
      });
      const W = 720, H = 145, px = 42, py = 16, pw = W - px - 20, ph = H - py - 24;
      const toX = d => px + ((d - 1) / 6) * pw;
      const toY = acc => py + (1 - (Math.max(0.4, Math.min(1, acc)) - 0.4) / 0.6) * ph;
      const trainPath = curve.map((c, i) => `${i === 0 ? "M" : "L"} ${toX(c.depth).toFixed(1)} ${toY(c.trainAcc).toFixed(1)}`).join(" ");
      const testPath = curve.map((c, i) => `${i === 0 ? "M" : "L"} ${toX(c.depth).toFixed(1)} ${toY(c.testAcc).toFixed(1)}`).join(" ");

      if (viz.depthCurve) {
        viz.depthCurve(curveEl, { curve, depth: s3MaxDepth });
      } else curveEl.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block">
          <line x1="${px}" y1="${py + ph}" x2="${px + pw}" y2="${py + ph}" stroke="rgba(148,163,184,0.45)" />
          <line x1="${px}" y1="${py}" x2="${px}" y2="${py + ph}" stroke="rgba(148,163,184,0.45)" />
          <line x1="${toX(s3MaxDepth).toFixed(1)}" y1="${py}" x2="${toX(s3MaxDepth).toFixed(1)}" y2="${py + ph}" stroke="#10b981" stroke-width="1.6" stroke-dasharray="4 3" />
          <path d="${trainPath}" fill="none" stroke="#94a3b8" stroke-width="2" />
          <path d="${testPath}" fill="none" stroke="#4f46e5" stroke-width="2.4" />
          ${curve.map(c => `
            <circle cx="${toX(c.depth).toFixed(1)}" cy="${toY(c.trainAcc).toFixed(1)}" r="3.5" fill="#94a3b8" />
            <circle cx="${toX(c.depth).toFixed(1)}" cy="${toY(c.testAcc).toFixed(1)}" r="4" fill="#4f46e5" />
            <text x="${toX(c.depth).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" class="fill-slate-400 font-mono">d=${c.depth}</text>
          `).join("")}
          <text x="${px + 8}" y="${py + 12}" font-size="10" class="fill-slate-400 font-mono">— Treino</text>
          <text x="${px + 72}" y="${py + 12}" font-size="10" class="fill-indigo-600 font-mono">— Teste</text>
        </svg>
      `;
    }

    drawStation3Canvas();
  }

  container.querySelector("#s3-preset").addEventListener("change", (e) => {
    s3Preset = e.target.value;
    s3Dataset = generatePresetDataset(s3Preset, s3Noise, 101);
    s3HoveredNodeId = null;
    renderStation3();
  });
  container.querySelector("#s3-depth").addEventListener("input", (e) => {
    s3MaxDepth = Number(e.target.value);
    s3HoveredNodeId = null;
    renderStation3();
  });
  container.querySelector("#s3-minsplit").addEventListener("input", (e) => {
    s3MinSplit = Number(e.target.value);
    s3HoveredNodeId = null;
    renderStation3();
  });
  container.querySelector("#s3-noise").addEventListener("input", (e) => {
    s3Noise = Number(e.target.value) / 100;
    s3Dataset = generatePresetDataset(s3Preset, s3Noise, 101);
    s3HoveredNodeId = null;
    renderStation3();
  });
  container.querySelector("#s3-criterion").addEventListener("change", (e) => {
    s3Criterion = e.target.value;
    renderStation3();
  });
  container.querySelector("#s3-show-test").addEventListener("change", (e) => {
    s3ShowTest = e.target.checked;
    drawStation3Canvas();
  });

      return renderStation3;
    }
  };
}
