import test from "node:test";
import assert from "node:assert/strict";

import {
  itemsetKey, supportCount, minCountFor, metricsFromCounts, ruleMetrics, combinations,
  joinCandidates, pruneCandidates, apriori, rulesFromItemset, generateRules, latticeStatus,
  searchSpace, generateReceipts
} from "../src/engine/associationRules.js";
import {
  ITEMS, RECEIPTS, STORE_PRODUCTS, STORE_SIZE, storeReceipts, CHANCE_SIZES, CHANCE_SEEDS, chanceReceipts, freshSeed
} from "../src/modules/chapter/chapters/association-rules/data.js";
import { BASE_RATE_PRESETS, JUICE, TOTAL, clampBoth } from "../src/modules/chapter/chapters/association-rules/stations/baseRate.js";
import { PRODUCT_STEPS, describeBig, describeTime } from "../src/modules/chapter/chapters/association-rules/stations/explosion.js";
import { APRIORI_THRESHOLDS, aprioriSteps } from "../src/modules/chapter/chapters/association-rules/stations/apriori.js";
import { LATTICE_THRESHOLDS } from "../src/modules/chapter/chapters/association-rules/stations/lattice.js";
import { SUPPORT_CHOICES, CONFIDENCE_CHOICES, MIN_LIFT } from "../src/modules/chapter/chapters/association-rules/stations/thresholds.js";
import { chanceRows, isPlantedPair } from "../src/modules/chapter/chapters/association-rules/stations/chance.js";
import { CALCULATIONS, EXERCISES } from "../src/modules/chapter/chapters/association-rules/exercises.js";
import { THEORY_HTML } from "../src/modules/chapter/chapters/association-rules/theory.js";
import { associationRulesSpec, renderAssociationRulesChapter } from "../src/modules/chapter/chapters/association-rules/index.js";

const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
const count = (...items) => supportCount(RECEIPTS, items);
const keys = entries => entries.map(e => itemsetKey(e.items)).sort();
const bruteFrequent = (transactions, items, minimum) => items
  .flatMap((_, i) => combinations(items, i + 1))
  .filter(set => supportCount(transactions, set) >= minimum)
  .map(set => ({ items: set }));

test("Medidas de uma regra", async t => {
  await t.test("contagens, suporte, confiança, lift e leverage", () => {
    const m = ruleMetrics(RECEIPTS, ["manteiga"], ["pao"]);
    assert.deepEqual([m.n, m.countA, m.countB, m.countBoth], [12, 6, 9, 5]);
    near(m.support, 5 / 12);
    near(m.confidence, 5 / 6);
    near(m.lift, 10 / 9);
    near(m.leverage, 5 / 12 - (6 / 12) * (9 / 12));
  });

  await t.test("o lift é simétrico em todos os pares; a confiança, nem sempre", () => {
    for (const [a, b] of combinations(ITEMS, 2)) {
      const ab = ruleMetrics(RECEIPTS, [a], [b]);
      const ba = ruleMetrics(RECEIPTS, [b], [a]);
      assert.equal(ab.lift, ba.lift);
      assert.equal(ab.support, ba.support);
    }
    near(ruleMetrics(RECEIPTS, ["pao"], ["manteiga"]).confidence, 5 / 9);
    // Grupos do mesmo tamanho dão confianças iguais.
    assert.equal(ruleMetrics(RECEIPTS, ["cafe"], ["manteiga"]).confidence, ruleMetrics(RECEIPTS, ["manteiga"], ["cafe"]).confidence);
  });

  await t.test("café e leite com pão têm confiança acima de 50% e lift abaixo de 1", () => {
    for (const item of ["cafe", "leite"]) {
      const m = ruleMetrics(RECEIPTS, [item], ["pao"]);
      assert.ok(m.confidence > 0.5 && m.lift < 1, item);
    }
  });

  await t.test("casos indefinidos viram null", () => {
    const m = metricsFromCounts({ n: 10, countA: 0, countB: 3, countBoth: 0 });
    assert.equal(m.confidence, null);
    assert.equal(m.lift, null);
  });

  await t.test("situações prontas de suco e pão", () => {
    const lifts = BASE_RATE_PRESETS.map(p => metricsFromCounts({ n: TOTAL, countA: JUICE, countB: p.bread, countBoth: p.both }));
    near(lifts[0].confidence, 0.75);
    near(lifts[0].lift, 0.9375);
    near(lifts[0].expectedBoth, 160);
    near(lifts[1].lift, 1);
    near(lifts[2].lift, 2.5);
    assert.equal(clampBoth(0, 950), 150);
    assert.equal(clampBoth(200, 150 + 50), 200);
  });
});

