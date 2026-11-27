// Regras de associação: suporte, confiança, lift, Apriori e geração de regras (sem DOM).
// As decisões de limiar usam contagens inteiras, e só a exibição arredonda os números.

import { createSeededRng } from "./decisionTree.js";

const EPSILON = 1e-9;
const SEPARATOR = "\u0001";

export const itemsetKey = items => [...items].sort().join(SEPARATOR);

const toSets = transactions => transactions.map(t => new Set(t));
const containsAll = (set, items) => items.every(item => set.has(item));

export function supportCount(transactions, items) {
  return transactions.reduce((total, t) => total + (containsAll(t instanceof Set ? t : new Set(t), items) ? 1 : 0), 0);
}

export function support(transactions, items) {
  return transactions.length ? supportCount(transactions, items) / transactions.length : 0;
}

// Menor contagem que atinge o suporte mínimo relativo (nunca menor que 1).
export function minCountFor(minSupport, n) {
  return Math.max(1, Math.ceil(minSupport * n - EPSILON));
}

// Medidas da regra A -> B a partir de quatro contagens. Valores indefinidos viram null.
export function metricsFromCounts({ n, countA, countB, countBoth }) {
  const confidence = countA ? countBoth / countA : null;
  return {
    n, countA, countB, countBoth,
    support: n ? countBoth / n : 0,
    supportA: n ? countA / n : 0,
    supportB: n ? countB / n : 0,
    confidence,
    lift: countA && countB ? (countBoth * n) / (countA * countB) : null,
    leverage: n ? countBoth / n - (countA / n) * (countB / n) : 0,
    expectedBoth: n ? (countA * countB) / n : 0
  };
}

export function ruleMetrics(transactions, antecedent, consequent) {
  const sets = toSets(transactions);
  return metricsFromCounts({
    n: sets.length,
    countA: supportCount(sets, antecedent),
    countB: supportCount(sets, consequent),
    countBoth: supportCount(sets, [...antecedent, ...consequent])
  });
}

export function combinations(items, size) {
  if (size === 0) return [[]];
  const result = [];
  for (let i = 0; i <= items.length - size; i++) {
    for (const rest of combinations(items.slice(i + 1), size - 1)) result.push([items[i], ...rest]);
  }
  return result;
}

// Junção do Apriori: une dois conjuntos de k-1 itens ordenados que só diferem no último.
export function joinCandidates(frequentPrevious) {
  const sorted = frequentPrevious.map(items => [...items].sort()).sort((a, b) => (itemsetKey(a) < itemsetKey(b) ? -1 : 1));
  const joined = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      const prefix = a.length - 1;
      if (a.slice(0, prefix).every((item, p) => item === b[p])) joined.push([...a, b[prefix]]);
    }
  }
  return joined;
}

// Poda: descarta, sem contar, o candidato que tem algum subconjunto de k-1 itens não frequente.
export function pruneCandidates(joined, frequentPrevious) {
  const known = new Set(frequentPrevious.map(itemsetKey));
  const kept = [];
  const pruned = [];
  for (const items of joined) {
    const missing = combinations(items, items.length - 1).find(subset => !known.has(itemsetKey(subset)));
    if (missing) pruned.push({ items, missing });
    else kept.push(items);
  }
  return { kept, pruned };
}

// Apriori nível a nível. Cada nível registra a junção, a poda e as contagens.
export function apriori(transactions, { minSupport = 0.2, minCount, maxSize = Infinity } = {}) {
  const sets = toSets(transactions);
  const n = sets.length;
  const threshold = minCount ?? minCountFor(minSupport, n);
  const items = [...new Set(sets.flatMap(set => [...set]))].sort();
  const levels = [];
  const frequent = [];
  const counts = new Map();
  let previous = [];

  for (let k = 1; k <= maxSize; k++) {
    const joined = k === 1 ? items.map(item => [item]) : joinCandidates(previous);
    if (!joined.length) break;
    const { kept, pruned } = k === 1 ? { kept: joined, pruned: [] } : pruneCandidates(joined, previous);
    const candidates = kept.map(candidate => {
      const count = supportCount(sets, candidate);
      return { items: candidate, count, frequent: count >= threshold };
    });
    const found = candidates.filter(c => c.frequent).map(c => ({ items: c.items, count: c.count, support: c.count / n }));
    levels.push({ k, joined, pruned, candidates, frequent: found });
    found.forEach(entry => {
      frequent.push(entry);
      counts.set(itemsetKey(entry.items), entry.count);
    });
    previous = found.map(entry => entry.items);
    if (!previous.length) break;
  }

  return {
    n,
    minCount: threshold,
    items,
    levels,
    frequent,
    counts,
    counted: levels.reduce((total, level) => total + level.candidates.length, 0),
    prunedTotal: levels.reduce((total, level) => total + level.pruned.length, 0)
  };
}

