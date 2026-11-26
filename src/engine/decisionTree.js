// Motor Puro e Determinístico de Árvores de Decisão (CART: Gini, Entropia, Poda e Caminho de Predição)
// Sem dependências externas ou acesso ao DOM — executa 100% em JavaScript puro.

export function createSeededRng(seed = 42) {
  let state = (Math.floor(seed) >>> 0) || 1;
  return function nextRandom() {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function clamp01(val) {
  if (val < 0.02) return 0.02;
  if (val > 0.98) return 0.98;
  return val;
}

export function generatePresetDataset(presetId = "credit", noise = 0.08, seed = 42) {
  const rng = createSeededRng(seed);
  const randNormal = () => {
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  const presets = {
    credit: {
      id: "credit",
      name: "Risco de Crédito",
      featureNames: ["Renda (k)", "Histórico"],
      classNames: ["Aprovado", "Risco"]
    },
    xor: {
      id: "xor",
      name: "Quadrantes XOR",
      featureNames: ["X₁", "X₂"],
      classNames: ["Grupo A", "Grupo B"]
    },
    moons: {
      id: "moons",
      name: "Fronteira Curva",
      featureNames: ["X₁", "X₂"],
      classNames: ["Classe 0", "Classe 1"]
    },
    concentric: {
      id: "concentric",
      name: "Anel Central",
      featureNames: ["X₁", "X₂"],
      classNames: ["Interno", "Externo"]
    }
  };

  const meta = presets[presetId] || presets.credit;

  function samplePoint() {
    let x = rng();
    let y = rng();
    let label = 0;

    if (meta.id === "credit") {
      x = 0.08 + rng() * 0.84;
      y = 0.08 + rng() * 0.84;
      // Regra em L com pequena área de exceção
      const isApproved = (x > 0.48 && y > 0.38) || (x > 0.72 && y > 0.2);
      label = isApproved ? 0 : 1;
    } else if (meta.id === "xor") {
      const q = Math.floor(rng() * 4);
      const cx = q === 0 || q === 2 ? 0.27 : 0.73;
      const cy = q === 0 || q === 1 ? 0.27 : 0.73;
      x = clamp01(cx + randNormal() * 0.11);
      y = clamp01(cy + randNormal() * 0.11);
      label = (x >= 0.5) === (y >= 0.5) ? 0 : 1;
    } else if (meta.id === "moons") {
      const upper = rng() < 0.5;
      const angle = rng() * Math.PI;
      if (upper) {
        x = clamp01(0.36 + Math.cos(angle) * 0.26 + randNormal() * 0.055);
        y = clamp01(0.46 + Math.sin(angle) * 0.26 + randNormal() * 0.055);
        label = 0;
      } else {
        x = clamp01(0.62 - Math.cos(angle) * 0.26 + randNormal() * 0.055);
        y = clamp01(0.54 - Math.sin(angle) * 0.26 + randNormal() * 0.055);
        label = 1;
      }
    } else if (meta.id === "concentric") {
      const inner = rng() < 0.45;
      const angle = rng() * Math.PI * 2;
      const radius = inner ? 0.06 + rng() * 0.15 : 0.30 + rng() * 0.14;
      x = clamp01(0.5 + Math.cos(angle) * radius + randNormal() * 0.025);
      y = clamp01(0.5 + Math.sin(angle) * radius + randNormal() * 0.025);
      label = inner ? 0 : 1;
    }

    // Aplicar ruído controlado nos rótulos
    if (rng() < noise) {
      label = label === 0 ? 1 : 0;
    }

    return { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)), label };
  }

  const train = [];
  const test = [];
  for (let i = 0; i < 84; i++) train.push(samplePoint());
  for (let i = 0; i < 42; i++) test.push(samplePoint());

  return {
    ...meta,
    train,
    test
  };
}

export function computeClassCounts(points = []) {
  let c0 = 0;
  let c1 = 0;
  for (let i = 0; i < points.length; i++) {
    if (points[i].label === 1) c1++;
    else c0++;
  }
  return { c0, c1, total: c0 + c1 };
}

export function giniImpurity(points = []) {
  const { c0, c1, total } = computeClassCounts(points);
  if (total === 0) return 0;
  const p0 = c0 / total;
  const p1 = c1 / total;
  return 1 - (p0 * p0 + p1 * p1);
}

export function shannonEntropy(points = []) {
  const { c0, c1, total } = computeClassCounts(points);
  if (total === 0) return 0;
  let h = 0;
  if (c0 > 0) {
    const p0 = c0 / total;
    h -= p0 * Math.log2(p0);
  }
  if (c1 > 0) {
    const p1 = c1 / total;
    h -= p1 * Math.log2(p1);
  }
  return h;
}

export function impurity(points = [], criterion = "gini") {
  return criterion === "entropy" ? shannonEntropy(points) : giniImpurity(points);
}

// Impureza de um nó binário em função da proporção p de uma das classes (para plotar curvas).
export function binaryImpurity(p, criterion = "gini") {
  if (criterion !== "entropy") return 2 * p * (1 - p);
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

export function evaluateSplit(points, feature, threshold, criterion = "gini") {
  const left = [];
  const right = [];
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (pt[feature] <= threshold) left.push(pt);
    else right.push(pt);
  }

  const total = points.length;
  const parentImpurity = impurity(points, criterion);
  const leftImpurity = impurity(left, criterion);
  const rightImpurity = impurity(right, criterion);
  const weightedImpurity =
    total === 0
      ? 0
      : (left.length / total) * leftImpurity + (right.length / total) * rightImpurity;
  const gain = Math.max(0, parentImpurity - weightedImpurity);

  return {
    feature,
    threshold,
    left,
    right,
    parentImpurity,
    leftImpurity,
    rightImpurity,
    weightedImpurity,
    gain
  };
}

export function findBestSplit(points, criterion = "gini", minSamplesLeaf = 1) {
  if (!points || points.length < Math.max(2, minSamplesLeaf * 2)) return null;

  let best = null;
  const features = ["x", "y"];

  for (const feature of features) {
    const vals = Array.from(new Set(points.map(p => p[feature]))).sort((a, b) => a - b);
    if (vals.length < 2) continue;

    for (let i = 0; i < vals.length - 1; i++) {
      const threshold = (vals[i] + vals[i + 1]) / 2;
      const evaluated = evaluateSplit(points, feature, threshold, criterion);
      if (evaluated.left.length < minSamplesLeaf || evaluated.right.length < minSamplesLeaf) {
        continue;
      }
      if (evaluated.gain > 1e-9 && (!best || evaluated.gain > best.gain)) {
        best = evaluated;
      }
    }
  }

  return best;
}

export function trainDecisionTree(points, options = {}) {
  const {
    maxDepth = 3,
    minSamplesSplit = 2,
    minSamplesLeaf = 1,
    criterion = "gini",
    bounds = { xMin: 0, xMax: 1, yMin: 0, yMax: 1 }
  } = options;

  let nextId = 0;

  function buildNode(nodePoints, depth, nodeBounds) {
    const id = `n${nextId++}`;
    const counts = computeClassCounts(nodePoints);
    const nodeImpurity = impurity(nodePoints, criterion);
    const prediction = counts.c1 > counts.c0 ? 1 : 0;
    const prob1 = counts.total > 0 ? counts.c1 / counts.total : 0.5;

    const shouldStop =
      depth >= maxDepth ||
      counts.total < minSamplesSplit ||
      counts.c0 === 0 ||
      counts.c1 === 0;

    if (shouldStop) {
      return {
        id,
        depth,
        bounds: nodeBounds,
        counts,
        impurity: nodeImpurity,
        prediction,
        prob1,
        isLeaf: true
      };
    }

    const bestSplit = findBestSplit(nodePoints, criterion, minSamplesLeaf);
    if (!bestSplit || bestSplit.left.length === 0 || bestSplit.right.length === 0) {
      return {
        id,
        depth,
        bounds: nodeBounds,
        counts,
        impurity: nodeImpurity,
        prediction,
        prob1,
        isLeaf: true
      };
    }

    const leftBounds =
      bestSplit.feature === "x"
        ? { ...nodeBounds, xMax: bestSplit.threshold }
        : { ...nodeBounds, yMax: bestSplit.threshold };
    const rightBounds =
      bestSplit.feature === "x"
        ? { ...nodeBounds, xMin: bestSplit.threshold }
        : { ...nodeBounds, yMin: bestSplit.threshold };

    return {
      id,
      depth,
      bounds: nodeBounds,
      counts,
      impurity: nodeImpurity,
      prediction,
      prob1,
      isLeaf: false,
      feature: bestSplit.feature,
      threshold: bestSplit.threshold,
      gain: bestSplit.gain,
      left: buildNode(bestSplit.left, depth + 1, leftBounds),
      right: buildNode(bestSplit.right, depth + 1, rightBounds)
    };
  }

  return buildNode(points || [], 0, bounds);
}

export function predictWithPath(tree, point) {
  const path = [];
  const steps = [];
  let current = tree;

  while (current) {
    path.push(current.id);
    if (current.isLeaf) {
      return {
        prediction: current.prediction,
        prob1: current.prob1,
        leaf: current,
        path,
        steps
      };
    }

    const value = point[current.feature];
    const passedLeft = value <= current.threshold;
    steps.push({
      nodeId: current.id,
      feature: current.feature,
      threshold: current.threshold,
      value,
      direction: passedLeft ? "left" : "right",
      passedLeft
    });
    current = passedLeft ? current.left : current.right;
  }

  return { prediction: 0, prob1: 0.5, leaf: null, path, steps };
}

export function evaluateAccuracy(tree, points = []) {
  if (!points || points.length === 0) return 0;
  let correct = 0;
  for (let i = 0; i < points.length; i++) {
    const res = predictWithPath(tree, points[i]);
    if (res.prediction === points[i].label) correct++;
  }
  return correct / points.length;
}

export function getTreeMetrics(tree) {
  let nodeCount = 0;
  let leafCount = 0;
  let actualDepth = 0;

  function visit(node) {
    if (!node) return;
    nodeCount++;
    if (node.depth > actualDepth) actualDepth = node.depth;
    if (node.isLeaf) {
      leafCount++;
      return;
    }
    visit(node.left);
    visit(node.right);
  }

  visit(tree);
  return { nodeCount, leafCount, actualDepth };
}

export function collectTreeNodes(tree) {
  const nodes = [];
  function visit(node) {
    if (!node) return;
    nodes.push(node);
    if (!node.isLeaf) {
      visit(node.left);
      visit(node.right);
    }
  }
  visit(tree);
  return nodes;
}

export function computeDepthCurve(trainPoints, testPoints, options = {}) {
  const { maxDepthLimit = 7, minSamplesSplit = 2, minSamplesLeaf = 1, criterion = "gini" } = options;
  const curve = [];

  for (let depth = 1; depth <= maxDepthLimit; depth++) {
    const tree = trainDecisionTree(trainPoints, {
      maxDepth: depth,
      minSamplesSplit,
      minSamplesLeaf,
      criterion
    });
    const metrics = getTreeMetrics(tree);
    curve.push({
      depth,
      trainAcc: evaluateAccuracy(tree, trainPoints),
      testAcc: evaluateAccuracy(tree, testPoints),
      leafCount: metrics.leafCount
    });
  }

  return curve;
}