test("Apriori", async t => {
  await t.test("junção e poda", () => {
    const frequent = [["a", "b"], ["a", "c"], ["a", "d"], ["b", "c"]];
    const joined = joinCandidates(frequent);
    assert.deepEqual(joined, [["a", "b", "c"], ["a", "b", "d"], ["a", "c", "d"]]);
    assert.deepEqual(pruneCandidates(joined, frequent).kept, [["a", "b", "c"]]);
  });

  await t.test("o percurso descrito com mínimo de 3 recibos", () => {
    const result = apriori(RECEIPTS, { minCount: 3 });
    const [one, two, three] = result.levels;
    assert.deepEqual(one.candidates.filter(c => !c.frequent).map(c => c.items), [["suco"]]);
    assert.equal(count("suco"), 2);
    assert.equal(two.candidates.length, 6);
    assert.deepEqual(two.candidates.filter(c => !c.frequent).map(c => [c.items, c.count]), [[["leite", "manteiga"], 2]]);
    assert.equal(three.joined.length, 3);
    assert.deepEqual(three.pruned.map(p => [p.items, p.missing]), [[["cafe", "leite", "manteiga"], ["leite", "manteiga"]]]);
    assert.deepEqual(three.candidates.map(c => [c.items.join(), c.count, c.frequent]), [
      ["cafe,leite,pao", 1, false],
      ["cafe,manteiga,pao", 3, true]
    ]);
    assert.equal(result.counted, 13);
    assert.equal(result.frequent.length, 10);
    // Subconjuntos todos frequentes não garantem um conjunto frequente.
    assert.ok([["cafe", "leite"], ["cafe", "pao"], ["leite", "pao"]].every(s => result.counts.has(itemsetKey(s))));
    assert.ok(!result.counts.has(itemsetKey(["cafe", "leite", "pao"])));
  });

  await t.test("encontra exatamente o que a busca exaustiva encontra", () => {
    for (let minimum = 1; minimum <= 8; minimum++) {
      assert.deepEqual(keys(apriori(RECEIPTS, { minCount: minimum }).frequent), keys(bruteFrequent(RECEIPTS, ITEMS, minimum)), `mínimo ${minimum}`);
    }
    const products = ["a", "b", "c", "d", "e", "f", "g"].map(id => ({ id, rate: 0.35 }));
    for (let seed = 1; seed <= 25; seed++) {
      const receipts = generateReceipts({ count: 60, products, links: [{ from: "a", to: "b", probability: 0.6 }], seed });
      for (const minimum of [2, 6, 12]) {
        assert.deepEqual(keys(apriori(receipts, { minCount: minimum }).frequent), keys(bruteFrequent(receipts, products.map(p => p.id), minimum)), `${seed}/${minimum}`);
      }
    }
  });

  await t.test("não há limite fixo de tamanho e as contagens não são arredondadas", () => {
    const six = ["a", "b", "c", "d", "e", "f"];
    const result = apriori([six, six, ["a"]], { minSupport: 2 / 3 });
    assert.equal(result.frequent.length, 63);
    const rules = generateRules(result, { minConfidence: 1 });
    assert.ok(rules.some(r => r.antecedent.join() === "b" && r.consequent.join() === "a" && r.confidence === 1));
    assert.ok(rules.every(r => r.confidence <= 1));
  });

  await t.test("o mínimo relativo vira contagem sem erro de ponto flutuante", () => {
    assert.equal(minCountFor(0.25, 12), 3);
    assert.equal(minCountFor(0.07, 100), 7);
    assert.equal(minCountFor(0.26, 12), 4);
    assert.equal(minCountFor(0, 12), 1);
  });

  await t.test("passos da demonstração", () => {
    for (const minimum of APRIORI_THRESHOLDS) {
      const steps = aprioriSteps(apriori(RECEIPTS, { minCount: minimum }));
      assert.equal(steps.at(-1).type, "end");
      assert.equal(steps[0].type, "generate");
    }
  });
});

