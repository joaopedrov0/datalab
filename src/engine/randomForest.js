// Floresta Aleatória (bagging de árvores CART com sorteio de atributos em cada nó), sem DOM.
// Amostras de classificação: { v: [atributo0, atributo1, ...], label: 0..K-1 }.

import { createSeededRng } from "./decisionTree.js";
import { trainRegressionTree, predictRegression, mean } from "./regressionTree.js";
import { shuffle } from "./validation.js";

// Sementes vizinhas do gerador começam parecidas; por isso a semente é embaralhada antes.
export function makeRng(seed = 1, stream = 0) {
  let h = Math.imul((seed >>> 0) + 0x9e3779b9, 0x85ebca6b) ^ Math.imul((stream >>> 0) + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 13;
  const rng = createSeededRng(h >>> 0);
  for (let i = 0; i < 5; i++) rng();
  return rng;
}

export function gaussian(rng) {
  const u = Math.max(1e-7, rng());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

const average = values => values.reduce((sum, v) => sum + v, 0) / values.length;

// Em empate vence a classe de menor código, como o argmax do scikit-learn.
export function argmax(values) {
  let best = 0;
  for (let i = 1; i < values.length; i++) if (values[i] > values[best] + 1e-12) best = i;
  return best;
}

// ---------------------------------------------------------------- Sabedoria das multidões

// Cada palpite = verdade + viés comum + erro. "rho" é a fração da variância do erro que é
// compartilhada por todos (todos erram juntos); o restante é individual.
export function crowdGuesses({ n = 50, truth = 730, spread = 220, bias = 0, rho = 0, seed = 1 } = {}) {
  const rng = makeRng(seed, 11);
  const common = gaussian(makeRng(seed, 12));
  return Array.from({ length: n }, () =>
    truth + bias + spread * (Math.sqrt(rho) * common + Math.sqrt(1 - rho) * gaussian(rng)));
}

export function crowdSummary(guesses, truth = 730, band = 100) {
  const estimate = average(guesses);
  const error = Math.abs(estimate - truth);
  const errors = guesses.map(g => Math.abs(g - truth));
  return {
    mean: estimate,
    error,
    meanIndividualError: average(errors),
    meanSquaredIndividualError: average(errors.map(e => e * e)),
    outsideBand: errors.filter(e => e > band).length,
    closerThanMean: errors.filter(e => e < error).length,
    meanInsideBand: error <= band
  };
}

// Raiz do erro quadrático médio da média de n palpites no modelo acima (fórmula exata).
export function crowdRmse(n, { spread = 220, bias = 0, rho = 0 } = {}) {
  return Math.sqrt(bias ** 2 + spread ** 2 * (rho + (1 - rho) / n));
}

// Variância da média de M preditores com variância sigma² e correlação rho entre cada par.
export function averageVariance(m, rho, sigma2 = 1) {
  return sigma2 * (rho + (1 - rho) / m);
}

// ---------------------------------------------------------------- Bootstrap

export function bootstrapSample(n, rng) {
  const indices = Array.from({ length: n }, () => Math.floor(rng() * n));
  const counts = new Array(n).fill(0);
  indices.forEach(i => counts[i]++);
  return { indices, counts };
}

export const expectedUniqueFraction = n => 1 - (1 - 1 / n) ** n;

export function simulateUniqueFraction(n, draws = 500, seed = 1) {
  const rng = makeRng(seed, 21);
  let unique = 0;
  for (let d = 0; d < draws; d++) unique += bootstrapSample(n, rng).counts.filter(c => c > 0).length;
  return unique / (draws * n);
}

// ---------------------------------------------------------------- Árvore CART com sorteio por nó

export function classCounts(samples, indices, nClasses) {
  const counts = new Array(nClasses).fill(0);
  for (const i of indices) counts[samples[i].label]++;
  return counts;
}

export function impurityOfCounts(counts, criterion = "gini") {
  const total = counts.reduce((a, b) => a + b, 0);
  if (!total) return 0;
  let value = criterion === "entropy" ? 0 : 1;
  for (const c of counts) {
    if (!c) continue;
    const p = c / total;
    value -= criterion === "entropy" ? p * Math.log2(p) : p * p;
  }
  return value;
}

// Número de atributos sorteados por nó. "sqrt" arredonda para baixo, como no scikit-learn.
export function resolveMaxFeatures(maxFeatures, nFeatures) {
  if (maxFeatures === "sqrt") return Math.max(1, Math.floor(Math.sqrt(nFeatures)));
  if (maxFeatures === "log2") return Math.max(1, Math.floor(Math.log2(nFeatures)));
  if (maxFeatures === "all" || maxFeatures == null) return nFeatures;
  return Math.min(nFeatures, Math.max(1, Math.floor(maxFeatures)));
}

// Melhor corte de UM atributo, varrendo os valores em ordem.
export function bestSplitForFeature(samples, indices, feature, { nClasses = 2, criterion = "gini", minSamplesLeaf = 1 } = {}) {
  const order = [...indices].sort((a, b) => samples[a].v[feature] - samples[b].v[feature]);
  const n = order.length;
  const right = classCounts(samples, order, nClasses);
  const parent = impurityOfCounts(right, criterion);
  const left = new Array(nClasses).fill(0);
  let best = null;
  for (let cut = 1; cut < n; cut++) {
    const label = samples[order[cut - 1]].label;
    left[label]++;
    right[label]--;
    if (cut < minSamplesLeaf || n - cut < minSamplesLeaf) continue;
    const low = samples[order[cut - 1]].v[feature];
    const high = samples[order[cut]].v[feature];
    if (low === high) continue;
    const weighted = (cut * impurityOfCounts(left, criterion) + (n - cut) * impurityOfCounts(right, criterion)) / n;
    const gain = Math.max(0, parent - weighted);
    if (!best || gain > best.gain + 1e-12) best = { feature, threshold: (low + high) / 2, gain };
  }
  return best;
}

export function trainTree(samples, options = {}) {
  const {
    indices = samples.map((_, i) => i),
    nClasses = 2,
    criterion = "gini",
    maxDepth = Infinity,
    minSamplesSplit = 2,
    minSamplesLeaf = 1,
    maxFeatures = "all",
    rng = makeRng(1, 31)
  } = options;
  const nFeatures = samples[0].v.length;
  const m = resolveMaxFeatures(maxFeatures, nFeatures);
  let nextId = 0;

  function randomOrder() {
    const order = Array.from({ length: nFeatures }, (_, i) => i);
    for (let i = nFeatures - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  function build(nodeIndices, depth) {
    const counts = classCounts(samples, nodeIndices, nClasses);
    const total = nodeIndices.length;
    const node = {
      id: nextId++,
      depth,
      counts,
      n: total,
      impurity: impurityOfCounts(counts, criterion),
      prediction: argmax(counts),
      proba: counts.map(c => c / total),
      isLeaf: true
    };
    if (depth >= maxDepth || total < minSamplesSplit || total < 2 * minSamplesLeaf || counts.some(c => c === total)) return node;

    // Examina os m atributos sorteados; se nenhum permite um corte, continua nos demais.
    const order = randomOrder();
    const tried = [];
    let best = null;
    for (let k = 0; k < order.length && (k < m || !best); k++) {
      tried.push(order[k]);
      const split = bestSplitForFeature(samples, nodeIndices, order[k], { nClasses, criterion, minSamplesLeaf });
      if (split && (!best || split.gain > best.gain + 1e-12)) best = split;
    }
    if (!best) return node;

    const goesLeft = i => samples[i].v[best.feature] <= best.threshold;
    return {
      ...node,
      isLeaf: false,
      tried,
      feature: best.feature,
      threshold: best.threshold,
      gain: best.gain,
      left: build(nodeIndices.filter(goesLeft), depth + 1),
      right: build(nodeIndices.filter(i => !goesLeft(i)), depth + 1)
    };
  }

  return build(indices, 0);
}

export function leafOf(tree, v) {
  let node = tree;
  while (!node.isLeaf) node = v[node.feature] <= node.threshold ? node.left : node.right;
  return node;
}

export function treeStats(tree) {
  if (tree.isLeaf) return { depth: tree.depth, leaves: 1 };
  const a = treeStats(tree.left);
  const b = treeStats(tree.right);
  return { depth: Math.max(a.depth, b.depth), leaves: a.leaves + b.leaves };
}

// ---------------------------------------------------------------- Floresta

// A árvore t depende só de (seed, t): uma floresta menor é o começo de uma maior.
export function trainForest(samples, options = {}) {
  const { nTrees = 100, maxFeatures = "sqrt", bootstrap = true, seed = 1, nClasses = 2, ...treeOptions } = options;
  const trees = [];
  const inBag = [];
  for (let t = 0; t < nTrees; t++) {
    const rng = makeRng(seed, 100 + t);
    const draw = bootstrap
      ? bootstrapSample(samples.length, rng)
      : { indices: samples.map((_, i) => i), counts: new Array(samples.length).fill(1) };
    trees.push(trainTree(samples, { ...treeOptions, indices: draw.indices, nClasses, maxFeatures, rng }));
    inBag.push(draw.counts);
  }
  return { trees, inBag, nClasses };
}

// Votos "duros": cada árvore escolhe uma classe.
export function forestVotes(forest, v, k = forest.trees.length) {
  const votes = new Array(forest.nClasses).fill(0);
  for (let t = 0; t < k; t++) votes[leafOf(forest.trees[t], v).prediction]++;
  return votes;
}

// Média das proporções das folhas: é a regra do RandomForestClassifier do scikit-learn.
export function forestProba(forest, v, k = forest.trees.length) {
  const sum = new Array(forest.nClasses).fill(0);
  for (let t = 0; t < k; t++) leafOf(forest.trees[t], v).proba.forEach((p, c) => { sum[c] += p; });
  return sum.map(s => s / k);
}

export function predictForest(forest, v, { voting = "soft", k = forest.trees.length } = {}) {
  return argmax(voting === "hard" ? forestVotes(forest, v, k) : forestProba(forest, v, k));
}

// Fração de acertos, o mesmo que sklearn.metrics.accuracy_score em rótulos 1-D.
export function accuracyScore(actual, predicted) {
  if (!actual.length) return 0;
  return actual.filter((y, i) => y === predicted[i]).length / actual.length;
}

export function treeAccuracy(tree, samples) {
  return accuracyScore(samples.map(s => s.label), samples.map(s => leafOf(tree, s.v).prediction));
}

export function forestAccuracy(forest, samples, options) {
  return accuracyScore(samples.map(s => s.label), samples.map(s => predictForest(forest, s.v, options)));
}

// Acurácia com as 1, 2, ..., K primeiras árvores, acumulando as proporções uma árvore por vez.
export function accuracyCurve(forest, samples) {
  const sums = samples.map(() => new Array(forest.nClasses).fill(0));
  return forest.trees.map(tree => {
    let correct = 0;
    samples.forEach((s, i) => {
      leafOf(tree, s.v).proba.forEach((p, c) => { sums[i][c] += p; });
      if (argmax(sums[i]) === s.label) correct++;
    });
    return correct / samples.length;
  });
}

// ---------------------------------------------------------------- Out-of-bag

// Para a linha i, votam apenas as árvores que não a sortearam.
export function oobForRow(forest, samples, i, k = forest.trees.length) {
  const trees = [];
  const sum = new Array(forest.nClasses).fill(0);
  for (let t = 0; t < k; t++) {
    if (forest.inBag[t][i] > 0) continue;
    const leaf = leafOf(forest.trees[t], samples[i].v);
    trees.push({ tree: t, prediction: leaf.prediction });
    leaf.proba.forEach((p, c) => { sum[c] += p; });
  }
  return {
    trees,
    proba: trees.length ? sum.map(s => s / trees.length) : null,
    prediction: trees.length ? argmax(sum) : null
  };
}

// Linhas que todas as árvores sortearam ficam fora da conta (o scikit-learn apenas avisa nesse caso).
export function oobScore(forest, samples, k = forest.trees.length) {
  let covered = 0;
  let correct = 0;
  samples.forEach((s, i) => {
    const row = oobForRow(forest, samples, i, k);
    if (row.prediction === null) return;
    covered++;
    if (row.prediction === s.label) correct++;
  });
  return { accuracy: covered ? correct / covered : null, covered, total: samples.length };
}

// O mesmo que oobScore para k = 1, 2, ..., K, acumulando uma árvore por vez.
export function oobCurve(forest, samples) {
  const sums = samples.map(() => new Array(forest.nClasses).fill(0));
  const seen = samples.map(() => false);
  return forest.trees.map((tree, t) => {
    let covered = 0;
    let correct = 0;
    samples.forEach((s, i) => {
      if (forest.inBag[t][i] === 0) {
        seen[i] = true;
        leafOf(tree, s.v).proba.forEach((p, c) => { sums[i][c] += p; });
      }
      if (!seen[i]) return;
      covered++;
      if (argmax(sums[i]) === s.label) correct++;
    });
    return covered ? correct / covered : null;
  });
}

// Linhas = classe real, colunas = classe prevista.
export function confusionMatrix(actual, predicted, nClasses) {
  const matrix = Array.from({ length: nClasses }, () => new Array(nClasses).fill(0));
  actual.forEach((y, i) => { matrix[y][predicted[i]]++; });
  return matrix;
}

// ---------------------------------------------------------------- Importância dos atributos

// Redução média de impureza (o feature_importances_ do scikit-learn): normalizada em cada árvore.
export function impurityImportance(forest, nFeatures) {
  const total = new Array(nFeatures).fill(0);
  for (const tree of forest.trees) {
    const own = new Array(nFeatures).fill(0);
    (function visit(node) {
      if (node.isLeaf) return;
      own[node.feature] += node.n * node.gain;
      visit(node.left);
      visit(node.right);
    })(tree);
    const sum = own.reduce((a, b) => a + b, 0);
    if (sum > 0) own.forEach((value, f) => { total[f] += value / sum; });
  }
  const sum = total.reduce((a, b) => a + b, 0) || 1;
  return total.map(v => v / sum);
}

// Queda de acurácia ao embaralhar uma coluna de um conjunto que o modelo não viu.
export function permutationImportance(forest, samples, { repeats = 5, seed = 1 } = {}) {
  const base = forestAccuracy(forest, samples);
  return samples[0].v.map((_, f) => {
    let drop = 0;
    for (let r = 0; r < repeats; r++) {
      const column = shuffle(samples.map(s => s.v[f]), seed * 1000 + f * 50 + r);
      const permuted = samples.map((s, i) => ({ label: s.label, v: s.v.map((value, j) => (j === f ? column[i] : value)) }));
      drop += base - forestAccuracy(forest, permuted);
    }
    return drop / repeats;
  });
}

// Fração das árvores que usa cada atributo no primeiro corte.
export function rootFeatureShare(forest, nFeatures) {
  const share = new Array(nFeatures).fill(0);
  forest.trees.forEach(tree => { if (!tree.isLeaf) share[tree.feature] += 1 / forest.trees.length; });
  return share;
}

// Fração média de pontos em que duas árvores discordam: mede quão diferentes elas são.
export function treeDisagreement(forest, samples) {
  const predictions = forest.trees.map(tree => samples.map(s => leafOf(tree, s.v).prediction));
  let sum = 0;
  let pairs = 0;
  for (let a = 0; a < predictions.length; a++) {
    for (let b = a + 1; b < predictions.length; b++) {
      sum += predictions[a].filter((p, i) => p !== predictions[b][i]).length / samples.length;
      pairs++;
    }
  }
  return pairs ? sum / pairs : 0;
}

// ---------------------------------------------------------------- Dados sintéticos: bombas d'água

export const PUMP_FEATURES = [
  { name: "vibração", unit: "mm/s", digits: 1 },
  { name: "temperatura", unit: "°C", digits: 1 },
  { name: "pressão", unit: "bar", digits: 2 },
  { name: "horas sem revisão", unit: "h", digits: 0 },
  { name: "nº de série", unit: "", digits: 0 },
  { name: "turno", unit: "", digits: 0 }
];
export const PUMP_CLASSES = ["segue operando", "falha em 30 dias"];

// Vibração e temperatura refletem o mesmo desgaste oculto (informação redundante).
// Número de série e turno não participam da regra: são ruído.
export function generatePumps({ trainSize = 150, testSize = 400, seed = 1, noise = 0.08 } = {}) {
  const rng = makeRng(seed, 41);
  const sample = () => {
    const wear = rng();
    const hours = Math.round(100 + 1900 * rng());
    const pressure = Number((6 + 0.8 * gaussian(rng)).toFixed(2));
    const vibration = Number((2 + 5 * wear + 0.7 * gaussian(rng)).toFixed(1));
    const temperature = Number((55 + 25 * wear + 4 * gaussian(rng)).toFixed(1));
    const serial = 1000 + Math.floor(rng() * 9000);
    const shift = 1 + Math.floor(rng() * 3);
    const risk = 2.2 * wear + (hours / 2000) * 1.1 + 0.45 * Math.abs(pressure - 6);
    let label = risk > 2.05 ? 1 : 0;
    if (rng() < noise) label = 1 - label;
    return { v: [vibration, temperature, pressure, hours, serial, shift], label };
  };
  return {
    train: Array.from({ length: trainSize }, sample),
    test: Array.from({ length: testSize }, sample)
  };
}

// Compara uma árvore sem limites (todos os atributos, todas as linhas) com a floresta, semente a semente.
export function compareAcrossSeeds({ seeds, nTrees = 50, data = seed => generatePumps({ seed }), forestOptions = {} }) {
  const rows = seeds.map(seed => {
    const { train, test } = data(seed);
    const tree = trainTree(train, { rng: makeRng(seed, 51) });
    const forest = trainForest(train, { nTrees, seed, ...forestOptions });
    return {
      seed,
      treeTrain: treeAccuracy(tree, train),
      tree: treeAccuracy(tree, test),
      forestTrain: forestAccuracy(forest, train),
      forest: forestAccuracy(forest, test)
    };
  });
  const epsilon = 1e-9;
  return {
    rows,
    wins: rows.filter(r => r.forest > r.tree + epsilon).length,
    ties: rows.filter(r => Math.abs(r.forest - r.tree) <= epsilon).length,
    losses: rows.filter(r => r.forest < r.tree - epsilon).length,
    meanTree: average(rows.map(r => r.tree)),
    meanForest: average(rows.map(r => r.forest))
  };
}

// ---------------------------------------------------------------- Regressão

// Com um único atributo não há o que sortear: esta floresta é bagging de árvores de regressão.
export function trainRegressionForest(points, options = {}) {
  const { nTrees = 50, maxDepth = Infinity, minSamplesLeaf = 1, criterion = "squared_error", seed = 1 } = options;
  const trees = [];
  for (let t = 0; t < nTrees; t++) {
    const { indices } = bootstrapSample(points.length, makeRng(seed, 600 + t));
    trees.push(trainRegressionTree(indices.map(i => points[i]), { maxDepth, minSamplesLeaf, criterion }));
  }
  return { trees };
}

export function predictRegressionForest(forest, x, k = forest.trees.length) {
  return mean(forest.trees.slice(0, k).map(tree => predictRegression(tree, x)));
}

export function regressionScores(points, predict) {
  const residuals = points.map(p => p.y - predict(p.x));
  return { mse: mean(residuals.map(r => r * r)), mae: mean(residuals.map(r => Math.abs(r))) };
}

// ---------------------------------------------------------------- n_jobs

// Modelo ideal, sem custo de coordenação: número de rodadas para treinar M árvores com j trabalhadores.
export const parallelRounds = (nTrees, jobs) => Math.ceil(nTrees / Math.max(1, jobs));
