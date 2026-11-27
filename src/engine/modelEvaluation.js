// Cálculos do capítulo de Avaliação de Modelos (sem DOM e determinísticos).
// Todos os dados daqui são sintéticos.

import { createSeededRng, trainDecisionTree, evaluateAccuracy } from "./decisionTree.js";
import { mean, median } from "./regressionTree.js";
import { confusionCounts, classificationMetrics } from "./metrics.js";
import { trainTestSplit, kFold } from "./validation.js";

export { mean, median };

export function standardDeviation(values) {
  const center = mean(values);
  return Math.sqrt(values.reduce((sum, v) => sum + (v - center) ** 2, 0) / values.length);
}

function makeRandom(seed) {
  const rng = createSeededRng(seed * 7919 + 17);
  // As primeiras saídas do gerador ainda dependem pouco da semente.
  for (let i = 0; i < 5; i++) rng();
  const gaussian = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rng()))) * Math.cos(2 * Math.PI * rng());
  return { uniform: rng, gaussian };
}

const round1 = v => Math.round(v * 10) / 10;

/* ---------- Regressão linear ---------- */

export function generateStudents(seed = 5, count = 16) {
  const { uniform, gaussian } = makeRandom(seed);
  return Array.from({ length: count }, (_, i) => {
    // Um aluno em cada faixa de horas, para a nuvem cobrir o eixo inteiro.
    const x = round1(0.5 + (7.5 * (i + uniform())) / count);
    const y = round1(Math.min(10, Math.max(0, 2.6 + 0.8 * x + 0.8 * gaussian())));
    return { x, y };
  });
}

// Mínimos quadrados da reta y = w·x + b.
export function fitLine(points) {
  const mx = mean(points.map(p => p.x));
  const my = mean(points.map(p => p.y));
  const sxx = points.reduce((sum, p) => sum + (p.x - mx) ** 2, 0);
  const sxy = points.reduce((sum, p) => sum + (p.x - mx) * (p.y - my), 0);
  const w = sxx === 0 ? 0 : sxy / sxx;
  return { w, b: my - w * mx };
}

export const lineMse = (points, w, b) => mean(points.map(p => (p.y - (w * p.x + b)) ** 2));

// Regressão linear com várias variáveis: equações normais resolvidas por eliminação de Gauss.
export function fitLinear(rows, keys, target) {
  const design = rows.map(row => [1, ...keys.map(k => row[k])]);
  const size = keys.length + 1;
  const matrix = Array.from({ length: size }, (_, i) => [
    ...Array.from({ length: size }, (_, j) => design.reduce((sum, x) => sum + x[i] * x[j], 0)),
    design.reduce((sum, x, r) => sum + x[i] * rows[r][target], 0)
  ]);
  for (let col = 0; col < size; col++) {
    let pivot = col;
    for (let r = col + 1; r < size; r++) if (Math.abs(matrix[r][col]) > Math.abs(matrix[pivot][col])) pivot = r;
    [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]];
    if (Math.abs(matrix[col][col]) < 1e-12) throw new Error("fitLinear: colunas redundantes ou constantes");
    for (let r = 0; r < size; r++) {
      if (r === col) continue;
      const factor = matrix[r][col] / matrix[col][col];
      for (let c = col; c <= size; c++) matrix[r][c] -= factor * matrix[col][c];
    }
  }
  const coefficients = matrix.map((line, i) => line[size] / line[i]);
  return {
    coefficients,
    predict: row => keys.reduce((sum, k, i) => sum + coefficients[i + 1] * row[k], coefficients[0])
  };
}

/* ---------- Métricas de regressão ---------- */

// R² compara o erro quadrático do modelo com o de prever a média das próprias respostas avaliadas.
export function regressionMetrics(actual, predicted) {
  const residuals = actual.map((y, i) => y - predicted[i]);
  const mae = mean(residuals.map(Math.abs));
  const mse = mean(residuals.map(r => r * r));
  const center = mean(actual);
  const total = actual.reduce((sum, y) => sum + (y - center) ** 2, 0);
  const residual = residuals.reduce((sum, r) => sum + r * r, 0);
  // Respostas constantes: mesma convenção do r2_score do scikit-learn (1 se perfeito, senão 0).
  const r2 = total === 0 ? (residual === 0 ? 1 : 0) : 1 - residual / total;
  return { mae, mse, rmse: Math.sqrt(mse), r2, residuals };
}

/* ---------- Árvore de regressão com vários atributos ---------- */

