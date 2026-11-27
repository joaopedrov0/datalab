import test from "node:test";
import assert from "node:assert/strict";

import * as rf from "../src/engine/randomForest.js";
import { generatePresetDataset } from "../src/engine/decisionTree.js";
import { generateSineDataset, trainRegressionTree, predictRegression } from "../src/engine/regressionTree.js";
import { randomForestSpec } from "../src/modules/chapter/chapters/random-forest/index.js";
import { BASIC_EXERCISES, COMPARISON_EXERCISES, DELIVERY_RESULTS } from "../src/modules/chapter/chapters/random-forest/exercises.js";
import { THEORY_HTML } from "../src/modules/chapter/chapters/random-forest/theory.js";
import { boundaryData } from "../src/modules/chapter/chapters/random-forest/stations/boundary.js";
import { votingModel } from "../src/modules/chapter/chapters/random-forest/stations/voting.js";
import { countModel, COUNT_SEEDS, COUNT_TREES } from "../src/modules/chapter/chapters/random-forest/stations/treeCount.js";
import { oobModel } from "../src/modules/chapter/chapters/random-forest/stations/oob.js";
import { importanceModel, IMPORTANCE_SEEDS } from "../src/modules/chapter/chapters/random-forest/stations/importance.js";
import { evaluateSettings, DEFAULTS, pythonCall, jobsText } from "../src/modules/chapter/chapters/random-forest/stations/hyperparams.js";
import { irisModel, IRIS_ROWS, IRIS_SPLITS } from "../src/modules/chapter/chapters/random-forest/stations/iris.js";
import { featureForest } from "../src/modules/chapter/chapters/random-forest/stations/featureSampling.js";

const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
const average = values => values.reduce((a, b) => a + b, 0) / values.length;
const pct = value => Number((value * 100).toFixed(1));
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);
const toSamples = points => points.map(p => ({ v: [p.x, p.y], label: p.label }));

test("Motor: bootstrap", () => {
  const { indices, counts } = rf.bootstrapSample(50, rf.makeRng(3));
  assert.equal(indices.length, 50);
  assert.equal(counts.reduce((a, b) => a + b), 50);
  near(rf.expectedUniqueFraction(5), 1 - 0.8 ** 5);
  near(rf.expectedUniqueFraction(1e6), 1 - Math.exp(-1), 1e-5);
  near(rf.simulateUniqueFraction(100), rf.expectedUniqueFraction(100), 0.01);
});

test("Motor: impureza, árvore e sorteio de atributos", async t => {
  near(rf.impurityOfCounts([2, 2]), 0.5);
  near(rf.impurityOfCounts([2, 2], "entropy"), 1);
  near(rf.impurityOfCounts([1, 1, 1]), 2 / 3);
  assert.equal(rf.resolveMaxFeatures("sqrt", 6), 2);
  assert.equal(rf.resolveMaxFeatures("sqrt", 16), 4);
  assert.equal(rf.resolveMaxFeatures("all", 6), 6);
  const { train } = rf.generatePumps({ seed: 2 });

  await t.test("sem limites, separa o treino e examina só os sorteados quando eles permitem corte", () => {
    const tree = rf.trainTree(train, { maxFeatures: 2, rng: rf.makeRng(5) });
    assert.equal(rf.treeAccuracy(tree, train), 1);
    (function visit(node) {
      if (node.isLeaf) return;
      assert.ok(node.tried.length >= 2);
      assert.ok(node.tried.includes(node.feature));
      visit(node.left);
      visit(node.right);
    })(tree);
  });

  await t.test("continua procurando se o sorteado é constante", () => {
    const samples = [0, 1, 2, 3].map(i => ({ v: [7, i], label: i < 2 ? 0 : 1 }));
    for (let seed = 1; seed <= 10; seed++) {
      assert.equal(rf.trainTree(samples, { maxFeatures: 1, rng: rf.makeRng(seed) }).feature, 1);
    }
  });

  await t.test("respeita os limites de pré-poda", () => {
    const tree = rf.trainTree(train, { maxDepth: 3, minSamplesLeaf: 7, minSamplesSplit: 20 });
    (function visit(node) {
      assert.ok(node.depth <= 3 && node.n >= 7);
      if (node.isLeaf) return;
      assert.ok(node.n >= 20);
      visit(node.left);
      visit(node.right);
    })(tree);
  });
});

