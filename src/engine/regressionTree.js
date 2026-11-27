// Árvore de regressão CART com um atributo contínuo (sem DOM).
// "squared_error": a folha prevê a média; "absolute_error": a folha prevê a mediana.

import { createSeededRng } from "./decisionTree.js";

export function mean(values) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const CRITERIA = {
  squared_error: { leaf: mean, error: (values, center) => mean(values.map(v => (v - center) ** 2)) },
  absolute_error: { leaf: median, error: (values, center) => mean(values.map(v => Math.abs(v - center))) }
};

export function trainRegressionTree(points, options = {}) {
  const { maxDepth = 3, minSamplesLeaf = 1, criterion = "squared_error" } = options;
  const rule = CRITERIA[criterion] || CRITERIA.squared_error;
  const impurityOf = values => rule.error(values, rule.leaf(values));

  function build(sorted, depth) {
    const targets = sorted.map(p => p.y);
    const node = { depth, count: sorted.length, value: rule.leaf(targets), impurity: impurityOf(targets), isLeaf: true };
    if (depth >= maxDepth || node.impurity === 0) return node;

    let best = null;
    for (let cut = minSamplesLeaf; cut <= sorted.length - minSamplesLeaf; cut++) {
      if (cut === 0 || cut === sorted.length || sorted[cut - 1].x === sorted[cut].x) continue;
      const weighted =
        (cut * impurityOf(targets.slice(0, cut)) + (sorted.length - cut) * impurityOf(targets.slice(cut))) / sorted.length;
      if (!best || weighted < best.weighted) best = { cut, weighted };
    }
    if (!best || node.impurity - best.weighted <= 1e-12) return node;

    return {
      ...node,
      isLeaf: false,
      threshold: (sorted[best.cut - 1].x + sorted[best.cut].x) / 2,
      left: build(sorted.slice(0, best.cut), depth + 1),
      right: build(sorted.slice(best.cut), depth + 1)
    };
  }

  return build([...points].sort((a, b) => a.x - b.x), 0);
}

export function predictRegression(tree, x) {
  let node = tree;
  while (!node.isLeaf) node = x <= node.threshold ? node.left : node.right;
  return node.value;
}

export function regressionErrors(tree, points) {
  const residuals = points.map(p => p.y - predictRegression(tree, p.x));
  return {
    mse: mean(residuals.map(r => r * r)),
    mae: mean(residuals.map(r => Math.abs(r)))
  };
}

export const SINE_DOMAIN = [0, 4 * Math.PI];

// Seno com ruído gaussiano. Os outliers entram somente no treino, para o teste medir
// o quanto cada critério se deixou arrastar por eles.
export function generateSineDataset({ noise = 0.2, outliers = 0, seed = 7 } = {}) {
  const rng = createSeededRng(seed);
  const gaussian = () => Math.sqrt(-2 * Math.log(Math.max(1e-7, rng()))) * Math.cos(2 * Math.PI * rng());
  const sample = () => {
    const x = SINE_DOMAIN[1] * rng();
    return { x, y: Math.sin(x) + noise * gaussian() };
  };

  const train = Array.from({ length: 80 }, sample);
  const test = Array.from({ length: 40 }, sample);

  // Posições fixas pela semente: aumentar a contagem preserva os outliers anteriores.
  const pick = createSeededRng(seed + 1);
  const free = train.map((_, i) => i);
  for (let k = 0; k < outliers && free.length; k++) {
    const index = free.splice(Math.floor(pick() * free.length), 1)[0];
    train[index] = { ...train[index], y: train[index].y + 3, isOutlier: true };
  }

  return { train, test };
}