const sseFrom = (count, sum, squares) => (count === 0 ? 0 : squares - (sum * sum) / count);

// features: [{ key, kind: "num" | "cat" }]. Uma categoria vira a pergunta "é igual a v?",
// o mesmo corte que uma coluna one-hot permite.
export function trainFeatureTree(rows, { features, target, maxDepth = 5, minSamplesLeaf = 1 }) {
  const gains = Object.fromEntries(features.map(f => [f.key, 0]));
  let leaves = 0;
  let depthUsed = 0;

  function bestSplit(subset, total, totalSquares) {
    const n = subset.length;
    const parent = sseFrom(n, total, totalSquares);
    let best = null;
    const consider = (key, kind, value, count, sum, squares) => {
      if (count < minSamplesLeaf || n - count < minSamplesLeaf) return;
      const gain = parent - sseFrom(count, sum, squares) - sseFrom(n - count, total - sum, totalSquares - squares);
      if (gain > 1e-7 && (!best || gain > best.gain + 1e-9)) best = { key, kind, value, gain };
    };

    for (const { key, kind } of features) {
      if (kind === "cat") {
        const groups = new Map();
        subset.forEach(row => {
          const g = groups.get(row[key]) || { count: 0, sum: 0, squares: 0 };
          g.count++;
          g.sum += row[target];
          g.squares += row[target] ** 2;
          groups.set(row[key], g);
        });
        for (const [value, g] of groups) consider(key, kind, value, g.count, g.sum, g.squares);
      } else {
        const sorted = [...subset].sort((a, b) => a[key] - b[key]);
        let sum = 0;
        let squares = 0;
        for (let i = 0; i < n - 1; i++) {
          sum += sorted[i][target];
          squares += sorted[i][target] ** 2;
          if (sorted[i][key] === sorted[i + 1][key]) continue;
          consider(key, kind, (sorted[i][key] + sorted[i + 1][key]) / 2, i + 1, sum, squares);
        }
      }
    }
    return best;
  }

  const goesLeft = (node, row) => (node.kind === "cat" ? row[node.key] === node.value : row[node.key] <= node.value);

  function build(subset, depth) {
    const total = subset.reduce((sum, row) => sum + row[target], 0);
    const squares = subset.reduce((sum, row) => sum + row[target] ** 2, 0);
    const node = { count: subset.length, prediction: total / subset.length, isLeaf: true };
    depthUsed = Math.max(depthUsed, depth);
    const split = depth < maxDepth ? bestSplit(subset, total, squares) : null;
    if (!split) {
      leaves++;
      return node;
    }
    gains[split.key] += split.gain;
    const decision = { ...node, ...split, isLeaf: false };
    decision.left = build(subset.filter(row => goesLeft(decision, row)), depth + 1);
    decision.right = build(subset.filter(row => !goesLeft(decision, row)), depth + 1);
    return decision;
  }

  const root = build(rows, 0);
  const totalGain = Object.values(gains).reduce((a, b) => a + b, 0);
  return {
    root,
    leaves,
    depth: depthUsed,
    importances: Object.fromEntries(Object.entries(gains).map(([k, v]) => [k, totalGain ? v / totalGain : 0])),
    predict(row) {
      let node = root;
      while (!node.isLeaf) node = goesLeft(node, row) ? node.left : node.right;
      return node.prediction;
    }
  };
}

const evaluate = (model, rows, target) => regressionMetrics(rows.map(r => r[target]), rows.map(model));

/* ---------- Entregas: modelos contra estimativas simples, com separação no tempo ---------- */

export const DELIVERY_SPLIT_MONTH = 10;

// Meses 1 a 12 de um ano fictício. "rota" é o tempo de trajeto calculado pelo mapa no pedido.
export function generateDeliveries(seed = 4, perMonth = 20) {
  const { uniform, gaussian } = makeRandom(seed);
  return Array.from({ length: 12 * perMonth }, (_, i) => {
    const mes = Math.floor(i / perMonth) + 1;
    const rota = round1(6 + 30 * uniform());
    const itens = 1 + Math.floor(8 * uniform());
    const preparo = 7 + 1.8 * itens + 2.5 * gaussian();
    const total = round1(Math.max(rota + 3, 1.1 * rota + preparo + 3 * gaussian()));
    return { mes, rota, itens, total, preparo: round1(total - rota) };
  });
}