test("Propriedade anti-monotônica e reticulado", () => {
  const all = ITEMS.flatMap((_, i) => combinations(ITEMS, i + 1));
  for (const small of all) {
    for (const big of all) {
      if (small.every(item => big.includes(item))) assert.ok(supportCount(RECEIPTS, small) >= supportCount(RECEIPTS, big));
    }
  }
  for (const minimum of LATTICE_THRESHOLDS) {
    const nodes = latticeStatus(RECEIPTS, ITEMS, minimum);
    const result = apriori(RECEIPTS, { minCount: minimum });
    assert.equal(nodes.length, 31);
    assert.equal(nodes.filter(n => n.status !== "pruned").length, result.counted, `mínimo ${minimum}`);
    assert.deepEqual(keys(nodes.filter(n => n.status === "frequent")), keys(result.frequent));
  }
});

test("Geração de regras", async t => {
  const result = apriori(RECEIPTS, { minCount: 3 });

  await t.test("quantidades citadas", () => {
    assert.equal(rulesFromItemset(result, ["cafe", "manteiga", "pao"]).length, 6);
    assert.equal(generateRules(result, { minConfidence: 0 }).length, 16);
    assert.equal(generateRules(result, { minConfidence: 0.7 }).length, 3);
    assert.deepEqual(rulesFromItemset(result, ["leite", "manteiga"]), []);
  });

  await t.test("mover item para o consequente não aumenta a confiança", () => {
    const rules = rulesFromItemset(result, ["cafe", "manteiga", "pao"]);
    for (const big of rules) {
      for (const small of rules) {
        if (small.antecedent.every(i => big.antecedent.includes(i))) assert.ok(small.confidence <= big.confidence);
      }
    }
    const find = a => rules.find(r => r.antecedent.join() === a);
    near(find("cafe,manteiga").confidence, 1);
    near(find("cafe").confidence, 0.5);
  });
});

test("Explosão combinatória", () => {
  for (let d = 2; d <= 7; d++) {
    const items = Array.from({ length: d }, (_, i) => `i${i}`);
    const sets = items.flatMap((_, i) => combinations(items, i + 1));
    const rules = sets.reduce((total, set) => total + 2 ** set.length - 2, 0);
    assert.equal(searchSpace(d).itemsets, BigInt(sets.length));
    assert.equal(searchSpace(d).rules, BigInt(rules));
  }
  assert.deepEqual([searchSpace(6).itemsets, searchSpace(6).rules], [63n, 602n]);
  assert.deepEqual([searchSpace(10).itemsets, searchSpace(10).rules], [1023n, 57002n]);
  assert.equal(describeBig(searchSpace(100).itemsets), "≈ 1,27 × 10^30");
  assert.equal(describeTime(searchSpace(100).itemsets), "cerca de 4,0 × 10^13 anos");
  assert.ok(searchSpace(30).itemsets > 1000000000n);
  assert.ok(Math.log10(Number(searchSpace(PRODUCT_STEPS.at(-1)).rules)) < 48, "cabe na escala do gráfico");
});

