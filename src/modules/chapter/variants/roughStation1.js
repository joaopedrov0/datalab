// Variante Rough.js: plano 2D e árvore da Estação 1 em traço de quadro branco.

import { toKeyedHierarchy, isLeafNode, ruleLabel, countsLabel } from "./treeShared.js";

const ROUGH_URL = "https://esm.sh/roughjs@4.6.6";
const SVG_NS = "http://www.w3.org/2000/svg";

// Semente estável por elemento: sem ela o traço "treme" a cada redesenho.
function seedOf(text) {
  let hash = 7;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) % 2147483647;
  return hash || 1;
}

export async function createAdapter() {
  const rough = (await import(ROUGH_URL)).default;

  function drawPlane(canvas, { root, points, axis, threshold }) {
    const ctx = canvas.getContext("2d");
    const rc = rough.canvas(canvas);
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    function drawRegions({ node, children, key }) {
      if (children.length) {
        children.forEach(drawRegions);
        return;
      }
      const b = node.bounds;
      const alpha = 0.22 + Math.abs(node.prob1 - 0.5) * 0.5;
      rc.rectangle(b.xMin * w + 2, (1 - b.yMax) * h + 2, (b.xMax - b.xMin) * w - 4, (b.yMax - b.yMin) * h - 4, {
        seed: seedOf(key),
        roughness: 1.2,
        stroke: "#64748b",
        fill: node.prediction === 0 ? `rgba(79,70,229,${alpha})` : `rgba(217,119,6,${alpha})`,
        fillStyle: "hachure",
        hachureAngle: node.prediction === 0 ? -41 : 41,
        hachureGap: 9,
        fillWeight: 1.1
      });
    }
    drawRegions(toKeyedHierarchy(root));

    const cut = axis === "x"
      ? [threshold * w, 0, threshold * w, h]
      : [0, (1 - threshold) * h, w, (1 - threshold) * h];
    rc.line(...cut, { seed: 11, stroke: "#10b981", strokeWidth: 2.4, strokeLineDash: [9, 6], roughness: 1.4 });

    points.forEach((pt, i) => {
      const color = pt.label === 0 ? "#4f46e5" : "#d97706";
      rc.circle(pt.x * w, (1 - pt.y) * h, 10, { seed: i + 1, stroke: color, fill: color, fillStyle: "solid", roughness: 0.8 });
    });
  }

  function drawTree(el, { root, classNames }) {
    const width = 520;
    const height = 260;
    const keyed = toKeyedHierarchy(root);

    const leaves = [];
    let maxDepth = 0;
    (function measure(item, depth) {
      item.depth = depth;
      maxDepth = Math.max(maxDepth, depth);
      if (!item.children.length) leaves.push(item);
      else item.children.forEach(c => measure(c, depth + 1));
    })(keyed, 0);

    const yStep = maxDepth ? (height - 72) / maxDepth : 0;
    leaves.forEach((leaf, i) => {
      leaf.x = leaves.length === 1 ? width / 2 : 52 + (i / (leaves.length - 1)) * (width - 104);
    });
    (function place(item) {
      item.children.forEach(place);
      if (item.children.length) item.x = (item.children[0].x + item.children[1].x) / 2;
      item.y = 36 + item.depth * yStep;
    })(keyed);

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("class", "w-full h-auto block select-none");
    svg.setAttribute("data-viz", "rough");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Diagrama da Árvore de Decisão (traço à mão)");
    const rs = rough.svg(svg);
    const nodeLayer = [];

    function addText(x, y, text, attrs) {
      const t = document.createElementNS(SVG_NS, "text");
      t.setAttribute("x", x);
      t.setAttribute("y", y);
      t.setAttribute("text-anchor", "middle");
      t.setAttribute("font-family", "Comic Neue, Comic Sans MS, cursive");
      Object.entries(attrs).forEach(([k, v]) => t.setAttribute(k, v));
      t.textContent = text;
      return t;
    }

    (function draw(item) {
      item.children.forEach((child, i) => {
        svg.appendChild(rs.line(item.x, item.y + 19, child.x, child.y - 19, { seed: seedOf(child.key), stroke: "#94a3b8", strokeWidth: 1.4, roughness: 1.5 }));
        svg.appendChild(addText((item.x + child.x) / 2 + (i ? 12 : -12), (item.y + child.y) / 2, i ? "Não" : "Sim", { fill: "#64748b", "font-size": 11 }));
        draw(child);
      });

      const leaf = isLeafNode(item.node);
      const boxW = leaf ? 88 : 104;
      nodeLayer.push(
        rs.rectangle(item.x - boxW / 2, item.y - 19, boxW, 38, {
          seed: seedOf(`n-${item.key}`),
          stroke: leaf ? (item.node.prediction === 0 ? "#4f46e5" : "#d97706") : "#475569",
          fill: leaf ? (item.node.prediction === 0 ? "#e0e7ff" : "#fde68a") : "#ffffff",
          fillStyle: "solid",
          roughness: 1.3
        }),
        addText(item.x, item.y - 2, ruleLabel(item.node, ["X₁", "X₂"], classNames), { fill: "#0f172a", "font-size": 12, "font-weight": 700 }),
        addText(item.x, item.y + 12, countsLabel(item.node), { fill: "#475569", "font-size": 10 })
      );
    })(keyed);

    nodeLayer.forEach(n => svg.appendChild(n));
    el.replaceChildren(svg);
  }

  function station1({ canvas, treeBox, ...state }) {
    drawPlane(canvas, state);
    drawTree(treeBox, state);
  }

  return { station1 };
}