// O preparo só é conhecido depois da entrega: por isso entra como mediana do treino, nunca como atributo.
export const DELIVERY_MODELS = [
  { id: "media", name: "Média do treino", short: "Média", naive: true },
  { id: "regra", name: "Rota + preparo mediano", short: "Regra", naive: true },
  { id: "reta", name: "Reta sobre a rota", short: "Reta" },
  { id: "linear", name: "Linear: rota e itens", short: "Linear" },
  { id: "arvore", name: "Árvore: rota e itens", short: "Árvore" }
];

function fitDeliveryModel(id, train) {
  if (id === "media") {
    const value = mean(train.map(r => r.total));
    return () => value;
  }
  if (id === "regra") {
    const typical = median(train.map(r => r.preparo));
    return row => row.rota + typical;
  }
  if (id === "reta") return fitLinear(train, ["rota"], "total").predict;
  if (id === "linear") return fitLinear(train, ["rota", "itens"], "total").predict;
  const tree = trainFeatureTree(train, {
    features: [{ key: "rota", kind: "num" }, { key: "itens", kind: "num" }],
    target: "total",
    maxDepth: 4,
    minSamplesLeaf: 5
  });
  return tree.predict;
}

// "accident" acrescenta um atraso de causa externa a uma única entrega do teste.
export function compareDeliveryModels({ seed = 4, accident = 0 } = {}) {
  const rows = generateDeliveries(seed);
  const train = rows.filter(r => r.mes < DELIVERY_SPLIT_MONTH);
  const heldOut = rows.filter(r => r.mes >= DELIVERY_SPLIT_MONTH);
  const test = heldOut.map((r, i) => (i === 7 ? { ...r, total: round1(r.total + accident) } : r));
  const results = DELIVERY_MODELS.map(model => {
    const predict = fitDeliveryModel(model.id, train);
    return {
      ...model,
      ...evaluate(predict, test, "total"),
      predictions: test.map(predict)
    };
  });
  return { train, test, results, accidentIndex: 7 };
}

/* ---------- Viagens: árvore de regressão com MAE e R² ---------- */

export const TRIP_DESTINATIONS = ["A", "B", "C", "D", "E", "F"];
const BASE_PRICE = { A: 450, B: 700, C: 950, D: 1300, E: 1800, F: 2500 };
export const HIGH_SEASON = [1, 7, 12];

export const TRIP_FEATURES = [
  { key: "destino", kind: "cat", label: "Destino" },
  { key: "orgao", kind: "cat", label: "Órgão" },
  { key: "mes", kind: "num", label: "Mês" },
  { key: "alta", kind: "num", label: "Alta temporada (criada)" }
];

// O órgão não altera o preço: ele só muda quais destinos são mais frequentes.
export function generateTrips(seed = 3, count = 600) {
  const { uniform, gaussian } = makeRandom(seed);
  return Array.from({ length: count }, () => {
    const org = Math.floor(4 * uniform());
    const pull = uniform() < 0.55;
    const destinationIndex = pull ? Math.min(5, org + Math.floor(3 * uniform())) : Math.floor(6 * uniform());
    const destino = TRIP_DESTINATIONS[destinationIndex];
    const mes = 1 + Math.floor(12 * uniform());
    const alta = HIGH_SEASON.includes(mes) ? 1 : 0;
    // Compra de última hora: encarece a passagem e não aparece em nenhuma coluna.
    const lastMinute = uniform() < 0.08 ? 1.7 : 1;
    const valor = Math.round(BASE_PRICE[destino] * (alta ? 1.35 : 1) * Math.exp(0.15 * gaussian()) * lastMinute);
    return { destino, orgao: `Órgão ${org + 1}`, mes, alta, valor };
  });
}

export function runTripExperiment({
  featureKeys = ["destino", "orgao", "mes"],
  maxDepth = 5,
  minSamplesLeaf = 10,
  seed = 3,
  splitSeed = 42
} = {}) {
  const { train, test } = trainTestSplit(generateTrips(seed), { testFraction: 0.2, seed: splitSeed });
  const features = TRIP_FEATURES.filter(f => featureKeys.includes(f.key));
  const tree = trainFeatureTree(train, { features, target: "valor", maxDepth, minSamplesLeaf });
  const typical = mean(train.map(r => r.valor));
  return {
    tree,
    features,
    trainSize: train.length,
    testSize: test.length,
    train: evaluate(tree.predict, train, "valor"),
    test: evaluate(tree.predict, test, "valor"),
    baseline: evaluate(() => typical, test, "valor")
  };
}

/* ---------- Limiar de decisão, ROC e precisão-recall ---------- */

const sigmoid = z => 1 / (1 + Math.exp(-z));

