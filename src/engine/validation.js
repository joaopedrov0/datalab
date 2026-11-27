// Divisão treino/teste, validação cruzada e padronização (sem DOM).

import { createSeededRng } from "./decisionTree.js";

export function shuffle(items, seed = 1) {
  const rng = createSeededRng(seed);
  const copy = [...items];
  // As primeiras saídas do gerador ainda dependem pouco da semente.
  for (let i = 0; i < 5; i++) rng();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Agrupa as linhas pela classe quando "stratifyKey" é informado.
function strataOf(rows, stratifyKey) {
  if (!stratifyKey) return [rows];
  const groups = new Map();
  rows.forEach(row => {
    if (!groups.has(row[stratifyKey])) groups.set(row[stratifyKey], []);
    groups.get(row[stratifyKey]).push(row);
  });
  return [...groups.values()];
}

export function trainTestSplit(rows, { testFraction = 0.25, seed = 1, stratifyKey } = {}) {
  const train = [];
  const test = [];
  strataOf(rows, stratifyKey).forEach((group, i) => {
    const shuffled = shuffle(group, seed + i);
    const testSize = Math.round(shuffled.length * testFraction);
    test.push(...shuffled.slice(0, testSize));
    train.push(...shuffled.slice(testSize));
  });
  return { train, test };
}

// Devolve k pares { train, validation }; cada linha aparece em exatamente uma validação.
export function kFold(rows, { folds = 5, seed = 1, stratifyKey } = {}) {
  const buckets = Array.from({ length: folds }, () => []);
  let next = 0;
  strataOf(rows, stratifyKey).forEach((group, i) => {
    shuffle(group, seed + i).forEach(row => buckets[next++ % folds].push(row));
  });
  return buckets.map((validation, i) => ({
    validation,
    train: buckets.filter((_, j) => j !== i).flat()
  }));
}

// Ajusta média e desvio SOMENTE nas linhas recebidas; transform() aplica a qualquer outra.
// Usa o desvio populacional, como o StandardScaler do scikit-learn.
export function fitStandardizer(rows, keys) {
  const stats = Object.fromEntries(keys.map(key => {
    const values = rows.map(row => row[key]);
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const std = Math.sqrt(values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length);
    return [key, { mean, std: std || 1 }];
  }));
  const transform = row => ({
    ...row,
    ...Object.fromEntries(keys.map(key => [key, (row[key] - stats[key].mean) / stats[key].std]))
  });
  return { stats, transform };
}
