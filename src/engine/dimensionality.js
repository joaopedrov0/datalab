// Concentração de distâncias em alta dimensão (sem DOM).

import { createSeededRng } from "./decisionTree.js";

// Distâncias de um ponto de consulta a "count" pontos uniformes no hipercubo [0,1]^dimensions.
export function randomDistances(dimensions, count = 500, seed = 5) {
  const rng = createSeededRng(seed + dimensions);
  const query = Array.from({ length: dimensions }, rng);
  return Array.from({ length: count }, () => {
    let sum = 0;
    for (let d = 0; d < dimensions; d++) sum += (rng() - query[d]) ** 2;
    return Math.sqrt(sum);
  });
}

export function distanceContrast(distances) {
  const nearest = Math.min(...distances);
  const farthest = Math.max(...distances);
  return { nearest, farthest, ratio: nearest / farthest };
}

export function histogram(values, bins = 30, max = 1) {
  const counts = new Array(bins).fill(0);
  values.forEach(v => counts[Math.min(bins - 1, Math.max(0, Math.floor((v / max) * bins)))]++);
  return counts;
}
