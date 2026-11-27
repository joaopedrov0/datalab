// Dados próprios do capítulo: 12 recibos escritos à mão e dois geradores sintéticos.

import { generateReceipts } from "../../../../engine/associationRules.js";

export const ITEM_NAMES = {
  cafe: "Café", leite: "Leite", manteiga: "Manteiga", pao: "Pão", suco: "Suco",
  acucar: "Açúcar", filtro: "Filtro de papel", biscoito: "Biscoito", arroz: "Arroz", feijao: "Feijão",
  macarrao: "Macarrão", molho: "Molho", queijo: "Queijo curado", geleia: "Geleia artesanal"
};

export const nameOf = id => ITEM_NAMES[id] || id;
export const namesOf = ids => ids.map(nameOf).join(" + ");

export const ITEMS = ["cafe", "leite", "manteiga", "pao", "suco"];

// Mercadinho de bairro. As contagens foram escolhidas para o Apriori ter, com mínimo de
// 3 recibos, um candidato podado, um contado e rejeitado e um trio frequente.
export const RECEIPTS = [
  ["cafe", "manteiga", "pao"],
  ["cafe", "manteiga", "pao"],
  ["leite", "pao"],
  ["cafe", "leite"],
  ["cafe", "manteiga", "pao"],
  ["cafe", "leite", "pao"],
  ["manteiga", "pao"],
  ["leite", "manteiga", "suco"],
  ["leite", "manteiga", "pao"],
  ["leite", "pao"],
  ["cafe", "leite"],
  ["pao", "suco"]
];

// Base maior, para os limiares. Há três ligações plantadas; a de queijo e geleia é rara.
export const STORE_PRODUCTS = [
  { id: "pao", rate: 0.7 },
  { id: "leite", rate: 0.4 },
  { id: "cafe", rate: 0.25 },
  { id: "acucar", rate: 0.12 },
  { id: "filtro", rate: 0.05 },
  { id: "arroz", rate: 0.2 },
  { id: "feijao", rate: 0.15 },
  { id: "macarrao", rate: 0.15 },
  { id: "molho", rate: 0.08 },
  { id: "biscoito", rate: 0.22 },
  { id: "queijo", rate: 0.025 },
  { id: "geleia", rate: 0.008 }
];

export const STORE_LINKS = [
  { from: "cafe", to: "filtro", probability: 0.3 },
  { from: "macarrao", to: "molho", probability: 0.5 },
  { from: "queijo", to: "geleia", probability: 0.7 }
];

export const STORE_SEED = 2024;
export const STORE_SIZE = 2000;

export const storeReceipts = (seed = STORE_SEED, count = STORE_SIZE) =>
  generateReceipts({ count, products: STORE_PRODUCTS, links: STORE_LINKS, seed });

// Base para o experimento do acaso: dez produtos independentes e uma única ligação real.
export const CHANCE_PRODUCTS = [
  "pao", "leite", "cafe", "acucar", "arroz", "feijao", "macarrao", "molho", "biscoito", "suco"
].map((id, i) => ({ id, rate: [0.3, 0.25, 0.2, 0.12, 0.15, 0.12, 0.14, 0.08, 0.16, 0.1][i] }));

export const CHANCE_LINK = { from: "macarrao", to: "molho", probability: 0.45 };
export const CHANCE_SIZES = [80, 400, 4000];
export const CHANCE_SEEDS = [5, 12, 23, 41, 77];

export const chanceReceipts = (count, seed) =>
  generateReceipts({ count, products: CHANCE_PRODUCTS, links: [CHANCE_LINK], seed });

// A segunda amostra usa outra semente, independente da primeira.
export const freshSeed = seed => seed + 100003;
