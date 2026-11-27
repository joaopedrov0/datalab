// Agrupamento determinístico e sem DOM: K-means (Lloyd), k-means++, inércia, silhueta
// e, como contraste, DBSCAN e agrupamento hierárquico de ligação simples.
// Pontos são vetores numéricos: [x, y, ...]. Empates vão para o grupo de menor índice.

import { createSeededRng } from "./decisionTree.js";

export function seededRng(seed = 1) {
  const rng = createSeededRng(seed);
  // As primeiras saídas do gerador ainda dependem pouco da semente.
  for (let i = 0; i < 5; i++) rng();
  return rng;
}

export function gaussian(rng) {
  const u = Math.max(1e-9, rng());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

export function squaredDistance(a, b) {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += (a[i] - b[i]) ** 2;
  return total;
}

export const distance = (a, b) => Math.sqrt(squaredDistance(a, b));

export function meanPoint(points) {
  return points[0].map((_, j) => points.reduce((sum, p) => sum + p[j], 0) / points.length);
}

function nearestIndex(point, centroids) {
  let best = 0;
  let bestDistance = Infinity;
  centroids.forEach((c, i) => {
    const d = squaredDistance(point, c);
    if (d < bestDistance) {
      best = i;
      bestDistance = d;
    }
  });
  return best;
}

export function assignPoints(points, centroids) {
  return points.map(p => nearestIndex(p, centroids));
}

// Um grupo sem pontos mantém o centroide anterior. O scikit-learn, em vez disso, o realoca.
export function updateCentroids(points, labels, previous) {
  return previous.map((centroid, i) => {
    const members = points.filter((_, j) => labels[j] === i);
    return members.length ? meanPoint(members) : [...centroid];
  });
}

export function inertiaOf(points, labels, centroids) {
  return points.reduce((sum, p, i) => sum + squaredDistance(p, centroids[labels[i]]), 0);
}

const sameLabels = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// Roda o algoritmo e guarda um quadro a cada meio passo (atribuir ou atualizar).
// Para quando uma nova atribuição não muda nenhum ponto.
export function runKMeans(points, initialCentroids, { maxIterations = 100 } = {}) {
  let centroids = initialCentroids.map(c => [...c]);
  let labels = null;
  let converged = false;
  let iterations = 0;
  const history = [{ phase: "init", iteration: 0, centroids, labels: null, inertia: null, changed: 0 }];

  while (iterations < maxIterations) {
    const next = assignPoints(points, centroids);
    const changed = labels ? next.filter((v, i) => v !== labels[i]).length : next.length;
    converged = labels !== null && sameLabels(next, labels);
    labels = next;
    history.push({
      phase: converged ? "converged" : "assign",
      iteration: iterations + 1,
      centroids,
      labels,
      inertia: inertiaOf(points, labels, centroids),
      changed
    });
    if (converged) break;
    centroids = updateCentroids(points, labels, centroids);
    iterations++;
    history.push({
      phase: "update",
      iteration: iterations,
      centroids,
      labels,
      inertia: inertiaOf(points, labels, centroids),
      changed: 0
    });
  }

  return { history, centroids, labels, inertia: inertiaOf(points, labels, centroids), iterations, converged };
}

// Sorteia k linhas distintas da base.
export function randomInit(points, k, seed = 1) {
  const rng = seededRng(seed);
  const pool = points.map((_, i) => i);
  return Array.from({ length: Math.min(k, points.length) }, () => {
    const [index] = pool.splice(Math.floor(rng() * pool.length), 1);
    return [...points[index]];
  });
}

// k-means++ na forma original (Arthur e Vassilvitskii, 2007): cada novo centro é sorteado
// com probabilidade proporcional ao quadrado da distância ao centro mais próximo já escolhido.
export function plusPlusInit(points, k, seed = 1) {
  const rng = seededRng(seed);
  const centroids = [[...points[Math.floor(rng() * points.length)]]];
  while (centroids.length < Math.min(k, points.length)) {
    const weights = points.map(p => Math.min(...centroids.map(c => squaredDistance(p, c))));
    const total = weights.reduce((a, b) => a + b, 0);
    let target = rng() * total;
    let chosen = weights.findIndex(w => {
      target -= w;
      return w > 0 && target <= 0;
    });
    if (chosen < 0) chosen = weights.findIndex(w => w > 0);
    centroids.push([...points[Math.max(0, chosen)]]);
  }
  return centroids;
}

export const INITIALIZERS = { random: randomInit, "k-means++": plusPlusInit };

// Várias partidas; fica a de menor inércia (a primeira, em caso de empate).
export function kMeans(points, k, { init = "k-means++", restarts = 10, seed = 1 } = {}) {
  let best = null;
  for (let r = 0; r < restarts; r++) {
    const result = runKMeans(points, INITIALIZERS[init](points, k, seed * 1000 + r));
    if (!best || result.inertia < best.inertia - 1e-9) best = result;
  }
  return best;
}

// Silhueta de cada ponto (Rousseeuw, 1987), com distância euclidiana.
// Ponto sozinho no grupo recebe 0. Exige ao menos 2 grupos.
export function silhouetteValues(points, labels) {
  const groups = [...new Set(labels)];
  if (groups.length < 2) return null;
  return points.map((p, i) => {
    const sums = new Map(groups.map(g => [g, { total: 0, count: 0 }]));
    points.forEach((q, j) => {
      if (i === j) return;
      const entry = sums.get(labels[j]);
      entry.total += distance(p, q);
      entry.count++;
    });
    const own = sums.get(labels[i]);
    if (own.count === 0) return 0;
    const a = own.total / own.count;
    const b = Math.min(...groups.filter(g => g !== labels[i]).map(g => sums.get(g).total / sums.get(g).count));
    const largest = Math.max(a, b);
    return largest === 0 ? 0 : (b - a) / largest;
  });
}

export function silhouetteScore(points, labels) {
  const values = silhouetteValues(points, labels);
  return values && values.reduce((a, b) => a + b, 0) / values.length;
}

// Inércia e silhueta médias para cada k. Com k = 1 a silhueta não é definida (null).
export function sweepK(points, maxK = 8, options = {}) {
  return Array.from({ length: maxK }, (_, i) => {
    const k = i + 1;
    const result = kMeans(points, k, options);
    return { k, inertia: result.inertia, silhouette: silhouetteScore(points, result.labels), labels: result.labels, centroids: result.centroids };
  });
}

// DBSCAN (Ester et al., 1996). "minPoints" conta o próprio ponto, como o min_samples do scikit-learn.
// Ruído recebe o rótulo -1.
export function dbscan(points, { eps, minPoints = 4 }) {
  const neighbors = points.map(p => points.map((_, j) => j).filter(j => distance(p, points[j]) <= eps));
  const labels = points.map(() => -1);
  let cluster = 0;
  points.forEach((_, i) => {
    if (labels[i] !== -1 || neighbors[i].length < minPoints) return;
    labels[i] = cluster;
    const queue = [i];
    while (queue.length) {
      const current = queue.shift();
      if (neighbors[current].length < minPoints) continue;
      neighbors[current].forEach(j => {
        if (labels[j] !== -1) return;
        labels[j] = cluster;
        queue.push(j);
      });
    }
    cluster++;
  });
  return labels;
}

// Hierárquico aglomerativo de ligação simples, cortado em k grupos: une sempre o par de
// grupos com os dois pontos mais próximos (equivale a Kruskal sobre as distâncias).
export function singleLinkage(points, k) {
  const parent = points.map((_, i) => i);
  const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const edges = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) edges.push([squaredDistance(points[i], points[j]), i, j]);
  }
  edges.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  let groups = points.length;
  for (const [, i, j] of edges) {
    if (groups <= k) break;
    const a = find(i);
    const b = find(j);
    if (a !== b) {
      parent[a] = b;
      groups--;
    }
  }
  const ids = new Map();
  return points.map((_, i) => {
    const root = find(i);
    if (!ids.has(root)) ids.set(root, ids.size);
    return ids.get(root);
  });
}