test("Motor: floresta determinística, prefixo estável e curvas coerentes", () => {
  const { train, test: held } = rf.generatePumps({ seed: 4 });
  const big = rf.trainForest(train, { nTrees: 12, seed: 4 });
  const small = rf.trainForest(train, { nTrees: 5, seed: 4 });
  assert.deepEqual(big.trees.slice(0, 5), small.trees);
  assert.deepEqual(rf.trainForest(train, { nTrees: 5, seed: 4 }), small);
  near(rf.accuracyCurve(big, held)[4], rf.forestAccuracy(small, held));
  near(rf.oobCurve(big, train)[11], rf.oobScore(big, train).accuracy);
  const votes = rf.forestVotes(big, held[0].v);
  assert.equal(votes[0] + votes[1], 12);
  const row = rf.oobForRow(big, train, 3);
  assert.ok(row.trees.every(({ tree }) => big.inBag[tree][3] === 0));
  assert.equal(row.trees.length, big.inBag.filter(counts => counts[3] === 0).length);
  assert.equal(rf.accuracyScore([0, 1, 2, 2], [0, 1, 1, 2]), 0.75);
  assert.deepEqual(rf.confusionMatrix([0, 1, 2, 2], [0, 1, 1, 2], 3), [[1, 0, 0], [0, 1, 0], [0, 1, 1]]);
  assert.equal(rf.parallelRounds(100, 8), 13);
});

test("Sabedoria das multidões: o que o texto afirma", () => {
  let beatsAll = 0;
  let inside = 0;
  let insideWithBias = 0;
  let majorityOutside = 0;
  for (let seed = 1; seed <= 2000; seed++) {
    const guesses = rf.crowdGuesses({ seed });
    const s = rf.crowdSummary(guesses);
    assert.ok((s.mean - 730) ** 2 <= s.meanSquaredIndividualError + 1e-6);
    if (s.closerThanMean === 0) beatsAll++;
    if (s.meanInsideBand) inside++;
    if (s.outsideBand > 25) majorityOutside++;
    if (rf.crowdSummary(rf.crowdGuesses({ seed, bias: 150 })).meanInsideBand) insideWithBias++;
  }
  assert.equal(beatsAll, 260);
  assert.equal(insideWithBias, 99);
  assert.ok(inside > 1950 && majorityOutside > 1900);
  near(rf.crowdRmse(1e9, { bias: 150 }), 150, 1e-3);
  near(rf.crowdRmse(1e9, { rho: 0.5 }), 220 * Math.sqrt(0.5), 1e-3);
  near(rf.averageVariance(10, 0.3), 0.37);
});

test("Bombas: uma árvore contra a floresta em 30 sementes", () => {
  const result = rf.compareAcrossSeeds({ seeds: SEEDS, nTrees: 50 });
  assert.deepEqual([result.wins, result.ties, result.losses], [30, 0, 0]);
  assert.equal(pct(result.meanTree), 72);
  assert.equal(pct(result.meanForest), 80);
});

test("Regra em L sem ruído: a floresta nem sempre vence", () => {
  const result = rf.compareAcrossSeeds({
    seeds: SEEDS,
    nTrees: 50,
    data: seed => {
      const d = generatePresetDataset("credit", 0, seed);
      return { train: toSamples(d.train), test: toSamples(d.test) };
    },
    forestOptions: { maxFeatures: 1 }
  });
  assert.deepEqual([result.wins, result.ties, result.losses], [8, 15, 7]);
});

test("Sorteio de atributos: correlação, força individual e floresta em 30 sementes", () => {
  const runs = { sqrt: [], all: [] };
  for (const seed of SEEDS) {
    const { train, test: held } = rf.generatePumps({ seed });
    for (const maxFeatures of Object.keys(runs)) {
      const forest = rf.trainForest(train, { nTrees: 100, seed, maxFeatures });
      runs[maxFeatures].push({
        forest: rf.forestAccuracy(forest, held),
        single: average(forest.trees.map(tree => rf.treeAccuracy(tree, held))),
        disagreement: rf.treeDisagreement({ trees: forest.trees.slice(0, 30) }, held)
      });
    }
  }
  const mean = (key, field) => pct(average(runs[key].map(r => r[field])));
  assert.deepEqual([mean("sqrt", "single"), mean("all", "single")], [70.4, 71.5]);
  assert.deepEqual([mean("sqrt", "disagreement"), mean("all", "disagreement")], [29.8, 26.2]);
  assert.deepEqual([mean("sqrt", "forest"), mean("all", "forest")], [80.2, 79]);
  const count = compare => runs.sqrt.filter((r, i) => compare(r.forest - runs.all[i].forest)).length;
  assert.deepEqual([count(d => d > 1e-9), count(d => Math.abs(d) <= 1e-9), count(d => d < -1e-9)], [22, 4, 4]);

  const { train, test: held } = rf.generatePumps({ seed: 1 });
  const all = featureForest(train, held, "all");
  const sampled = featureForest(train, held, "sqrt");
  near(all.share[0] + all.share[1], 1, 1e-9);
  assert.ok(sampled.share[0] + sampled.share[1] < 0.75);
  assert.ok(sampled.disagreement > all.disagreement);
});