// Pontuação de risco entre 0 e 1. As duas classes têm a mesma distribuição em qualquer prevalência.
export function generateScores({ count = 1000, prevalence = 0.05, seed = 12 } = {}) {
  const positives = Math.round(count * prevalence);
  const positive = makeRandom(seed);
  const negative = makeRandom(seed + 1000);
  return [
    ...Array.from({ length: positives }, () => ({ label: 1, score: sigmoid(1.2 + 1.1 * positive.gaussian()) })),
    ...Array.from({ length: count - positives }, () => ({ label: 0, score: sigmoid(-1.4 + 1.1 * negative.gaussian()) }))
  ];
}

// Alerta quando a pontuação é maior ou igual ao limiar.
export function thresholdReport(items, threshold) {
  const counts = confusionCounts(items.map(i => i.label), items.map(i => (i.score >= threshold ? 1 : 0)));
  const negatives = counts.fp + counts.tn;
  return {
    counts,
    ...classificationMetrics(counts),
    falsePositiveRate: negatives ? counts.fp / negatives : 0,
    alerts: counts.tp + counts.fp
  };
}

export const THRESHOLDS = Array.from({ length: 99 }, (_, i) => (i + 1) / 100);

export function cheapestThreshold(items, { costFn = 1, costFp = 1 } = {}) {
  let best = null;
  for (const threshold of THRESHOLDS) {
    const { counts } = thresholdReport(items, threshold);
    const cost = costFn * counts.fn + costFp * counts.fp;
    if (!best || cost < best.cost) best = { threshold, cost };
  }
  return best;
}

// Um ponto por pontuação distinta, do limiar mais exigente ao mais permissivo.
function cumulativeCounts(items) {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  const points = [];
  let tp = 0;
  let fp = 0;
  sorted.forEach((item, i) => {
    if (item.label === 1) tp++;
    else fp++;
    if (i === sorted.length - 1 || sorted[i + 1].score !== item.score) points.push({ tp, fp, threshold: item.score });
  });
  return { points, positives: tp, negatives: fp };
}

export function rocCurve(items) {
  const { points, positives, negatives } = cumulativeCounts(items);
  return [
    { fpr: 0, tpr: 0, threshold: Infinity },
    ...points.map(p => ({ fpr: p.fp / negatives, tpr: p.tp / positives, threshold: p.threshold }))
  ];
}

export function areaUnderRoc(items) {
  const curve = rocCurve(items);
  return curve.slice(1).reduce((area, p, i) => area + ((p.fpr - curve[i].fpr) * (p.tpr + curve[i].tpr)) / 2, 0);
}

export function precisionRecallCurve(items) {
  const { points, positives } = cumulativeCounts(items);
  return points.map(p => ({ recall: p.tp / positives, precision: p.tp / (p.tp + p.fp), threshold: p.threshold }));
}

// Soma em degraus, como average_precision_score do scikit-learn.
export function averagePrecision(items) {
  let previous = 0;
  return precisionRecallCurve(items).reduce((sum, p) => {
    const step = (p.recall - previous) * p.precision;
    previous = p.recall;
    return sum + step;
  }, 0);
}

/* ---------- Validação cruzada e escolha de hiperparâmetro ---------- */

// Plano com fronteira curva; uma fração "flip" dos rótulos é trocada (ruído).
export function generateCloud(seed = 1, count = 80, flip = 0.15) {
  const { uniform } = makeRandom(seed);
  return Array.from({ length: count }, (_, id) => {
    const x = uniform();
    const y = uniform();
    const clean = y > 0.5 + 0.25 * Math.sin(2 * Math.PI * x) ? 1 : 0;
    return { id, x, y, label: uniform() < flip ? 1 - clean : clean };
  });
}

const treeAccuracy = (train, evaluation, depth) =>
  evaluateAccuracy(trainDecisionTree(train, { maxDepth: depth }), evaluation);

export function crossValidate(rows, { folds = 5, seed = 1, depth = 3 } = {}) {
  const splits = kFold(rows, { folds, seed, stratifyKey: "label" });
  const scores = splits.map(s => treeAccuracy(s.train, s.validation, depth));
  return { splits, scores, mean: mean(scores), std: standardDeviation(scores) };
}

export function holdoutScore(rows, { seed = 1, depth = 3, testFraction = 0.2 } = {}) {
  const { train, test } = trainTestSplit(rows, { testFraction, seed, stratifyKey: "label" });
  return treeAccuracy(train, test, depth);
}

