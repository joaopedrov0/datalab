// Pedidos sintéticos de uma loja e contagem de pares comprados juntos (sem DOM).

import { createSeededRng } from "./decisionTree.js";

// Frequência de base de cada produto quando comprado de forma independente.
export const PRODUCTS = [
  { id: "celular", name: "Celular", rate: 0.18 },
  { id: "capinha", name: "Capinha", rate: 0.07 },
  { id: "fone", name: "Fone", rate: 0.16 },
  { id: "carregador", name: "Carregador", rate: 0.14 },
  { id: "mouse", name: "Mouse", rate: 0.13 },
  { id: "teclado", name: "Teclado", rate: 0.1 },
  { id: "cabo", name: "Cabo USB", rate: 0.2 },
  { id: "pelicula", name: "Película", rate: 0.09 },
  { id: "suporte", name: "Suporte", rate: 0.06 },
  { id: "caixa", name: "Caixa de som", rate: 0.08 }
];

// Única relação plantada: quem leva celular tem chance extra de levar capinha.
export const PLANTED_PAIR = ["celular", "capinha"];
const PLANTED_PROBABILITY = 0.45;

export function generateOrders(count, seed = 11) {
  const rng = createSeededRng(seed);
  return Array.from({ length: count }, () => {
    const order = new Set(PRODUCTS.filter(p => rng() < p.rate).map(p => p.id));
    const follows = rng() < PLANTED_PROBABILITY;
    if (order.has(PLANTED_PAIR[0]) && follows) order.add(PLANTED_PAIR[1]);
    return order;
  });
}

export function countOrdersWith(orders, ...items) {
  return orders.filter(order => items.every(item => order.has(item))).length;
}

// "ratio" compara os pedidos com os dois itens ao esperado se um não dependesse do outro.
export function pairStats(orders, a, b) {
  const together = countOrdersWith(orders, a, b);
  const expected = (countOrdersWith(orders, a) * countOrdersWith(orders, b)) / (orders.length || 1);
  return { a, b, together, expected, ratio: expected ? together / expected : 0 };
}

export function minePairs(orders, { products = PRODUCTS, minTogether = 2 } = {}) {
  const results = [];
  for (let i = 0; i < products.length; i++) {
    for (let j = i + 1; j < products.length; j++) {
      const stats = pairStats(orders, products[i].id, products[j].id);
      if (stats.together >= minTogether) results.push(stats);
    }
  }
  return results.sort((x, y) => y.ratio - x.ratio || y.together - x.together);
}

export function isPlanted(pair) {
  return PLANTED_PAIR.includes(pair.a) && PLANTED_PAIR.includes(pair.b);
}
