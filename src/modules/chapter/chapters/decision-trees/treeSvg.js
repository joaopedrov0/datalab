export function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Renderizador SVG reutilizável para Árvores Binárias (Estações 1, 3 e 4)
export function buildSvgTreeMarkup(root, options = {}) {
  if (!root) return "";
  const {
    featureNames = ["X₁", "X₂"],
    classNames = ["Classe 0", "Classe 1"],
    highlightPath = null,
    selectedNodeId = null,
    interactiveNodes = false,
    formatRule = null,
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
      : escapeHtml(formatRule ? formatRule(node) : `${featureNames[featIdx]} ≤ ${node.threshold.toFixed(2)}`);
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