// A mesma base avaliada com várias sementes, por uma divisão única e por validação cruzada.
export function repeatedEstimates(rows, { folds = 5, depth = 3, repeats = 20 } = {}) {
  // Sementes afastadas: a divisão estratificada usa semente e semente + 1.
  const seeds = Array.from({ length: repeats }, (_, i) => 1 + i * 10);
  return {
    holdout: seeds.map(seed => holdoutScore(rows, { seed, depth, testFraction: 1 / folds })),
    crossValidation: seeds.map(seed => crossValidate(rows, { folds, seed, depth }).mean)
  };
}

export const SEARCH_DEPTHS = [1, 2, 3, 4, 5, 6, 7, 8];

// Índice do maior valor; em empate fica o primeiro (a árvore mais rasa).
const firstBest = values => values.indexOf(Math.max(...values));

// "future" é uma amostra grande da mesma fonte: faz o papel dos dados que ainda vão chegar.
export function selectionTrial(seed, { trainSize = 80, testSize = 30, futureSize = 2000 } = {}) {
  const train = generateCloud(seed * 3 + 1, trainSize);
  const test = generateCloud(seed * 3 + 2, testSize);
  const future = generateCloud(9001, futureSize);
  const rows = SEARCH_DEPTHS.map(depth => {
    const tree = trainDecisionTree(train, { maxDepth: depth });
    return {
      depth,
      cv: crossValidate(train, { folds: 5, seed, depth }).mean,
      test: evaluateAccuracy(tree, test),
      future: evaluateAccuracy(tree, future)
    };
  });
  const byTest = rows[firstBest(rows.map(r => r.test))];
  const byCv = rows[firstBest(rows.map(r => r.cv))];
  return { rows, byTest, byCv };
}

export function selectionStudy(count = 40, options = {}) {
  const trials = Array.from({ length: count }, (_, i) => selectionTrial(i + 1, options));
  const average = pick => mean(trials.map(pick));
  return {
    trials,
    byTest: {
      reported: average(t => t.byTest.test),
      future: average(t => t.byTest.future),
      overestimated: trials.filter(t => t.byTest.test > t.byTest.future).length
    },
    byCv: {
      cv: average(t => t.byCv.cv),
      reported: average(t => t.byCv.test),
      future: average(t => t.byCv.future),
      overestimated: trials.filter(t => t.byCv.test > t.byCv.future).length
    }
  };
}

/* ---------- Separação temporal ---------- */

export const OBSERVED_DAYS = 240;
export const FUTURE_DAYS = 60;

// Pães vendidos por dia em uma padaria fictícia. "trend" é o crescimento médio por dia.
export function generateDemand({ seed = 8, trend = 0.6 } = {}) {
  const { gaussian } = makeRandom(seed);
  return Array.from({ length: OBSERVED_DAYS + FUTURE_DAYS }, (_, dia) => {
    const fimDeSemana = dia % 7 >= 5 ? 1 : 0;
    return { dia, fimDeSemana, vendas: Math.round(200 + trend * dia + 40 * fimDeSemana + 12 * gaussian()) };
  });
}

function fitDemandModel(model, train) {
  if (model === "linear") return fitLinear(train, ["dia", "fimDeSemana"], "vendas").predict;
  const tree = trainFeatureTree(train, {
    features: [{ key: "dia", kind: "num" }, { key: "fimDeSemana", kind: "num" }],
    target: "vendas",
    maxDepth: 6,
    minSamplesLeaf: 3
  });
  return tree.predict;
}

// "random" e "temporal" estimam o erro com os dias observados; "future" é o erro que de fato
// ocorre nos dias seguintes quando o modelo é ajustado com tudo o que foi observado.
export function temporalExperiment({ seed = 8, trend = 0.6, model = "tree", splitSeed = 1 } = {}) {
  const rows = generateDemand({ seed, trend });
  const observed = rows.slice(0, OBSERVED_DAYS);
  const later = rows.slice(OBSERVED_DAYS);
  const run = (train, test) => {
    const predict = fitDemandModel(model, train);
    return {
      train,
      test,
      predict,
      mae: evaluate(predict, test, "vendas").mae
    };
  };
  const random = trainTestSplit(observed, { testFraction: FUTURE_DAYS / OBSERVED_DAYS, seed: splitSeed });
  return {
    rows,
    random: run(random.train, random.test),
    temporal: run(observed.slice(0, -FUTURE_DAYS), observed.slice(-FUTURE_DAYS)),
    future: run(observed, later)
  };
}