test("Limiares na base maior", async t => {
  const base = storeReceipts();
  const mine = value => apriori(base, { minSupport: value });
  const rulesAt = (value, minLift = 0) => generateRules(mine(value), { minConfidence: 0.5, minLift });
  const has = (result, a, b) => result.counts.has(itemsetKey([a, b]));

  await t.test("números citados na teoria", () => {
    assert.equal(base.length, STORE_SIZE);
    assert.deepEqual([0.1, 0.05, 0.01].map(v => rulesAt(v).length), [6, 21, 112]);
    assert.deepEqual([0.1, 0.05].map(v => rulesAt(v, MIN_LIFT).length), [0, 6]);
    assert.deepEqual([0.1, 0.05, 0.01].map(v => mine(v).counted), [57, 70, 239]);
    assert.equal(rulesAt(0.01).filter(r => r.consequent.join() === "pao").length, 64);
    assert.equal(searchSpace(STORE_PRODUCTS.length).itemsets, 4095n);
    const share = supportCount(base, ["queijo", "geleia"]) / base.length;
    assert.ok(share > 0.02 && share < 0.025, String(share));
  });

  await t.test("o que se repete e o que depende do sorteio, em 40 sorteios", () => {
    let rareAtTwoPercent = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const receipts = storeReceipts(seed);
      const [ten, five, two, one] = [0.1, 0.05, 0.02, 0.01].map(v => apriori(receipts, { minSupport: v }));
      assert.equal(generateRules(ten, { minConfidence: 0.3, minLift: MIN_LIFT }).length, 0, `seed ${seed}`);
      assert.ok(has(five, "cafe", "filtro") && has(five, "macarrao", "molho"), `seed ${seed}`);
      assert.ok(!has(five, "queijo", "geleia"), `seed ${seed}`);
      assert.ok(has(one, "queijo", "geleia"), `seed ${seed}`);
      if (has(two, "queijo", "geleia")) rareAtTwoPercent++;
    }
    assert.equal(rareAtTwoPercent, 9);
  });

  await t.test("todas as opções do slide produzem resultado", () => {
    for (const support of SUPPORT_CHOICES) {
      const result = mine(support);
      for (const minConfidence of CONFIDENCE_CHOICES) assert.ok(Array.isArray(generateRules(result, { minConfidence })));
    }
  });
});

test("Coincidência: pares escolhidos pelo lift, medidos em amostra nova", () => {
  const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
  const expected = { 80: [2.18, 0.93], 400: [1.48, 1.0], 4000: [1.15, 1.0] };
  for (const size of CHANCE_SIZES) {
    const found = [], fresh = [];
    let present = 0, first = 0;
    for (let seed = 1; seed <= 200; seed++) {
      chanceRows(size, seed).forEach((row, i) => {
        if (isPlantedPair(row)) {
          present++;
          if (i === 0) first++;
        } else {
          found.push(row.lift);
          fresh.push(row.fresh.lift ?? 0);
        }
      });
    }
    near(mean(found), expected[size][0], 0.006);
    near(mean(fresh), expected[size][1], 0.006);
    if (size === 80) {
      assert.ok(present / 200 > 0.95);
      assert.ok(first / 200 > 0.7 && first / 200 < 0.8);
    } else {
      assert.equal(first, 200, `tamanho ${size}`);
    }
  }
  for (const size of CHANCE_SIZES) {
    for (const seed of CHANCE_SEEDS) {
      assert.equal(chanceRows(size, seed).length, 6);
      assert.notDeepEqual(chanceReceipts(size, seed), chanceReceipts(size, freshSeed(seed)));
    }
  }
});

test("Contas dos exercícios", () => {
  const sun = metricsFromCounts({ n: 250, countA: 50, countB: 80, countBoth: 12 });
  near(sun.support, 0.048);
  near(sun.confidence, 0.24);
  near(sun.lift, 0.75);
  near(sun.expectedBoth, 16);
  const sand = metricsFromCounts({ n: 400, countA: 100, countB: 240, countBoth: 75 });
  const food = metricsFromCounts({ n: 400, countA: 240, countB: 100, countBoth: 75 });
  near(sand.confidence, 0.75);
  near(food.confidence, 0.3125);
  near(sand.support, 0.1875);
  near(sand.lift, 1.25);
  near(food.lift, 1.25);
  near(0.72 / 0.8, 0.9);
  assert.equal(searchSpace(4).rules, 50n);
  const pairs = [["A", "B"], ["A", "C"], ["A", "D"], ["B", "C"]];
  assert.deepEqual(pruneCandidates(joinCandidates(pairs), pairs).kept, [["A", "B", "C"]]);
});

