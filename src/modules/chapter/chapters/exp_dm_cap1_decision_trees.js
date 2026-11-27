// Capítulo Experimental 1: Árvores de Decisão (Interactive-First + Texto & Teoria Opcional)

import { getAdjacentChapters } from "../../../data/curriculum.js";
import {
  generatePresetDataset,
  computeClassCounts,
  giniImpurity,
  shannonEntropy,
  impurity,
  evaluateSplit,
  findBestSplit,
  trainDecisionTree,
  predictWithPath,
  evaluateAccuracy,
  getTreeMetrics,
  computeDepthCurve
} from "../../../engine/decisionTree.js";
import { renderAutoChapterToc } from "../../../components/ChapterToc.js";
import { renderMath } from "../../../utils/mathRenderer.js";
import { termHint, initGlossaryTooltips } from "../../../components/GlossaryTooltip.js";
import { Icons } from "../../../components/Icons.js";
import { loadVizHooks } from "../viz/index.js";
import { resolveLayout, renderLayoutSwitcher, createSlideDeck } from "../layout/slideDeck.js";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Renderizador SVG reutilizável para Árvores Binárias (Estações 1, 3 e 4)
function buildSvgTreeMarkup(root, options = {}) {
  if (!root) return "";
  const {
    featureNames = ["X₁", "X₂"],
    classNames = ["Classe 0", "Classe 1"],
    highlightPath = null,
    selectedNodeId = null,
    interactiveNodes = false,
    width = 620,
    height = 310
  } = options;

  const nodes = [];
  const edges = [];
  let maxDepth = 0;
  let leafIndex = 0;

  function countLeaves(node) {
    if (!node) return 0;
    if (node.isLeaf || (!node.left && !node.right)) return 1;
    return countLeaves(node.left) + countLeaves(node.right);
  }

  const totalLeaves = Math.max(1, countLeaves(root));

  function measureDepth(node, d) {
    if (!node) return;
    if (d > maxDepth) maxDepth = d;
    measureDepth(node.left, d + 1);
    measureDepth(node.right, d + 1);
  }
  measureDepth(root, 0);

  const padX = 56;
  const padY = 44;
  const usableW = Math.max(160, width - padX * 2);
  const usableH = Math.max(120, height - padY * 2);
  const yStep = maxDepth > 0 ? usableH / maxDepth : 0;

  function assignCoords(node, depth) {
    if (!node) return 0;
    const isLeafNode = node.isLeaf || (!node.left && !node.right);
    const y = padY + depth * yStep;
    let x = padX + usableW / 2;

    if (isLeafNode) {
      x = totalLeaves === 1
        ? padX + usableW / 2
        : padX + (leafIndex / (totalLeaves - 1)) * usableW;
      leafIndex++;
    } else {
      const lx = assignCoords(node.left, depth + 1);
      const rx = assignCoords(node.right, depth + 1);
      x = (lx + rx) / 2;
      edges.push({ from: node.id, to: node.left.id, label: "Sim", isLeft: true });
      edges.push({ from: node.id, to: node.right.id, label: "Não", isLeft: false });
    }

    node._x = x;
    node._y = y;
    nodes.push(node);
    return x;
  }

  assignCoords(root, 0);
  const byId = new Map(nodes.map(n => [n.id, n]));
  const pathSet = highlightPath ? new Set(highlightPath) : null;

  const edgesSvg = edges.map(edge => {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) return "";
    const inPath = pathSet ? pathSet.has(a.id) && pathSet.has(b.id) : true;
    const stroke = pathSet
      ? (inPath ? "#4f46e5" : "rgba(148, 163, 184, 0.35)")
      : "rgba(148, 163, 184, 0.65)";
    const strokeWidth = pathSet && inPath ? 2.8 : 1.6;
    const midX = (a._x + b._x) / 2;
    const midY = (a._y + b._y) / 2 - 4;
    const ctrlY = (a._y + b._y) / 2;
    return `
      <path d="M ${a._x.toFixed(1)} ${a._y.toFixed(1)} C ${a._x.toFixed(1)} ${ctrlY.toFixed(1)}, ${b._x.toFixed(1)} ${ctrlY.toFixed(1)}, ${b._x.toFixed(1)} ${b._y.toFixed(1)}"
            fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" />
      <text x="${midX.toFixed(1)}" y="${midY.toFixed(1)}" text-anchor="middle"
            class="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono"
            style="opacity:${inPath ? 1 : 0.45}">${edge.label}</text>
    `;
  }).join("");

  const nodesSvg = nodes.map(node => {
    const isLeafNode = node.isLeaf || (!node.left && !node.right);
    const inPath = pathSet ? pathSet.has(node.id) : true;
    const isSelected = selectedNodeId === node.id;
    const wBox = isLeafNode ? 88 : 104;
    const hBox = 38;
    const rx = node._x - wBox / 2;
    const ry = node._y - hBox / 2;

    const fill = isLeafNode
      ? (node.prediction === 0 ? "#eef2ff" : "#fef3c7")
      : "#ffffff";
    const stroke = isSelected
      ? "#4f46e5"
      : pathSet && inPath
        ? "#4f46e5"
        : isLeafNode
          ? (node.prediction === 0 ? "#6366f1" : "#d97706")
          : "#cbd5e1";
    const strokeW = isSelected || (pathSet && inPath) ? 2.2 : 1.3;
    const opacity = pathSet && !inPath ? 0.35 : 1;

    const featIdx = node.feature === "x" ? 0 : 1;
    const topLabel = isLeafNode
      ? escapeHtml(classNames[node.prediction] || `C${node.prediction}`)
      : `${escapeHtml(featureNames[featIdx])} ≤ ${node.threshold.toFixed(2)}`;
    const subLabel = `n=${node.counts.total} (${node.counts.c0}/${node.counts.c1})`;

    return `
      <g ${interactiveNodes ? `data-tree-node="${node.id}" class="cursor-pointer"` : ""} style="opacity:${opacity}">
        <rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${wBox}" height="${hBox}" rx="7"
              fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
        <text x="${node._x.toFixed(1)}" y="${(node._y - 3).toFixed(1)}" text-anchor="middle"
              fill="#0f172a" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">
          ${topLabel}
        </text>
        <text x="${node._x.toFixed(1)}" y="${(node._y + 11).toFixed(1)}" text-anchor="middle"
              fill="#475569" font-size="9" font-family="JetBrains Mono, monospace">
          ${subLabel}
        </text>
      </g>
    `;
  }).join("");

  return `
    <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block select-none" role="img" aria-label="Diagrama da Árvore de Decisão">
      ${edgesSvg}
      ${nodesSvg}
    </svg>
  `;
}