test("Número de árvores: patamar, oscilação, semente e OOB", () => {
  const sizes = [1, 10, 50, 100, 200];
  const sums = sizes.map(() => 0);
  const gaps = [];
  for (const seed of SEEDS) {
    const { train, test: held } = rf.generatePumps({ seed });
    const forest = rf.trainForest(train, { nTrees: 200, seed });
    const curve = rf.accuracyCurve(forest, held);
    sizes.forEach((k, i) => { sums[i] += curve[k - 1] / SEEDS.length; });
    gaps.push(Math.abs(rf.oobScore(forest, train).accuracy - curve[199]));
  }
  assert.deepEqual(sums.map(pct), [70.4, 77.8, 80, 80.2, 80.1]);
  assert.equal(pct(average(gaps)), 2.8);
  assert.equal(pct(Math.max(...gaps)), 11.2);

  // Em todas as sementes oferecidas no slide, a curva termina abaixo do pico.
  for (const seed of COUNT_SEEDS) {
    const model = countModel(seed);
    assert.equal(model.curve.length, COUNT_TREES);
    assert.ok(model.curve.at(-1) < model.best, `semente ${seed}`);
  }

  const { train, test: held } = rf.generatePumps({ seed: 1 });
  const range = k => {
    const values = SEEDS.map(seed => rf.forestAccuracy(rf.trainForest(train, { nTrees: k, seed }), held));
    return [Math.min(...values), Math.max(...values)];
  };
  const few = range(5);
  const many = range(200);
  near(few[0], 0.73, 1e-9);
  near(few[1], 0.8075, 1e-9);
  near(many[0], 0.8075, 1e-9);
  near(many[1], 0.82, 1e-9);
});

test("Voto majoritário e média das proporções", () => {
  for (const [leaf, expected] of [[1, 0], [10, 274]]) {
    let differences = 0;
    for (const seed of SEEDS) {
      const { train, test: held } = rf.generatePumps({ seed });
      const forest = rf.trainForest(train, { nTrees: 50, seed, minSamplesLeaf: leaf });
      differences += held.filter(s => rf.predictForest(forest, s.v, { voting: "hard" }) !== rf.predictForest(forest, s.v)).length;
    }
    assert.equal(differences, expected);
  }
  const pure = votingModel(1);
  assert.equal(pure.cases.differ, null);
  const mixed = votingModel(10);
  const sample = mixed.test[mixed.cases.differ];
  assert.notEqual(rf.predictForest(mixed.forest, sample.v, { voting: "hard" }), rf.predictForest(mixed.forest, sample.v));
});

test("Fronteiras: os três casos do slide têm ganho, empate e perda", () => {
  const difference = id => {
    const data = boundaryData(id);
    assert.equal(rf.treeAccuracy(data.single, data.train), 1);
    return rf.forestAccuracy(data.forest, data.test) - rf.treeAccuracy(data.single, data.test);
  };
  assert.ok(difference("a") > 0.05);
  near(difference("b"), 0);
  assert.ok(difference("c") < -0.02);
});

test("OOB das demonstrações", () => {
  const five = oobModel(5);
  assert.ok(five.score.covered < five.score.total);
  const hundred = oobModel(100);
  assert.equal(hundred.score.covered, 150);
  assert.ok(hundred.trainAccuracy > hundred.testAccuracy + 0.1);
  assert.ok(Math.abs(hundred.score.accuracy - hundred.testAccuracy) < 0.02);
});