function permutations(items) {
  if (items.length <= 1) return [items];
  return items.flatMap((item, i) =>
    permutations([...items.slice(0, i), ...items.slice(i + 1)]).map(rest => [item, ...rest]));
}

// Compara uma partição com os grupos usados para gerar dados sintéticos. Como os números dos
// grupos são arbitrários, usa a correspondência um para um que mais concorda. Grupos que
// sobram e o ruído (-1) contam como discordância. Pensado para poucos grupos (até cerca de 7).
export function bestMatch(truth, labels) {
  const truthIds = [...new Set(truth)];
  const foundIds = [...new Set(labels.filter(l => l !== -1))];
  const size = Math.max(truthIds.length, foundIds.length);
  const slots = Array.from({ length: size }, (_, i) => (i < foundIds.length ? foundIds[i] : null));
  const counts = new Map();
  truth.forEach((t, i) => counts.set(`${t}|${labels[i]}`, (counts.get(`${t}|${labels[i]}`) || 0) + 1));
  let best = { agreement: -1, mapping: new Map() };
  for (const order of permutations(slots)) {
    const agreement = truthIds.reduce((sum, t, i) => sum + (counts.get(`${t}|${order[i]}`) || 0), 0);
    if (agreement > best.agreement) {
      const mapping = new Map();
      truthIds.forEach((t, i) => order[i] !== null && mapping.set(order[i], t));
      best = { agreement, mapping };
    }
  }
  return {
    agreement: best.agreement,
    mismatched: truth.length - best.agreement,
    isMismatch: truth.map((t, i) => best.mapping.get(labels[i]) !== t)
  };
}