function renderPaginationBlock(chapterId) {
  const { prev, next } = getAdjacentChapters(chapterId);
  if (!prev && !next) return "";
  return `
    <nav class="flex flex-wrap items-center justify-between gap-4 pt-8 mt-10 border-t border-slate-200 dark:border-slate-800" aria-label="Paginação de Capítulos">
      ${prev ? `
        <a href="#chapter/${prev.id}" class="inline-flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
          ${Icons.arrowLeft("w-4 h-4 shrink-0")}
          <span class="flex flex-col text-left">
            <span class="text-[11px] text-slate-400">Anterior</span>
            <span class="text-sm font-semibold">Cap. ${prev.number} — ${prev.title}</span>
          </span>
        </a>
      ` : `<span></span>`}

      ${next ? `
        <a href="#chapter/${next.id}" class="inline-flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors ml-auto">
          <span class="flex flex-col text-right">
            <span class="text-[11px] text-slate-400">Próximo</span>
            <span class="text-sm font-semibold">Cap. ${next.number} — ${next.title}</span>
          </span>
          ${Icons.arrowRight("w-4 h-4 shrink-0")}
        </a>
      ` : ""}
    </nav>
  `;
}

export function renderDecisionTreesChapter(container, axis, chapter) {
  const layout = resolveLayout(globalThis.window?.location?.search);
  const isSlides = layout.id === "slides";
  // Hooks de D3 e Plot, preenchidos após o download; vazio significa renderização SVG local.
  const viz = {};

  container.innerHTML = `
    <div class="dt-root space-y-6">
      <!-- Breadcrumbs -->
      <div class="dt-breadcrumbs flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
        <div class="flex items-center gap-1.5 min-w-0 truncate">
          <a href="#overview" class="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Início</a>
          <span>/</span>
          <a href="#axis/${axis.id}" class="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate">
            ${axis.title} (Exp.)
          </a>
          <span>/</span>
          <span class="text-slate-900 dark:text-slate-100 font-semibold truncate">Capítulo ${chapter.number}</span>
        </div>
        <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-600 text-white shrink-0">
          Experimental &bull; Interactive-First
        </span>
      </div>

      <!-- Layout Interno: Palco Principal + Sumário Direito Automático -->
      <div class="dt-columns flex gap-8 items-start relative">
        <div id="dt-chapter-main" class="flex-1 min-w-0 max-w-4xl space-y-8">
          <!-- Cabeçalho Enxuto + Alternador de Modo (Opção B) -->
          <header class="dt-header space-y-4">
            <div>
              <span class="dt-kicker text-[11px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
                ${axis.title} &bull; Capítulo ${chapter.number}
              </span>
              <h1 class="chapter-title-accent text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                ${chapter.title}
              </h1>
            </div>

            <p class="dt-lead text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
              Entenda árvores de decisão manipulando diretamente cortes no espaço 2D, curvas de pureza e poda ao vivo. O material textual completo fica disponível ao lado para consulta opcional.
            </p>

            <!-- Abas de Modo (Opção B) -->
            <div role="tablist" aria-label="Modo de visualização do capítulo" class="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button type="button" role="tab" id="tab-btn-demos" aria-selected="true" aria-controls="tab-panel-demos"
                      class="px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm">
                Demonstrações Interativas <span class="ml-1 font-mono text-[10px] opacity-75">4 estações</span>
              </button>
              <button type="button" role="tab" id="tab-btn-theory" aria-selected="false" aria-controls="tab-panel-theory"
                      class="px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
                Texto &amp; Teoria <span class="ml-1 font-mono text-[10px] opacity-65">Opcional</span>
              </button>
            </div>

            <!-- Navegação dos slides: preenchida pelo deck no modo slides -->
            <div id="dt-slide-nav" class="dt-slide-nav"></div>

            <div class="dt-layout-row flex flex-wrap items-center gap-2">
              ${renderLayoutSwitcher(layout, chapter.id)}
              <span id="dt-viz-status" role="status" class="text-[11px] font-mono text-amber-700 dark:text-amber-400"></span>
            </div>
          </header>

          <!-- PAINEL 1 (Padrão): Sequência de 4 Estações Visuais Interativas -->
          <div id="tab-panel-demos" role="tabpanel" aria-labelledby="tab-btn-demos" class="space-y-14">
            
            <!-- ESTAÇÃO 1: Particionamento Recursivo 2D -->
            <section id="demo-particionamento" class="space-y-4 scroll-mt-10">
              <div class="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                <h3 class="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  1. Particionamento Recursivo do Espaço 2D
                </h3>
                <button type="button" data-expand-station="station-1-stage" class="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  Ampliar estação
                </button>
              </div>

              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <p class="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                  Cada nó faz uma pergunta simples sobre um único eixo ($x_j \\le s$), dividindo o plano em retângulos progressivamente mais puros. Escolha um eixo e aplique cortes — ou clique no gráfico para inserir novos pontos.
                </p>
                <div class="px-3 py-1.5 rounded-lg bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono shrink-0">
                  $$R_1(j, s) = \\{x \\mid x_j \\le s\\}, \\; R_2(j, s) = \\{x \\mid x_j > s\\}$$
                </div>
              </div>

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
            </section>

            <!-- ESTAÇÃO 2: Pureza dos Nós (Gini, Entropia e Ganho de Informação) -->
            <section id="demo-impureza" class="space-y-4 scroll-mt-10">
              <div class="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                <h3 class="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  2. Pureza dos Nós: Gini, Entropia e Ganho de Informação
                </h3>
                <button type="button" data-expand-station="station-2-stage" class="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  Ampliar estação
                </button>
              </div>

              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <p class="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                  Deslize a barra de corte sobre as 20 amostras ordenadas (ou clique em qualquer bolinha para inverter sua classe) e veja em tempo real por que o algoritmo prefere cortes que maximizam o ganho $\\Delta I$.
                </p>
                <div class="px-3 py-1.5 rounded-lg bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono shrink-0">
                  $$G(S) = 1 - \\sum p_k^2 \\qquad H(S) = -\\sum p_k \\log_2 p_k$$
                </div>
              </div>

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
            </section>

            <!-- ESTAÇÃO 3: Profundidade, Poda e Overfitting -->
            <section id="demo-profundidade-poda" class="space-y-4 scroll-mt-10">
              <div class="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                <h3 class="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  3. Profundidade, Poda e Overfitting
                </h3>
                <button type="button" data-expand-station="station-3-stage" class="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  Ampliar estação
                </button>
              </div>

              <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
                Árvores rasas subajustam (<em>underfitting</em>); árvores profundas demais memorizam ruído (<em>overfitting</em>). Passe o mouse ou clique em qualquer nó da árvore para iluminar sua região exata no plano 2D (<em>linked brushing</em>).
              </p>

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
            </section>

            <!-- ESTAÇÃO 4: Rastreando uma Predição (Caixa-Branca) -->
            <section id="demo-caminho-predicao" class="space-y-4 scroll-mt-10">
              <div class="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                <h3 class="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  4. Rastreando uma Predição (Caixa-Branca)
                </h3>
                <button type="button" data-expand-station="station-4-stage" class="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  Ampliar estação
                </button>
              </div>

              <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
                Diferente de modelos caixa-preta, uma árvore de decisão explica exatamente <em>por que</em> tomou cada decisão. Ajuste os atributos da amostra de teste ou clique no mapa 2D para acompanhar o trajeto até a folha.
              </p>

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
            </section>
          </div>

          <!-- PAINEL 2 (Opcional): Texto & Teoria em Prosa Editorial -->
          <article id="tab-panel-theory" role="tabpanel" aria-labelledby="tab-btn-theory" class="hidden editorial-prose space-y-10 text-slate-700 dark:text-slate-300">
            
            <section id="sec-dt-historia" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                1. Origem Epistemológica e Contexto Histórico
              </h3>
              <p>
                As <strong>Árvores de Decisão</strong> nasceram do desejo prático de transformar bases de dados tabulares em regras explícitas do tipo <em>SE–ENTÃO</em>, compreensíveis tanto por estatísticos quanto por médicos, analistas de crédito e gestores. Diferente de modelos baseados em hiperplanos contínuos ou pesos sinápticos distribuídos, a árvore mimetiza o raciocínio diagnóstico sequencial humano: fazer a pergunta mais discriminativa primeiro e restringir as perguntas seguintes de acordo com cada resposta.
              </p>
              <p>
                O primeiro algoritmo automático de indução em árvore surgiu em 1963 com o <strong>AID (Automatic Interaction Detection)</strong>, desenvolvido por <strong>James N. Morgan</strong> e <strong>John A. Sonquist</strong> na Universidade de Michigan para analisar pesquisas socioeconômicas. Em 1984, os estatísticos <strong>Leo Breiman</strong>, <strong>Jerome Friedman</strong>, <strong>Richard Olshen</strong> e <strong>Charles Stone</strong> consolidaram a formulação moderna com o tratado <a href="https://openlibrary.org/works/OL18354262W/Classification_and_regression_trees" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline"><em>Classification and Regression Trees (CART)</em></a>, introduzindo divisões binárias ortogonais, o Índice de Gini e a poda por complexidade de custo.
              </p>
              <p>
                Em paralelo na comunidade de Inteligência Artificial e Aprendizado de Máquina, <strong>J. Ross Quinlan</strong> publicou em 1986 o seminal <a href="https://link.springer.com/article/10.1007/BF00116251" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline"><em>Induction of Decision Trees</em></a> apresentando o algoritmo <strong>ID3</strong> (e posteriormente o <strong>C4.5</strong> em 1993), fundamentando a escolha de atributos na Teoria Matemática da Informação proposta por <strong>Claude Shannon</strong> em 1948 (<a href="https://archive.org/details/bstj27-3-379" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline"><em>A Mathematical Theory of Communication</em></a>).
              </p>
            </section>

            <section id="sec-dt-matematica" class="space-y-5 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                2. Fundamentação Teórica e Formulação Matemática
              </h3>
              <p>
                Imagine organizar uma triagem hospitalar em que você só pode fazer perguntas binárias como <em>"a pressão sistólica é menor ou igual a 90?"</em> ou <em>"a idade passa de 65 anos?"</em>. Se uma única pergunta separa quase todos os pacientes graves dos estáveis, ela merece ficar no topo da árvore; se ela mistura metade de cada grupo em ambos os lados, é uma pergunta pouco informativa. O ${termHint("particionamento-recursivo")} formaliza essa intuição medindo quão misturado um conjunto está antes e depois de cada corte candidato.
              </p>

              <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
                <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                  Decodificação de Notação e Termos
                </div>
                <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">
                  <li><strong>$S$:</strong> Conjunto de amostras presentes no nó atual, com tamanho total $|S|$.</li>
                  <li><strong>$p_k = \\frac{|S_k|}{|S|}$:</strong> Proporção empírica de amostras da classe $k \\in \\{1, \\dots, K\\}$ dentro do nó $S$.</li>
                  <li><strong>$R_1(j, s), R_2(j, s)$:</strong> Regiões filhas obtidas ao dividir o atributo $x_j$ no limiar escalar $s$.</li>
                  <li><strong>$T$ e $|T|$:</strong> Árvore treinada e o número total de suas folhas terminais.</li>
                </ul>
              </blockquote>

              <p>
                Para escolher o melhor par $(j^*, s^*)$ em cada nó, algoritmos como ID3/C4.5 utilizam a ${termHint("entropia-shannon")} e maximizam o ${termHint("ganho-informacao")}:
              </p>

              <div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">
                $$H(S) = -\\sum_{k=1}^K p_k \\log_2 p_k \\qquad \\Delta H(S, j, s) = H(S) - \\left(\\frac{|R_1|}{|S|} H(R_1) + \\frac{|R_2|}{|S|} H(R_2)\\right)$$
              </div>

              <p>
                Já o algoritmo CART utiliza por padrão o ${termHint("indice-gini")}, que evita o cálculo de logaritmos e mede a probabilidade esperada de erro ao atribuir rótulos aleatoriamente segundo a distribuição do nó:
              </p>

              <div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">
                $$G(S) = 1 - \\sum_{k=1}^K p_k^2 = \\sum_{k=1}^K p_k (1 - p_k)$$
              </div>

              <p>
                Sem restrições, a árvore cresce até isolar cada ponto de treino em uma folha pura, memorizando ruído amostral. Para controlar o dilema viés-variância aplicamos ${termHint("poda-arvore")}: pré-poda (limitando <code>max_depth</code> ou <code>min_samples_split</code>) ou pós-poda por complexidade de custo, minimizando o objetivo regularizado:
              </p>

              <div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">
                $$R_{\\alpha}(T) = \\sum_{m=1}^{|T|} N_m \\, Q_m(T) + \\alpha |T|$$
              </div>
            </section>

            <section id="sec-dt-aplicacoes" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                3. Aplicações em Mineração de Dados e Limitações
              </h3>
              <p>
                Na prática da Mineração de Dados e do KDD, árvores de decisão se destacam em domínios auditáveis — como <strong>concessão de crédito</strong> (onde a regulamentação exige justificar recusas), <strong>triagem médica</strong> e <strong>segmentação de risco</strong> — pois permitem rastrear o caminho exato de regras até qualquer veredito.
              </p>
              <p>
                Suas duas limitações estruturais mais importantes são: (1) <strong>fronteiras estritamente ortogonais</strong> (cortes paralelos aos eixos exigem múltiplos degraus para aproximar fronteiras diagonais ou curvas) e (2) <strong>alta variância</strong> (pequenas perturbações na amostra inicial podem alterar o corte raiz e reconfigurar toda a árvore). É precisamente para superar essa instabilidade que surgem os métodos <em>Ensemble</em> como <strong>Random Forest</strong> e <strong>Gradient Boosting</strong>.
              </p>
            </section>

            <section id="sec-dt-referencias" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                4. Referências Bibliográficas Canônicas
              </h3>
              <ul class="space-y-3 text-sm list-disc pl-5">
                <li>
                  <strong>SHANNON, C. E.</strong> (1948). <em>A Mathematical Theory of Communication</em>. Bell System Technical Journal, v. 27, n. 3, p. 379–423.
                  <a href="https://archive.org/details/bstj27-3-379" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline ml-1">Internet Archive</a>
                </li>
                <li>
                  <strong>BREIMAN, L.; FRIEDMAN, J.; OLSHEN, R.; STONE, C.</strong> (1984). <em>Classification and Regression Trees</em>. Wadsworth.
                  <a href="https://openlibrary.org/works/OL18354262W/Classification_and_regression_trees" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline ml-1">Open Library</a>
                </li>
                <li>
                  <strong>QUINLAN, J. R.</strong> (1986). <em>Induction of Decision Trees</em>. Machine Learning, v. 1, p. 81–106.
                  <a href="https://link.springer.com/article/10.1007/BF00116251" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline ml-1">Springer Link</a>
                </li>
                <li>
                  <strong>HASTIE, T.; TIBSHIRANI, R.; FRIEDMAN, J.</strong> (2009). <em>The Elements of Statistical Learning</em>. 2ª ed. Springer.
                  <a href="https://hastie.su.domains/ElemStatLearn/" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline ml-1">PDF Oficial (Stanford)</a>
                </li>
              </ul>
            </section>
          </article>

          <!-- Paginação Anterior / Próximo -->
          <div class="dt-pagination">${renderPaginationBlock(chapter.id)}</div>
        </div>

        <!-- Coluna Direita: Sumário Automático Sticky -->
        <aside id="chapter-toc-slot" class="hidden xl:block w-56 shrink-0 sticky top-6 self-start"></aside>
      </div>
    </div>

    <dialog id="dt-expand-dialog" class="demo-fullscreen-dialog" aria-label="Estação interativa ampliada">
      <button type="button" class="demo-fullscreen-close" aria-label="Fechar">&times;</button>
      <div id="dt-expand-body" class="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[88vh] overflow-y-auto"></div>
    </dialog>
  `;

  // Referências principais
  const demosPanel = container.querySelector("#tab-panel-demos");
  const theoryPanel = container.querySelector("#tab-panel-theory");
  const tabDemosBtn = container.querySelector("#tab-btn-demos");
  const tabTheoryBtn = container.querySelector("#tab-btn-theory");
  const tocSlot = container.querySelector("#chapter-toc-slot");

  // TOC automático (lê os <h3> da aba ativa)
  const autoToc = renderAutoChapterToc(demosPanel);
  if (tocSlot && autoToc?.element) {
    tocSlot.appendChild(autoToc.element);
  }

  // A aba interativa em modo slides ocupa a janela inteira; a teoria mantém a página normal.
  function syncPresentation(showDemos) {
    const presenting = isSlides && showDemos;
    globalThis.document.documentElement.classList.toggle("is-presenting", presenting);
    if (tocSlot?.style) tocSlot.style.display = presenting ? "none" : "";
  }
  syncPresentation(true);

  // Alternador de abas (Opção B)
  function switchTab(mode) {
    const showDemos = mode === "demos";
    if (showDemos) {
      demosPanel.classList.remove("hidden");
      theoryPanel.classList.add("hidden");
      tabDemosBtn.setAttribute("aria-selected", "true");
      tabTheoryBtn.setAttribute("aria-selected", "false");
      tabDemosBtn.className = "px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm";
      tabTheoryBtn.className = "px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white";
      autoToc.refresh(demosPanel);
    } else {
      demosPanel.classList.add("hidden");
      theoryPanel.classList.remove("hidden");
      tabDemosBtn.setAttribute("aria-selected", "false");
      tabTheoryBtn.setAttribute("aria-selected", "true");
      tabTheoryBtn.className = "px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm";
      tabDemosBtn.className = "px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white";
      autoToc.refresh(theoryPanel);
    }

    syncPresentation(showDemos);

    const activeScope = showDemos ? demosPanel : theoryPanel;
    renderMath(activeScope);
    initGlossaryTooltips(activeScope);
  }

  tabDemosBtn.addEventListener("click", () => switchTab("demos"));
  tabTheoryBtn.addEventListener("click", () => switchTab("theory"));

  // Dialog de ampliação das estações (estilo lightbox.js)
  const expandDialog = container.querySelector("#dt-expand-dialog");
  const expandBody = container.querySelector("#dt-expand-body");
  let expandedOriginParent = null;
  let expandedNextSibling = null;
  let expandedEl = null;

  function closeExpanded() {
    if (expandedEl && expandedOriginParent) {
      if (expandedNextSibling) {
        expandedOriginParent.insertBefore(expandedEl, expandedNextSibling);
      } else {
        expandedOriginParent.appendChild(expandedEl);
      }
    }
    expandedEl = null;
    expandedOriginParent = null;
    expandedNextSibling = null;
    if (expandDialog && typeof expandDialog.close === "function" && expandDialog.open) {
      expandDialog.close();
    }
  }

  container.querySelectorAll("[data-expand-station]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!expandDialog || typeof expandDialog.showModal !== "function") return;
      const targetId = btn.getAttribute("data-expand-station");
      const targetEl = container.querySelector(`#${targetId}`);
      if (!targetEl) return;
      expandedOriginParent = targetEl.parentNode;
      expandedNextSibling = targetEl.nextSibling;
      expandedEl = targetEl;
      expandBody.appendChild(targetEl);
      expandDialog.showModal();
    });
  });

  if (expandDialog && typeof expandDialog.addEventListener === "function") {
    const closeBtn = expandDialog.querySelector(".demo-fullscreen-close");
    if (closeBtn) closeBtn.addEventListener("click", closeExpanded);
    expandDialog.addEventListener("click", (e) => {
      if (e.target === expandDialog) closeExpanded();
    });
    expandDialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeExpanded();
    });
  }

  // ============================================================================
  // ESTAÇÃO 1: Particionamento Recursivo 2D (Manual + Melhor Corte Automático)
  // ============================================================================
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

  // ============================================================================
  // ESTAÇÃO 2: Pureza dos Nós (Gini, Entropia e Ganho de Informação)
  // ============================================================================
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

  // ============================================================================
  // ESTAÇÃO 3: Profundidade, Poda e Overfitting (com Linked Brushing)
  // ============================================================================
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

  // ============================================================================
  // ESTAÇÃO 4: Rastreando uma Predição (Caixa-Branca)
  // ============================================================================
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

  function renderAllStations() {
    renderStation1();
    renderStation2();
    renderStation3();
    renderStation4();
  }

  // A renderização local aparece de imediato; D3 e Plot assumem depois do download.
  async function activateViz() {
    const status = container.querySelector("#dt-viz-status");
    const { hooks, failed } = await loadVizHooks();
    if (container.isConnected === false) return;
    try {
      Object.assign(viz, hooks);
      renderAllStations();
    } catch (err) {
      console.error("[Visualização] Falha ao desenhar; voltando à renderização local", err);
      Object.keys(viz).forEach(key => delete viz[key]);
      renderAllStations();
      failed.push("desenho");
    }
    if (status && failed.length) status.textContent = `Versão simplificada em uso (falha: ${failed.join(", ")}).`;
  }

  // Renderização inicial das 4 estações + KaTeX + Glossário
  renderAllStations();
  if (isSlides) {
    const stationRenderers = [renderStation1, renderStation2, renderStation3, renderStation4];
    const { next } = getAdjacentChapters(chapter.id);
    createSlideDeck(demosPanel, {
      navSlot: container.querySelector("#dt-slide-nav"),
      nextChapter: next && { href: `#chapter/${next.id}`, label: `Cap. ${next.number} — ${next.title}` },
      onShow: index => stationRenderers[index]?.()
    });
  }
  // Sem navegador real (testes em Node) não há CDN para carregar.
  if (typeof globalThis.window?.location?.origin === "string") activateViz();

  setTimeout(() => {
    renderMath(container);
    initGlossaryTooltips(container);
  }, 10);
}