test("Importância: impureza dá peso ao ruído, permutação quase nada", () => {
  for (const seed of IMPORTANCE_SEEDS) {
    const { impurity, permutation } = importanceModel(seed);
    near(impurity.reduce((a, b) => a + b), 1);
    assert.ok(impurity[4] > 0.08 && impurity[4] > 2 * impurity[5], `semente ${seed}`);
    assert.ok(Math.abs(impurity[4] - impurity[2]) < 0.06, `semente ${seed}`);
    assert.ok(Math.abs(permutation[4]) < 0.01 && Math.abs(permutation[5]) < 0.01, `semente ${seed}`);
    assert.ok(permutation[0] > 0.08 && permutation[1] > 0.08, `semente ${seed}`);
  }
});

test("Regressão: média das árvores", () => {
  for (const [noise, expectedWins] of [[0.3, 30], [0, 26]]) {
    let wins = 0;
    const trees = [];
    const forests = [];
    for (const seed of SEEDS) {
      const data = generateSineDataset({ noise, seed });
      const tree = trainRegressionTree(data.train, { maxDepth: Infinity });
      const forest = rf.trainRegressionForest(data.train, { nTrees: 50, seed });
      const a = rf.regressionScores(data.test, x => predictRegression(tree, x)).mse;
      const b = rf.regressionScores(data.test, x => rf.predictRegressionForest(forest, x)).mse;
      if (b < a) wins++;
      trees.push(a);
      forests.push(b);
    }
    assert.equal(wins, expectedWins);
    if (noise === 0.3) {
      near(average(trees), 0.189, 0.0006);
      near(average(forests), 0.141, 0.0006);
    }
  }
});

test("Hiperparâmetros", () => {
  const base = evaluateSettings(DEFAULTS);
  const restricted = evaluateSettings({ ...DEFAULTS, minSamplesLeaf: "25" });
  assert.deepEqual([pct(base.train), pct(restricted.train)], [100, 82]);
  near(base.test, 0.81);
  near(restricted.test, 0.815);
  assert.deepEqual(evaluateSettings({ ...DEFAULTS, jobs: "-1" }), base);
  assert.ok(evaluateSettings({ ...DEFAULTS, maxDepth: "2" }).depth <= 2);
  assert.match(pythonCall(DEFAULTS), /max_depth=None/);
  assert.match(pythonCall(DEFAULTS), /max_features="sqrt"/);
  assert.match(pythonCall({ ...DEFAULTS, maxFeatures: "1", jobs: "-1" }), /max_features=1,[\s\S]*n_jobs=-1/);
  assert.match(jobsText({ ...DEFAULTS, jobs: "-1" }), /13 rodada/);
});

test("Íris: amostra de 60 flores, códigos do load_iris", () => {
  assert.equal(IRIS_ROWS.length, 60);
  assert.deepEqual([0, 1, 2].map(c => IRIS_ROWS.filter(r => r.label === c).length), [20, 20, 20]);
  const results = IRIS_SPLITS.map(split => irisModel(split));
  assert.ok(results.every(r => r.test.length === 18 && r.matrix.flat().reduce((a, b) => a + b) === 18));
  assert.ok(new Set(results.map(r => r.testAccuracy)).size > 1);
});

test("Exercícios: respostas válidas e contas conferidas", () => {
  const all = [...BASIC_EXERCISES, ...COMPARISON_EXERCISES];
  for (const q of all) {
    assert.ok(Number.isInteger(q.answer) && q.options[q.answer] && q.explanation, q.prompt);
    assert.equal(new Set(q.options).size, q.options.length);
  }
  assert.ok(new Set(all.map(q => q.answer)).size === 4);
  assert.equal(((1 - rf.expectedUniqueFraction(5)) * 100).toFixed(1), "32.8");
  assert.equal(rf.resolveMaxFeatures("sqrt", 16), 4);
  near((0.55 + 0.55 + 0.05) / 3, 0.383, 0.001);
  assert.equal((120 + 135 + 150 + 175) / 4, 145);
  assert.equal(51 / 60, 0.85);
  assert.equal(DELIVERY_RESULTS.tree.train - DELIVERY_RESULTS.tree.test, 31);
  assert.equal(DELIVERY_RESULTS.forest.train - DELIVERY_RESULTS.forest.test, 16);
});