test("Composição, ids e exercícios do capítulo", () => {
  const { stations, theory } = associationRulesSpec();
  const stageIds = stations.map(s => s.stage.match(/id="([a-z0-9-]+-stage)"/)?.[1]);
  assert.ok(stageIds.every(id => id?.startsWith("assoc-")), stageIds.join());
  assert.equal(new Set(stations.map(s => s.id)).size, stations.length);
  assert.ok(stations.every(s => s.id.startsWith("demo-assoc-")));

  const ids = stations.flatMap(s => [...s.stage.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  assert.equal(new Set(ids).size, ids.length, "ids repetidos entre palcos");
  assert.ok(ids.every(id => id.startsWith("assoc-")), ids.join());

  for (const q of [...CALCULATIONS, ...EXERCISES]) {
    assert.ok(Number.isInteger(q.answer) && q.options[q.answer] && q.explanation, q.prompt);
    assert.equal(new Set(q.options).size, q.options.length, q.prompt);
  }
  assert.ok(new Set(EXERCISES.map(q => q.answer)).size >= 3);

  const sections = [...theory.matchAll(/<section id="(sec-assoc-[a-z-]+)"[^>]*><h3[^>]*>(\d+)\./g)];
  assert.deepEqual(sections.map(m => Number(m[2])), sections.map((_, i) => i + 1));
  assert.equal(sections.length, (theory.match(/<section /g) || []).length);
});

test("KaTeX da teoria: delimitadores pareados e sem escapes perdidos", () => {
  assert.equal((THEORY_HTML.match(/\$\$/g) || []).length % 2, 0);
  const inline = THEORY_HTML.replace(/\$\$[\s\S]*?\$\$/g, "");
  assert.equal((inline.match(/\$/g) || []).length % 2, 0);
  // Uma barra simples viraria caractere de controle (\t, \f, \b, \r, \v) ou sumiria.
  assert.doesNotMatch(THEORY_HTML, /[\t\f\b\r\v]/);
  const math = [...THEORY_HTML.matchAll(/\$\$([\s\S]*?)\$\$|\$([^$]+)\$/g)].map(m => m[1] || m[2]);
  for (const tex of math) {
    const bare = tex.replace(/\\[a-zA-Z]+/g, "").replace(/\\text\{[^}]*\}|\{[^}]*\}/g, "");
    assert.doesNotMatch(bare, /\b(operatorname|frac|cup|rightarrow|subseteq|sigma|times|ge|le|implies|setminus)\b/, tex);
    assert.doesNotMatch(tex, /<|>/, tex);
  }
});

test("Teste de fumaça: todas as estações desenham no DOM falso", () => {
  const element = () => {
    const node = {
      style: {}, innerHTML: "", textContent: "", className: "",
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      addEventListener(type, handler) { (node.handlers ||= []).push([type, handler]); },
      setAttribute() {}, getAttribute: () => "", appendChild() {},
      getContext: () => ({}),
      querySelector: () => element(),
      querySelectorAll: () => [element()]
    };
    return node;
  };
  const cache = new Map();
  const created = [];
  const root = {
    querySelector(selector) {
      if (!cache.has(selector)) cache.set(selector, element());
      return cache.get(selector);
    },
    querySelectorAll() {
      const node = element();
      created.push(node);
      return [node];
    }
  };
  globalThis.window ||= { renderMathInElement() {} };
  for (const station of associationRulesSpec().stations) {
    const render = station.setup(root, {});
    assert.doesNotThrow(() => { render(); render(); }, station.id);
  }
  // Aciona os controles com o valor vazio do DOM falso; o estado deve continuar válido.
  for (const node of [...cache.values(), ...created]) {
    for (const [type, handler] of node.handlers || []) {
      assert.doesNotThrow(() => handler({ target: { value: "3", checked: true } }), type);
    }
  }
  for (const [selector, node] of cache) {
    assert.doesNotMatch(`${node.innerHTML}${node.textContent}`, /NaN|Infinity|undefined|\bnull\b/, selector);
  }
  assert.equal(typeof renderAssociationRulesChapter, "function");
});
