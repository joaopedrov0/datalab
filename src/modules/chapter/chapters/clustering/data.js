// Dados sintéticos e determinísticos das demonstrações de agrupamento.

import { seededRng, gaussian } from "../../../../engine/clustering.js";

const round = (v, digits = 1) => Number(v.toFixed(digits));

// Nuvens gaussianas. specs: [{ x, y, sx, sy, n }]. "truth" é a nuvem que gerou cada ponto.
export function blobs(specs, seed) {
  const rng = seededRng(seed);
  const points = [];
  const truth = [];
  specs.forEach(({ x, y, sx, sy = sx, n }, group) => {
    for (let i = 0; i < n; i++) {
      points.push([round(x + gaussian(rng) * sx), round(y + gaussian(rng) * sy)]);
      truth.push(group);
    }
  });
  return { points, truth };
}

export function stepData() {
  return blobs([{ x: 28, y: 32, sx: 9, n: 20 }, { x: 70, y: 34, sx: 9, n: 20 }, { x: 50, y: 74, sx: 9, n: 20 }], 7);
}

export function initData() {
  return blobs([
    { x: 18, y: 22, sx: 4.5, n: 24 }, { x: 82, y: 20, sx: 4.5, n: 24 }, { x: 50, y: 50, sx: 4.5, n: 24 },
    { x: 20, y: 80, sx: 4.5, n: 24 }, { x: 80, y: 78, sx: 4.5, n: 24 }
  ], 11);
}

export function uniformData(n, seed) {
  const rng = seededRng(seed);
  const points = Array.from({ length: n }, () => [round(8 + rng() * 84), round(8 + rng() * 84)]);
  return { points, truth: points.map(() => 0) };
}

export const K_DATASETS = [
  {
    id: "separated",
    label: "Quatro nuvens separadas",
    build: (seed = 3) => blobs([
      { x: 22, y: 24, sx: 5.5, n: 30 }, { x: 78, y: 24, sx: 5.5, n: 30 },
      { x: 22, y: 76, sx: 5.5, n: 30 }, { x: 78, y: 76, sx: 5.5, n: 30 }
    ], seed)
  },
  {
    id: "pairs",
    label: "Dois pares de nuvens",
    build: (seed = 5) => blobs([
      { x: 20, y: 38, sx: 5, n: 30 }, { x: 20, y: 64, sx: 5, n: 30 },
      { x: 80, y: 38, sx: 5, n: 30 }, { x: 80, y: 64, sx: 5, n: 30 }
    ], seed)
  },
  { id: "uniform", label: "Sem grupos (uniforme)", build: (seed = 9) => uniformData(120, seed) }
];

// Clientes fictícios: [gasto anual em reais, compras por mês].
// "frequency": os perfis diferem na frequência; o gasto varia igualmente nos dois.
export function frequencyCustomers(seed = 4) {
  return blobs([{ x: 3000, y: 3, sx: 800, sy: 0.8, n: 40 }, { x: 3200, y: 10, sx: 800, sy: 0.8, n: 40 }], seed);
}

// "spending": os perfis procurados diferem no gasto. A nota de uma pesquisa se divide em
// dois patamares que não têm relação com esses perfis.
export function spendingCustomers(seed = 4) {
  const rng = seededRng(seed + 500);
  const base = blobs([{ x: 2200, y: 0, sx: 500, sy: 0, n: 40 }, { x: 4600, y: 0, sx: 500, sy: 0, n: 40 }], seed);
  return {
    truth: base.truth,
    points: base.points.map((p, i) => [p[0], round((i % 2 ? 8.5 : 6.5) + gaussian(rng) * 0.2, 2)])
  };
}

export const SCALE_DATASETS = [
  { id: "frequency", label: "Perfis diferem na frequência", yLabel: "Compras por mês", build: frequencyCustomers },
  { id: "spending", label: "Perfis diferem no gasto", yLabel: "Nota na pesquisa", build: spendingCustomers }
];