// Todas as divisões de um conjunto em antecedente e consequente não vazios.
export function rulesFromItemset(result, items) {
  const sorted = [...items].sort();
  const countBoth = result.counts.get(itemsetKey(sorted));
  if (countBoth === undefined) return [];
  const rules = [];
  for (let size = 1; size < sorted.length; size++) {
    for (const antecedent of combinations(sorted, size)) {
      const consequent = sorted.filter(item => !antecedent.includes(item));
      rules.push({
        antecedent,
        consequent,
        ...metricsFromCounts({
          n: result.n,
          countA: result.counts.get(itemsetKey(antecedent)),
          countB: result.counts.get(itemsetKey(consequent)),
          countBoth
        })
      });
    }
  }
  return rules;
}

export const meetsConfidence = (rule, minConfidence) => rule.countBoth >= minConfidence * rule.countA - EPSILON;

// Ordena por lift, depois confiança e contagem; o nome desempata para o resultado ser estável.
export function generateRules(result, { minConfidence = 0.5, minLift = 0 } = {}) {
  const name = rule => `${itemsetKey(rule.antecedent)}>${itemsetKey(rule.consequent)}`;
  return result.frequent
    .filter(entry => entry.items.length > 1)
    .flatMap(entry => rulesFromItemset(result, entry.items))
    .filter(rule => meetsConfidence(rule, minConfidence) && rule.lift >= minLift - EPSILON)
    .sort((a, b) => b.lift - a.lift || b.confidence - a.confidence || b.countBoth - a.countBoth || (name(a) < name(b) ? -1 : 1));
}

// Situação de cada combinação para um limiar: frequente, contada e rejeitada, ou podada.
export function latticeStatus(transactions, items, minCount) {
  const sets = toSets(transactions);
  const nodes = [];
  const status = new Map();
  for (let size = 1; size <= items.length; size++) {
    for (const combo of combinations(items, size)) {
      const count = supportCount(sets, combo);
      const subsetsFrequent = size === 1 || combinations(combo, size - 1).every(s => status.get(itemsetKey(s)) === "frequent");
      const state = !subsetsFrequent ? "pruned" : count >= minCount ? "frequent" : "infrequent";
      status.set(itemsetKey(combo), state);
      nodes.push({ items: combo, size, count, status: state });
    }
  }
  return nodes;
}

// Com d itens: 2^d - 1 conjuntos não vazios e 3^d - 2^(d+1) + 1 regras possíveis.
export function searchSpace(d) {
  const big = BigInt(d);
  return {
    items: d,
    pairs: (d * (d - 1)) / 2,
    itemsets: 2n ** big - 1n,
    rules: 3n ** big - 2n ** (big + 1n) + 1n
  };
}

// Recibos sintéticos. Cada produto entra de forma independente; depois, as ligações plantadas
// dão a quem levou "from" uma chance extra de levar "to".
export function generateReceipts({ count, products, links = [], seed = 1 }) {
  const rng = createSeededRng(seed);
  // Os primeiros valores do gerador congruencial ainda refletem a semente.
  for (let i = 0; i < 20; i++) rng();
  return Array.from({ length: count }, () => {
    const receipt = new Set(products.filter(p => rng() < p.rate).map(p => p.id));
    for (const link of links) {
      const follows = rng() < link.probability;
      if (receipt.has(link.from) && follows) receipt.add(link.to);
    }
    return [...receipt];
  });
}

// Escolhe as regras de maior lift entre pares numa amostra e as mede de novo em outra.
export function replicatePairRules(discovery, fresh, { minCount = 2, top = 6 } = {}) {
  const result = apriori(discovery, { minCount, maxSize: 2 });
  const seen = new Set();
  const chosen = [];
  for (const rule of generateRules(result, { minConfidence: 0 })) {
    // O lift é simétrico: basta um sentido de cada par.
    const key = itemsetKey([...rule.antecedent, ...rule.consequent]);
    if (seen.has(key)) continue;
    seen.add(key);
    chosen.push({ ...rule, fresh: ruleMetrics(fresh, rule.antecedent, rule.consequent) });
    if (chosen.length === top) break;
  }
  return chosen;
}
