// Dados ilustrativos e descrições das tarefas de mineração (sem DOM).

import { createSeededRng } from "../../../../engine/decisionTree.js";

export const TASKS = [
  {
    id: "classification",
    name: "Classificação",
    supervision: "Supervisionada",
    question: "A qual categoria este registro pertence?",
    given: "Exemplos já rotulados e um registro novo sem rótulo.",
    returns: "Uma categoria para o registro novo.",
    example: "Marcar um e-mail como spam ou não spam."
  },
  {
    id: "regression",
    name: "Regressão",
    supervision: "Supervisionada",
    question: "Qual valor numérico esperar?",
    given: "Exemplos com um valor conhecido e um caso novo.",
    returns: "Um número estimado.",
    example: "Estimar o preço de um imóvel pela área."
  },
  {
    id: "clustering",
    name: "Agrupamento",
    supervision: "Não supervisionada",
    question: "Que grupos de registros parecidos existem?",
    given: "Registros sem nenhum rótulo.",
    returns: "Um grupo para cada registro. O significado de cada grupo é interpretado depois.",
    example: "Separar clientes por hábitos de compra."
  },
  {
    id: "association",
    name: "Regras de associação",
    supervision: "Não supervisionada",
    question: "O que costuma aparecer junto?",
    given: "Transações, cada uma com um conjunto de itens.",
    returns: "Regras do tipo \"quem leva A costuma levar B\", com medidas de força.",
    example: "Organizar a vitrine com produtos comprados juntos."
  },
  {
    id: "anomaly",
    name: "Detecção de anomalias",
    supervision: "Pode ser com ou sem rótulos",
    question: "O que foge do padrão?",
    given: "Muitos registros, em geral quase todos normais.",
    returns: "Os registros suspeitos, que ainda precisam de verificação.",
    example: "Sinalizar uma compra muito diferente do histórico do cartão."
  },
  {
    id: "reduction",
    name: "Redução de dimensionalidade",
    supervision: "Em geral não supervisionada",
    question: "Dá para descrever os dados com menos variáveis?",
    given: "Registros com várias variáveis, parte delas redundante.",
    returns: "Menos variáveis que preservam boa parte da informação.",
    example: "Resumir dezenas de sensores correlacionados em poucos eixos."
  }
];

export const BASKETS = [
  ["celular", "capinha"],
  ["celular", "capinha", "fone"],
  ["mouse", "teclado"],
  ["celular", "capinha", "cabo"],
  ["fone", "cabo"],
  ["celular", "película"]
];

const rngFor = seed => {
  const rng = createSeededRng(seed);
  return (center, spread) => center + (rng() - 0.5) * spread;
};

// Coordenadas no quadrado [0,1].
export function taskPoints(taskId) {
  const jitter = rngFor(taskId.length + 3);
  const blob = (cx, cy, n, group, spread = 0.22) =>
    Array.from({ length: n }, () => ({ x: jitter(cx, spread), y: jitter(cy, spread), group }));

  if (taskId === "classification") return [...blob(0.3, 0.35, 16, 0, 0.32), ...blob(0.7, 0.66, 16, 1, 0.32)];
  if (taskId === "regression") return Array.from({ length: 26 }, (_, i) => {
    const x = 0.08 + (i / 25) * 0.74;
    return { x, y: jitter(0.18 + 0.72 * x, 0.14), group: 0 };
  });
  if (taskId === "clustering") return [...blob(0.25, 0.28, 13, 0), ...blob(0.72, 0.3, 13, 1), ...blob(0.5, 0.75, 13, 2)];
  if (taskId === "anomaly") return [...blob(0.45, 0.45, 34, 0, 0.34), { x: 0.88, y: 0.86, group: 1 }, { x: 0.13, y: 0.84, group: 1 }];
  if (taskId === "reduction") return Array.from({ length: 24 }, (_, i) => {
    const x = 0.12 + (i / 23) * 0.76;
    return { x, y: jitter(0.2 + 0.6 * x, 0.16), group: 0 };
  });
  return [];
}

// Reta de mínimos quadrados y = slope * x + intercept.
export function fitLine(points) {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  const sxy = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const sxx = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}

// Primeiro componente principal em 2D, com a fração da variância que ele retém.
export function principalAxis(points) {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  points.forEach(p => {
    sxx += (p.x - mx) ** 2;
    syy += (p.y - my) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  });
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };
  const largest = (sxx + syy) / 2 + Math.hypot((sxx - syy) / 2, sxy);
  const project = p => {
    const t = (p.x - mx) * direction.x + (p.y - my) * direction.y;
    return { x: mx + t * direction.x, y: my + t * direction.y, t };
  };
  return { mean: { x: mx, y: my }, direction, project, explained: largest / (sxx + syy) };
}