export function outlierData() {
  return blobs([{ x: 12, y: 30, sx: 3, n: 20 }, { x: 32, y: 30, sx: 3, n: 20 }], 8);
}

// Formatos de teste. "k" é o número de grupos gerados; eps e minPoints são do DBSCAN.
function rings(seed) {
  const rng = seededRng(seed);
  const points = [];
  const truth = [];
  [[12, 60], [38, 160]].forEach(([radius, n], group) => {
    for (let i = 0; i < n; i++) {
      const angle = ((i + rng() * 0.5) / n) * Math.PI * 2;
      const r = radius + gaussian(rng) * 1.2;
      points.push([round(50 + Math.cos(angle) * r), round(50 + Math.sin(angle) * r)]);
      truth.push(group);
    }
  });
  return { points, truth };
}

function stripes(seed) {
  const rng = seededRng(seed);
  const points = [];
  const truth = [];
  [40, 60].forEach((y, group) => {
    for (let i = 0; i < 80; i++) {
      points.push([round(12 + ((i + rng()) / 80) * 76), round(y + gaussian(rng) * 2.2)]);
      truth.push(group);
    }
  });
  return { points, truth };
}

function moons(seed) {
  const rng = seededRng(seed);
  const points = [];
  const truth = [];
  [0, 1].forEach(group => {
    for (let i = 0; i < 100; i++) {
      const angle = ((i + rng()) / 100) * Math.PI;
      const x = group ? 62 - Math.cos(angle) * 28 : 38 + Math.cos(angle) * 28;
      const y = group ? 58 - Math.sin(angle) * 28 : 42 + Math.sin(angle) * 28;
      points.push([round(x + gaussian(rng) * 1.8), round(y + gaussian(rng) * 1.8)]);
      truth.push(group);
    }
  });
  return { points, truth };
}

export const SHAPES = [
  { id: "round", label: "Nuvens redondas", k: 3, eps: 7, build: (seed = 2) => blobs([{ x: 22, y: 28, sx: 5, n: 50 }, { x: 76, y: 30, sx: 5, n: 50 }, { x: 50, y: 76, sx: 5, n: 50 }], seed) },
  { id: "long", label: "Faixas alongadas", k: 2, eps: 7, build: (seed = 2) => stripes(seed) },
  { id: "sizes", label: "Tamanhos desiguais", k: 2, eps: 7, build: (seed = 2) => blobs([{ x: 38, y: 50, sx: 13, n: 200 }, { x: 80, y: 50, sx: 3.5, n: 30 }], seed) },
  { id: "rings", label: "Anéis", k: 2, eps: 7, build: (seed = 2) => rings(seed) },
  { id: "moons", label: "Meias-luas", k: 2, eps: 7, build: (seed = 2) => moons(seed) }
];

// Clientes fictícios de uma loja: [visitas por mês, gasto médio por visita (reais), dias desde a última visita].
export const PROFILE_FEATURES = [
  { key: "visits", label: "Visitas por mês", digits: 1 },
  { key: "ticket", label: "Gasto por visita (reais)", digits: 0 },
  { key: "recency", label: "Dias sem voltar", digits: 0 }
];

export function profileData(seed = 6) {
  const rng = seededRng(seed);
  const specs = [
    { n: 40, mean: [8, 45, 6], sd: [1.4, 10, 3] },
    { n: 25, mean: [2, 220, 18], sd: [0.7, 35, 6] },
    { n: 30, mean: [1.4, 60, 75], sd: [0.5, 15, 14] }
  ];
  const points = [];
  const truth = [];
  specs.forEach(({ n, mean, sd }, group) => {
    for (let i = 0; i < n; i++) {
      points.push(mean.map((m, j) => round(Math.max(j === 1 ? 10 : 0.2, m + gaussian(rng) * sd[j]))));
      truth.push(group);
    }
  });
  return { points, truth };
}
