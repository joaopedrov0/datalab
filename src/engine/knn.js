// K vizinhos mais próximos: distâncias, vizinhança, voto, média, escalas e validação (sem DOM).

import { createSeededRng } from "./decisionTree.js";
import { kFold, fitStandardizer } from "./validation.js";
import { confusionCounts, classificationMetrics } from "./metrics.js";

const EPS = 1e-9;

// Distância de Minkowski: p = 1 é a Manhattan, p = 2 a euclidiana e p = Infinity o maior desvio.
export function minkowski(a, b, keys, p = 2) {
  const diffs = keys.map(key => Math.abs(a[key] - b[key]));
  if (p === Infinity) return Math.max(...diffs);
  return diffs.reduce((sum, d) => sum + d ** p, 0) ** (1 / p);
}

// Todos os exemplos, do mais próximo ao mais distante. Em empate, vale a ordem da base.
export function rankNeighbors(train, query, keys, p = 2) {
  return train
    .map((row, index) => ({ row, index, distance: minkowski(row, query, keys, p) }))
    .sort((a, b) => (Math.abs(a.distance - b.distance) < EPS ? a.index - b.index : a.distance - b.distance));
}

// "distance" usa 1/d. Com distância zero, só os vizinhos coincidentes contam (como no scikit-learn).
export function neighborWeights(neighbors, weights = "uniform") {
  if (weights !== "distance") return neighbors.map(() => 1);
  if (neighbors.some(n => n.distance < EPS)) return neighbors.map(n => (n.distance < EPS ? 1 : 0));
  return neighbors.map(n => 1 / n.distance);
}

function neighborhood(train, query, { keys, k = 3, p = 2, weights = "uniform" }) {
  const ranked = rankNeighbors(train, query, keys, p);
  const size = Math.max(1, Math.min(k, ranked.length));
  const neighbors = ranked.slice(0, size);
  const w = neighborWeights(neighbors, weights);
  // Empate na borda: o (k+1)-ésimo está tão perto quanto o k-ésimo.
  const boundaryTie = size < ranked.length && Math.abs(ranked[size].distance - ranked[size - 1].distance) < EPS;
  return { ranked, neighbors: neighbors.map((n, i) => ({ ...n, weight: w[i] })), boundaryTie };
}

// Voto (ponderado ou não). Em empate de votos, vence a primeira classe em ordem alfabética.
export function classify(train, query, options) {
  const { labelKey = "label" } = options;
  const found = neighborhood(train, query, options);
  const votes = {};
  found.neighbors.forEach(n => {
    votes[n.row[labelKey]] = (votes[n.row[labelKey]] || 0) + n.weight;
  });
  const labels = Object.keys(votes).sort();
  const top = Math.max(...labels.map(l => votes[l]));
  const winners = labels.filter(l => Math.abs(votes[l] - top) < EPS);
  const first = found.neighbors.find(n => String(n.row[labelKey]) === winners[0]);
  return { ...found, votes, label: first.row[labelKey], voteTie: winners.length > 1 };
}

export function regress(train, query, options) {
  const { targetKey = "y" } = options;
  const found = neighborhood(train, query, options);
  const total = found.neighbors.reduce((s, n) => s + n.weight, 0);
  const value = found.neighbors.reduce((s, n) => s + n.weight * n.row[targetKey], 0) / total;
  return { ...found, value };
}

// ---------- Escalas ----------