test("Teoria: notação e estrutura", () => {
  // Barra simples em template string vira caractere de controle ou desaparece.
  assert.ok(!/[\u0000-\u0008\u000b-\u001f]/.test(THEORY_HTML));
  const math = THEORY_HTML.replace(/<pre[\s\S]*?<\/pre>/g, "");
  const blocks = math.match(/\$\$[\s\S]*?\$\$/g);
  assert.ok(blocks.length >= 5);
  const inline = math.replace(/\$\$[\s\S]*?\$\$/g, "");
  assert.equal((inline.match(/\$/g) || []).length % 2, 0);
  for (const line of inline.split("\n")) assert.equal((line.match(/\$/g) || []).length % 2, 0, line);
  for (const tex of [...blocks, ...inline.match(/\$[^$\n]+\$/g)]) {
    const stripped = tex.replace(/\\[a-zA-Z]+|\\[^a-zA-Z]|\{[^{}]*\}/g, "");
    assert.ok(!/\b(frac|sum|sigma|rho|theta|mathbb|operatorname|left|right|hat|bar|max|text)\b/.test(stripped), tex);
  }
  const numbers = [...THEORY_HTML.matchAll(/<section id="sec-rf-[a-z]+"[\s\S]*?<h3[^>]*>(\d+)\./g)].map(m => Number(m[1]));
  assert.deepEqual(numbers, numbers.map((_, i) => i + 1));
});

// DOM falso no mesmo formato de tests/render.node.test.js.
function fakeElement() {
  const context = new Proxy({}, {
    get: (target, key) => (key in target ? target[key] : ["fillRect", "strokeRect", "clearRect", "beginPath", "closePath", "moveTo", "lineTo", "stroke", "fill", "arc", "fillText", "scale", "translate", "rotate", "save", "restore", "setLineDash"].includes(key) ? () => {} : key === "measureText" ? () => ({ width: 0 }) : undefined),
    set: (target, key, value) => { target[key] = value; return true; }
  });
  const listeners = {};
  return {
    innerHTML: "",
    textContent: "",
    className: "",
    style: {},
    listeners,
    getContext: () => context,
    querySelector: () => fakeElement(),
    querySelectorAll: () => [fakeElement()],
    addEventListener(type, fn) { listeners[type] = fn; },
    setAttribute() {},
    getAttribute: () => "",
    classList: { add() {}, remove() {}, toggle: () => false, contains: () => false }
  };
}

test("Composição: ids únicos, palcos e teste de fumaça", () => {
  const { stations, theory } = randomForestSpec();
  assert.ok(theory.length > 1000);
  const stageIds = stations.map(s => s.stage.match(/id="([a-z0-9-]+-stage)"/)?.[1]);
  assert.ok(stageIds.every(id => id?.startsWith("rf-")));
  assert.equal(new Set(stageIds).size, stations.length);
  assert.ok(stations.every(s => s.id.startsWith("demo-rf-")));
  const ids = stations.flatMap(s => [...`${s.intro}${s.stage}`.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(id => id.startsWith("rf-")), ids.filter(id => !id.startsWith("rf-")).join());

  const previous = globalThis.window;
  globalThis.window = { renderMathInElement() {} };
  try {
    for (const station of stations) {
      const render = station.setup(fakeElement(), {});
      render();
      render();
    }
  } finally {
    globalThis.window = previous;
  }
});

test("Interações: cliques mudam o estado e o desenho continua funcionando", () => {
  const { stations } = randomForestSpec();
  for (const station of stations.filter(s => !/quiz/.test(s.stage))) {
    // Cada seletor devolve sempre o mesmo elemento, para disparar os eventos registrados.
    const elements = new Map();
    const root = fakeElement();
    const get = selector => {
      if (!elements.has(selector)) {
        const element = fakeElement();
        const value = station.stage.match(new RegExp(`${selector.slice(1, -1)}="([^"]*)"`))?.[1];
        element.getAttribute = () => value ?? "";
        elements.set(selector, element);
      }
      return elements.get(selector);
    };
    root.querySelector = get;
    root.querySelectorAll = selector => [get(selector)];
    const render = station.setup(root, {});
    render();
    for (const element of [...elements.values()]) element.listeners.click?.();
    render();
    const written = [...elements.values()].map(e => `${e.innerHTML}${e.textContent}`).join("");
    assert.ok(written.length > 100, station.id);
    assert.ok(!/NaN|undefined|Infinity|\[object/.test(written), station.id);
  }
});
