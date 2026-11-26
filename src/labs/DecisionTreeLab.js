// Bancada Experimental Modular: Árvores de Decisão (CART 2D Interativa)

import {
  generatePresetDataset,
  trainDecisionTree,
  evaluateAccuracy,
  getTreeMetrics,
  predictWithPath
} from "../engine/decisionTree.js";
import { Icons } from "../components/Icons.js";

export function renderDecisionTreeLab() {
  const container = document.createElement("div");
  container.className = "p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5";

  let presetId = "credit";
  let criterion = "gini";
  let maxDepth = 3;
  let minSamplesSplit = 4;
  let noise = 0.08;
  let dataset = generatePresetDataset(presetId, noise, 42);
  let probePoint = { x: 0.56, y: 0.52 };

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
      <div>
        <div class="flex items-center gap-2">
          <span class="p-1.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">${Icons.gitBranch("w-4 h-4")}</span>
          <h3 class="text-base font-bold text-slate-900 dark:text-white">Simulador CART 2D: Árvores de Decisão</h3>
        </div>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Ajuste profundidade, critério de pureza e ruído para observar fronteiras ortogonais e clique no gráfico para testar uma predição.
        </p>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <select id="dt-lab-preset" class="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200">
          <option value="credit">Risco de Crédito</option>
          <option value="moons">Fronteira Curva</option>
          <option value="xor">Quadrantes XOR</option>
          <option value="concentric">Anel Central</option>
        </select>
        <select id="dt-lab-criterion" class="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200">
          <option value="gini">Gini</option>
          <option value="entropy">Entropia</option>
        </select>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div class="lg:col-span-4 space-y-4">
        <div class="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <div>
            <div class="flex justify-between mb-1">
              <span class="font-medium text-slate-700 dark:text-slate-300">Profundidade Máxima</span>
              <span id="dt-lab-depth-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">3</span>
            </div>
            <input id="dt-lab-depth" type="range" min="1" max="6" value="3" class="w-full accent-indigo-600">
          </div>
          <div>
            <div class="flex justify-between mb-1">
              <span class="font-medium text-slate-700 dark:text-slate-300">Mín. Amostras p/ Dividir</span>
              <span id="dt-lab-split-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">4</span>
            </div>
            <input id="dt-lab-split" type="range" min="2" max="20" value="4" class="w-full accent-indigo-600">
          </div>
          <div>
            <div class="flex justify-between mb-1">
              <span class="font-medium text-slate-700 dark:text-slate-300">Ruído nos Rótulos</span>
              <span id="dt-lab-noise-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">8%</span>
            </div>
            <input id="dt-lab-noise" type="range" min="0" max="30" value="8" class="w-full accent-indigo-600">
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5 text-xs">
          <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Treino</span>
            <span id="dt-lab-train-acc" class="text-base font-mono font-bold text-slate-900 dark:text-white">--</span>
          </div>
          <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Teste</span>
            <span id="dt-lab-test-acc" class="text-base font-mono font-bold text-indigo-600 dark:text-indigo-400">--</span>
          </div>
          <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Folhas</span>
            <span id="dt-lab-leaves" class="text-base font-mono font-bold text-slate-900 dark:text-white">--</span>
          </div>
          <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Predição do Clique</span>
            <span id="dt-lab-probe" class="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">--</span>
          </div>
        </div>
      </div>

      <div class="lg:col-span-8">
        <div class="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <canvas id="dt-lab-canvas" width="560" height="340" class="w-full h-auto block cursor-crosshair"></canvas>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector("#dt-lab-canvas");
  const presetSel = container.querySelector("#dt-lab-preset");
  const criterionSel = container.querySelector("#dt-lab-criterion");
  const depthInput = container.querySelector("#dt-lab-depth");
  const splitInput = container.querySelector("#dt-lab-split");
  const noiseInput = container.querySelector("#dt-lab-noise");

  function drawRegions(ctx, node, w, h) {
    if (!node) return;
    if (node.isLeaf) {
      const x0 = node.bounds.xMin * w;
      const y0 = (1 - node.bounds.yMax) * h;
      const rw = (node.bounds.xMax - node.bounds.xMin) * w;
      const rh = (node.bounds.yMax - node.bounds.yMin) * h;
      const conf = Math.abs(node.prob1 - 0.5) * 2;
      const alpha = 0.08 + conf * 0.22;
      ctx.fillStyle = node.prediction === 0
        ? `rgba(79, 70, 229, ${alpha})`
        : `rgba(217, 119, 6, ${alpha})`;
      ctx.fillRect(x0, y0, rw, rh);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, y0, rw, rh);
      return;
    }
    drawRegions(ctx, node.left, w, h);
    drawRegions(ctx, node.right, w, h);
  }

  function update() {
    const tree = trainDecisionTree(dataset.train, {
      maxDepth,
      minSamplesSplit,
      criterion
    });
    const trainAcc = evaluateAccuracy(tree, dataset.train);
    const testAcc = evaluateAccuracy(tree, dataset.test);
    const metrics = getTreeMetrics(tree);
    const probeRes = predictWithPath(tree, probePoint);

    const depthValEl = container.querySelector("#dt-lab-depth-val");
    const splitValEl = container.querySelector("#dt-lab-split-val");
    const noiseValEl = container.querySelector("#dt-lab-noise-val");
    const trainAccEl = container.querySelector("#dt-lab-train-acc");
    const testAccEl = container.querySelector("#dt-lab-test-acc");
    const leavesEl = container.querySelector("#dt-lab-leaves");
    const probeEl = container.querySelector("#dt-lab-probe");

    if (depthValEl) depthValEl.textContent = String(maxDepth);
    if (splitValEl) splitValEl.textContent = String(minSamplesSplit);
    if (noiseValEl) noiseValEl.textContent = `${Math.round(noise * 100)}%`;
    if (trainAccEl) trainAccEl.textContent = `${(trainAcc * 100).toFixed(1)}%`;
    if (testAccEl) testAccEl.textContent = `${(testAcc * 100).toFixed(1)}%`;
    if (leavesEl) leavesEl.textContent = String(metrics.leafCount);
    if (probeEl) probeEl.textContent = dataset.classNames[probeRes.prediction];

    if (!canvas || typeof canvas.getContext !== "function") return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width || 560;
    const h = canvas.height || 340;
    ctx.clearRect(0, 0, w, h);
    drawRegions(ctx, tree, w, h);

    dataset.train.forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x * w, (1 - pt.y) * h, 4, 0, Math.PI * 2);
      ctx.fillStyle = pt.label === 0 ? "#4f46e5" : "#d97706";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Ponto de consulta
    ctx.beginPath();
    ctx.arc(probePoint.x * w, (1 - probePoint.y) * h, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#10b981";
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  presetSel.addEventListener("change", () => {
    presetId = presetSel.value;
    dataset = generatePresetDataset(presetId, noise, 42);
    update();
  });
  criterionSel.addEventListener("change", () => {
    criterion = criterionSel.value;
    update();
  });
  depthInput.addEventListener("input", () => {
    maxDepth = Number(depthInput.value);
    update();
  });
  splitInput.addEventListener("input", () => {
    minSamplesSplit = Number(splitInput.value);
    update();
  });
  noiseInput.addEventListener("input", () => {
    noise = Number(noiseInput.value) / 100;
    dataset = generatePresetDataset(presetId, noise, 42);
    update();
  });

  if (canvas && typeof canvas.addEventListener === "function") {
    canvas.addEventListener("click", (e) => {
      if (typeof canvas.getBoundingClientRect !== "function") return;
      const rect = canvas.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      probePoint = {
        x: Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width)),
        y: Math.max(0.02, Math.min(0.98, 1 - (e.clientY - rect.top) / rect.height))
      };
      update();
    });
  }

  update();
  return container;
}