export function fitMinMax(rows, keys) {
  const stats = Object.fromEntries(keys.map(key => {
    const values = rows.map(row => row[key]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    return [key, { min, range: max - min || 1 }];
  }));
  const transform = row => ({
    ...row,
    ...Object.fromEntries(keys.map(key => [key, (row[key] - stats[key].min) / stats[key].range]))
  });
  return { stats, transform };
}

// Ajusta a transformação nas linhas recebidas (que devem ser só as de treino).
export function fitScaler(rows, keys, method = "zscore") {
  if (method === "zscore") return fitStandardizer(rows, keys);
  if (method === "minmax") return fitMinMax(rows, keys);
  return { stats: {}, transform: row => row };
}

// Parcela de cada atributo na distância euclidiana ao quadrado.
export function squaredShares(a, b, keys) {
  const squares = keys.map(key => (a[key] - b[key]) ** 2);
  const total = squares.reduce((s, v) => s + v, 0);
  return Object.fromEntries(keys.map((key, i) => [key, total ? squares[i] / total : 0]));
}

// ---------- Avaliação ----------

// Equivale a um Pipeline(escala, KNN): a escala é ajustada só no treino recebido.
export function pipelinePredict(train, rows, options) {
  const scaler = fitScaler(train, options.keys, options.scaling ?? "zscore");
  const scaled = train.map(scaler.transform);
  return rows.map(row => classify(scaled, scaler.transform(row), options).label);
}

export function accuracyOf(actual, predicted) {
  if (!actual.length) return 0;
  return actual.filter((v, i) => v === predicted[i]).length / actual.length;
}

export function pipelineAccuracy(train, rows, options) {
  const { labelKey = "label" } = options;
  return accuracyOf(rows.map(r => r[labelKey]), pipelinePredict(train, rows, options));
}

export function crossValidate(rows, options, { folds = 5, seed = 1 } = {}) {
  const { labelKey = "label" } = options;
  const scores = kFold(rows, { folds, seed, stratifyKey: labelKey })
    .map(fold => pipelineAccuracy(fold.train, fold.validation, options));
  const mean = scores.reduce((s, v) => s + v, 0) / scores.length;
  const std = Math.sqrt(scores.reduce((s, v) => s + (v - mean) ** 2, 0) / scores.length);
  return { scores, mean, std };
}

// Testa todas as combinações. Em empate na média, fica a primeira da grade, e "ties" informa quantas empataram.
export function gridSearch(rows, base, { ks, weightsList = ["uniform"], ps = [2] }, cv) {
  const results = [];
  ks.forEach(k => weightsList.forEach(weights => ps.forEach(p => {
    results.push({ k, weights, p, ...crossValidate(rows, { ...base, k, weights, p }, cv) });
  })));
  const top = Math.max(...results.map(r => r.mean));
  const tied = results.filter(r => Math.abs(r.mean - top) < EPS);
  return { results, best: tied[0], ties: tied.length };
}

// Matriz [real][previsto] e métricas de cada classe contra as demais.
export function multiclassReport(actual, predicted, classes) {
  const matrix = classes.map(real => classes.map(guess =>
    actual.filter((v, i) => v === real && predicted[i] === guess).length));
  const perClass = classes.map(name => {
    const counts = confusionCounts(actual.map(v => Number(v === name)), predicted.map(v => Number(v === name)));
    return { name, support: counts.tp + counts.fn, ...classificationMetrics(counts) };
  });
  return { matrix, perClass, accuracy: accuracyOf(actual, predicted) };
}

// ---------- Dados sintéticos ----------

// Duas meias-luas com ruído gaussiano. Colunas extras ("n1", "n2"...) são ruído sem relação com a classe.
export function makeCrescents({ size = 120, noise = 0.24, seed = 1, noiseColumns = 0 } = {}) {
  const rng = createSeededRng(seed * 7919 + 17);
  for (let i = 0; i < 8; i++) rng();
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rng()))) * Math.cos(2 * Math.PI * rng());
  const extraRng = createSeededRng(seed * 104729 + 5);
  for (let i = 0; i < 8; i++) extraRng();
  const extra = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, extraRng()))) * Math.cos(2 * Math.PI * extraRng());
  return Array.from({ length: size }, (_, i) => {
    const label = i % 2;
    const angle = Math.PI * rng();
    const row = {
      x: (label ? 1 - Math.cos(angle) : Math.cos(angle)) + noise * gauss(),
      y: (label ? 0.5 - Math.sin(angle) : Math.sin(angle)) + noise * gauss(),
      label
    };
    for (let j = 1; j <= noiseColumns; j++) row[`n${j}`] = extra();
    return row;
  });
}

// ---------- Floresta compacta, só para a comparação entre algoritmos ----------

function giniOf(rows, labelKey) {
  if (!rows.length) return 0;
  const ones = rows.filter(r => r[labelKey] === 1).length / rows.length;
  return 2 * ones * (1 - ones);
}

function growTree(rows, keys, labelKey, maxFeatures, rng) {
  const ones = rows.filter(r => r[labelKey] === 1).length;
  const leaf = { leaf: true, prob: rows.length ? ones / rows.length : 0 };
  if (ones === 0 || ones === rows.length) return leaf;
  const pool = [...keys];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let best = null;
  // Sorteia "maxFeatures" atributos; se nenhum permitir um corte, examina os seguintes.
  for (let f = 0; f < pool.length && (f < maxFeatures || !best); f++) {
    const key = pool[f];
    const values = [...new Set(rows.map(r => r[key]))].sort((a, b) => a - b);
    for (let i = 0; i < values.length - 1; i++) {
      const threshold = (values[i] + values[i + 1]) / 2;
      const left = rows.filter(r => r[key] <= threshold);
      const right = rows.filter(r => r[key] > threshold);
      const cost = (left.length * giniOf(left, labelKey) + right.length * giniOf(right, labelKey)) / rows.length;
      if (!best || cost < best.cost - EPS) best = { key, threshold, left, right, cost };
    }
  }
  if (!best) return leaf;
  return {
    leaf: false,
    key: best.key,
    threshold: best.threshold,
    left: growTree(best.left, keys, labelKey, maxFeatures, rng),
    right: growTree(best.right, keys, labelKey, maxFeatures, rng)
  };
}

// Classificação binária (rótulos 0 e 1): amostras bootstrap e sorteio de atributos em cada nó.
export function trainForest(rows, { keys, labelKey = "label", trees = 100, seed = 1, maxFeatures } = {}) {
  const rng = createSeededRng(seed * 2654435 + 11);
  for (let i = 0; i < 8; i++) rng();
  const perSplit = maxFeatures ?? Math.max(1, Math.floor(Math.sqrt(keys.length)));
  return Array.from({ length: trees }, () => {
    const sample = rows.map(() => rows[Math.floor(rng() * rows.length)]);
    return growTree(sample, keys, labelKey, perSplit, rng);
  });
}

export function predictForest(forest, row) {
  const prob = forest.reduce((sum, tree) => {
    let node = tree;
    while (!node.leaf) node = row[node.key] <= node.threshold ? node.left : node.right;
    return sum + node.prob;
  }, 0) / forest.length;
  return prob > 0.5 ? 1 : 0;
}
