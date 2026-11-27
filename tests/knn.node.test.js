import test from "node:test";
import assert from "node:assert/strict";

import {
  minkowski, rankNeighbors, neighborWeights, classify, regress, fitMinMax, fitScaler, squaredShares,
  pipelineAccuracy, crossValidate, gridSearch, multiclassReport, makeCrescents, trainForest, predictForest
} from "../src/engine/knn.js";
import { TRAILS, TRAIL_KEYS, TRAIL_QUERY, ASSEMBLY, MEMBERS, MEMBER_KEYS, MEMBER_QUERY, IRIS_ROWS, PASSENGERS } from "../src/modules/chapter/chapters/knn/data.js";
import { DISTANCE_POINTS } from "../src/modules/chapter/chapters/knn/stations/distances.js";
import { assemblyData } from "../src/modules/chapter/chapters/knn/stations/regression.js";
import { scaleExperiment } from "../src/modules/chapter/chapters/knn/stations/scaling.js";
import { frontierData, frontierCurve, FRONTIER_SEEDS } from "../src/modules/chapter/chapters/knn/stations/frontier.js";
import { searchGrid, SHORT_KS, LONG_KS } from "../src/modules/chapter/chapters/knn/stations/validation.js";
import { irisRun, irisAverages, IRIS_SPLITS } from "../src/modules/chapter/chapters/knn/stations/iris.js";
import { compareAll, compareOnSplit } from "../src/modules/chapter/chapters/knn/stations/comparison.js";
import { noiseExperiment, bruteForceCost, NOISE_COUNTS } from "../src/modules/chapter/chapters/knn/stations/limits.js";
import { CALCULATIONS, EXERCISES, CUSTOMERS, NEW_CUSTOMER } from "../src/modules/chapter/chapters/knn/exercises.js";
import { THEORY_HTML } from "../src/modules/chapter/chapters/knn/theory.js";
import { knnSpec, renderKnnChapter } from "../src/modules/chapter/chapters/knn/index.js";

const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
const percent = (value, expected) => assert.equal((value * 100).toFixed(1), expected);
const XY = ["x", "y"];

test("Distâncias de Minkowski", () => {
  const a = { x: 0, y: 0 };
  const b = { x: 3, y: 4 };
  near(minkowski(a, b, XY, 1), 7);
  near(minkowski(a, b, XY, 2), 5);
  near(minkowski(a, b, XY, Infinity), 4);
  assert.ok(minkowski(a, b, XY, 40) - 4 < 0.01);
});

test("Pesos, empates e votação", async (t) => {
  await t.test("1/distância e o caso de distância zero", () => {
    assert.deepEqual(neighborWeights([{ distance: 2 }, { distance: 4 }], "distance"), [0.5, 0.25]);
    assert.deepEqual(neighborWeights([{ distance: 0 }, { distance: 4 }], "distance"), [1, 0]);
  });

  await t.test("empate nos votos escolhe a primeira classe em ordem alfabética", () => {
    const rows = [{ x: 1, label: "b" }, { x: -2, label: "a" }];
    const result = classify(rows, { x: 0 }, { keys: ["x"], k: 2 });
    assert.equal(result.voteTie, true);
    assert.equal(result.label, "a");
  });

  await t.test("empate na borda: a resposta muda com a ordem das linhas", () => {
    const rows = [{ x: -1, label: "a" }, { x: 1, label: "b" }];
    const first = classify(rows, { x: 0 }, { keys: ["x"], k: 1 });
    const second = classify([...rows].reverse(), { x: 0 }, { keys: ["x"], k: 1 });
    assert.ok(first.boundaryTie && second.boundaryTie);
    assert.notEqual(first.label, second.label);
  });
});

test("Trilhas: o que o texto afirma", () => {
  const predict = (k, p = 2, weights = "uniform") => classify(TRAILS, TRAIL_QUERY, { keys: TRAIL_KEYS, k, p, weights });
  assert.deepEqual([1, 3, 5, 7, 9].map(k => predict(k).label), ["Puxada", "Leve", "Puxada", "Puxada", "Leve"]);
  assert.equal(predict(9, 2, "distance").label, "Puxada");
  assert.equal(predict(3, 1).boundaryTie, true);
  assert.deepEqual(rankNeighbors(TRAILS, TRAIL_QUERY, TRAIL_KEYS, 1).slice(2, 4).map(n => n.row.name), ["T3", "T4"]);
  const t3 = TRAILS.find(row => row.name === "T3");
  near(minkowski(TRAIL_QUERY, t3, TRAIL_KEYS), Math.sqrt(1.6));
  near(minkowski(TRAIL_QUERY, t3, TRAIL_KEYS, 1), 1.6);
});

test("Demonstração das distâncias: o vizinho muda com p", () => {
  const { query, a, b } = DISTANCE_POINTS;
  const nearest = p => (minkowski(query, a, XY, p) <= minkowski(query, b, XY, p) ? "A" : "B");
  assert.deepEqual([1, 1.5, 2, 4, Infinity].map(nearest), ["B", "A", "A", "A", "A"]);
});

test("Regressão da montagem", () => {
  const at = (x, k, weights = "uniform", outlier = false) =>
    regress(assemblyData(outlier), { pieces: x }, { keys: ["pieces"], targetKey: "minutes", k, weights });
  assert.deepEqual(at(23.5, 3).neighbors.map(n => n.row.pieces), [21, 26, 30]);
  near(at(23.5, 3).value, 145 / 3);
  assert.equal(at(23.5, 3, "distance").value.toFixed(1), "46.6");
  assert.equal(at(23.5, 3, "uniform", true).value.toFixed(1), "77.7");
  assert.equal(at(23.5, 3, "distance", true).value.toFixed(1), "83.5");
  assert.equal(at(23.5, 1).boundaryTie, true);
  near(at(18, 3, "uniform", true).value, at(18, 3).value);
  near(at(6, 8).value, at(48, 8).value);
  near(at(26, 3, "distance").value, ASSEMBLY[4].minutes);
});

test("Escalas", async (t) => {
  await t.test("min-max e z-score ajustados no treino; valor novo pode sair de [0, 1]", () => {
    const scaler = fitMinMax([{ x: 10 }, { x: 20 }], ["x"]);
    near(scaler.transform({ x: 25 }).x, 1.5);
    near(fitScaler([{ x: 10 }, { x: 20 }], ["x"], "zscore").transform({ x: 25 }).x, 2);
  });

  await t.test("academia: o vizinho muda de D para C", () => {
    for (const [method, name, one, three] of [
      ["none", "D", "Plano guiado", "Plano livre"],
      ["minmax", "C", "Plano livre", "Plano livre"],
      ["zscore", "C", "Plano livre", "Plano livre"]
    ]) {
      const scaler = fitScaler(MEMBERS, MEMBER_KEYS, method);
      const rows = MEMBERS.map(scaler.transform);
      const query = scaler.transform(MEMBER_QUERY);
      const first = classify(rows, query, { keys: MEMBER_KEYS, k: 1 });
      assert.equal(first.neighbors[0].row.name, name, method);
      assert.equal(first.label, one, method);
      assert.equal(classify(rows, query, { keys: MEMBER_KEYS, k: 3 }).label, three, method);
    }
    for (const row of MEMBERS.filter(m => "AC".includes(m.name))) {
      assert.ok(squaredShares(row, MEMBER_QUERY, MEMBER_KEYS).age < 0.02);
    }
  });

  await t.test("dados sintéticos: a coluna multiplicada derruba o modelo sem escala", () => {
    const original = scaleExperiment(1);
    const stretched = scaleExperiment(1000);
    percent(original.none, "91.0");
    percent(original.zscore, "91.0");
    percent(stretched.none, "78.2");
    percent(stretched.zscore, "91.0");
  });
});

test("K, treino e teste", async (t) => {
  await t.test("K = 1 (voto igual) e pesos por distância acertam todo o treino; K = 90 uniforme dá 50%", () => {
    for (const seed of FRONTIER_SEEDS) {
      const uniform = frontierCurve(seed, "uniform");
      assert.equal(uniform[0].train, 1, `seed ${seed}`);
      near(uniform.at(-1).train, 0.5);
      near(uniform.at(-1).test, 0.5);
      assert.ok(frontierCurve(seed, "distance").every(c => c.train === 1), `seed ${seed}`);
    }
    const { train } = frontierData(4);
    assert.equal(train.filter(r => r.label === 1).length, 45);
  });

  await t.test("médias de 30 sorteios citadas na teoria", () => {
    const totals = {};
    for (let seed = 1; seed <= 30; seed++) {
      frontierCurve(seed, "uniform").forEach(c => { totals[c.k] = (totals[c.k] || 0) + c.test / 30; });
    }
    percent(totals[1], "88.2");
    percent(totals[5], "91.0");
    percent(totals[31], "86.2");
    percent(totals[61], "82.8");
  });
});

test("Validação cruzada e busca em grade", async (t) => {
  await t.test("a escala é ajustada dentro de cada parte", () => {
    const rows = makeCrescents({ size: 40, seed: 2 });
    const result = crossValidate(rows, { keys: XY, k: 3 }, { folds: 5 });
    assert.equal(result.scores.length, 5);
    near(result.mean, result.scores.reduce((a, b) => a + b) / 5);
  });

  await t.test("empate na grade fica com a primeira combinação", () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ x: i < 10 ? i : i + 100, y: 0, label: i < 10 ? 0 : 1 }));
    const search = gridSearch(rows, { keys: XY }, { ks: [3, 1] }, { folds: 5 });
    assert.equal(search.ties, 2);
    assert.equal(search.best.k, 3);
  });

  await t.test("a escolha muda com n_splits e não muda ao ampliar a lista de K", () => {
    const expected = { 3: [9, "uniform"], 5: [13, "distance"], 10: [13, "distance"] };
    for (const [folds, [k, weights]] of Object.entries(expected)) {
      for (const ks of [SHORT_KS, LONG_KS]) {
        const search = searchGrid(Number(folds), ks);
        assert.deepEqual([search.best.k, search.best.weights, search.results.length], [k, weights, ks.length * 4]);
      }
    }
  });
});

test("Matriz de três classes e métricas", () => {
  const report = multiclassReport(["a", "a", "b", "c"], ["a", "b", "b", "b"], ["a", "b", "c"]);
  assert.deepEqual(report.matrix, [[1, 1, 0], [0, 1, 0], [0, 1, 0]]);
  near(report.perClass[1].precision, 1 / 3);
  near(report.perClass[1].recall, 1);
  near(report.perClass[2].f1, 0);
  near(report.accuracy, 0.5);
});

test("Amostra da Iris", () => {
  assert.equal(IRIS_ROWS.length, 60);
  for (const seed of IRIS_SPLITS) {
    const run = irisRun(seed, 5);
    assert.deepEqual([run.train.length, run.test.length], [45, 15]);
    assert.ok(irisRun(seed, 31).report.accuracy < run.report.accuracy - 0.15, `seed ${seed}`);
  }
  const averages = irisAverages();
  percent(averages.zscore, "95.6");
  percent(averages.none, "97.6");
});

test("KNN e floresta", async (t) => {
  await t.test("a floresta separa um conjunto trivial", () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ x: i, label: Number(i >= 10) }));
    const forest = trainForest(rows, { keys: ["x"], trees: 25 });
    assert.deepEqual([2, 17].map(x => predictForest(forest, { x })), [0, 1]);
  });

  await t.test("nenhum vence em todas as divisões", () => {
    assert.equal(PASSENGERS.length, 29);
    const all = compareAll();
    assert.deepEqual([all.knnWins, all.forestWins, all.draws], [15, 13, 12]);
    percent(all.knnMean, "67.5");
    percent(all.forestMean, "64.6");
    assert.equal(compareOnSplit(1).test.length, 7);
    assert.ok(all.runs[0].accuracy.knn > all.runs[0].accuracy.forest);
    assert.ok(all.runs[1].accuracy.forest > all.runs[1].accuracy.knn);
  });
});

test("Colunas irrelevantes e custo", () => {
  percent(noiseExperiment(0, 5).mean, "96.4");
  percent(noiseExperiment(32, 5).mean, "72.8");
  percent(noiseExperiment(32, 15).mean, "79.0");
  for (const k of [1, 5, 15]) {
    assert.ok(noiseExperiment(NOISE_COUNTS.at(-1), k).mean < noiseExperiment(0, k).mean - 0.1);
  }
  assert.deepEqual(bruteForceCost(1000, 4, 10), { distances: 10000, differences: 40000, storedValues: 4000 });
});

test("Contas dos exercícios da livraria", () => {
  const keys = ["events", "books"];
  const distances = p => Object.fromEntries(CUSTOMERS.map(c => [c.name, minkowski(c, NEW_CUSTOMER, keys, p)]));
  const euclid = distances(2);
  near(euclid.R, Math.sqrt(5));
  near(euclid.S, Math.sqrt(5));
  near(euclid.T, Math.sqrt(18));
  near(euclid.U, 3);
  assert.equal(classify(CUSTOMERS, NEW_CUSTOMER, { keys, k: 1 }).boundaryTie, true);
  const three = classify(CUSTOMERS, NEW_CUSTOMER, { keys, k: 3 });
  assert.deepEqual([three.label, three.votes["Não"], three.votes.Sim, three.boundaryTie], ["Não", 2, 1, false]);
  assert.deepEqual(distances(1), { R: 3, S: 3, T: 6, U: 3 });
});

test("Composição, ids e exercícios", () => {
  const { stations, theory } = knnSpec();
  const stageIds = stations.map(s => s.stage.match(/id="([a-z0-9-]+-stage)"/)?.[1]);
  assert.ok(stageIds.every(id => id?.startsWith("knn-")));
  assert.equal(new Set(stageIds).size, stations.length);
  assert.ok(stations.every(s => s.id.startsWith("demo-knn-")));
  const ids = [...stations.flatMap(s => [...s.stage.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])),
    ...stations.map(s => s.id), ...[...theory.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])];
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(id => /^(knn-|demo-knn-|sec-knn-)/.test(id)));
  for (const q of [...CALCULATIONS, ...EXERCISES]) {
    assert.ok(q.options[q.answer] && q.explanation, q.prompt);
  }
  assert.ok(new Set([...CALCULATIONS, ...EXERCISES].map(q => q.answer)).size === 4);
});

test("Teoria: KaTeX íntegro e seções em sequência", () => {
  // Uma barra simples em template string vira caractere de controle ou some.
  assert.ok(!/[\u0008\u000b\u000c\r\t]/.test(THEORY_HTML));
  const math = [...THEORY_HTML.replace(/<pre[\s\S]*?<\/pre>/g, "").matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)];
  const rest = THEORY_HTML.replace(/<pre[\s\S]*?<\/pre>/g, "").replace(/\$\$[\s\S]+?\$\$|\$[^$]+?\$/g, "");
  assert.ok(!rest.includes("$"), "há um $ sem par");
  for (const match of math) {
    const tex = match[1] ?? match[2];
    // Duas barras seguidas virariam quebra de linha no KaTeX.
    assert.ok(!tex.includes(String.fromCharCode(92, 92)), tex);
    assert.ok(!/<\/?[a-z]/.test(tex), tex);
    assert.ok(!/(^|[^\\a-zA-Z])(frac|sqrt|sum|mathbf|le|ge|approx|lvert|text|quad|mathbb|hat|mu|sigma|cdot)\b/.test(tex), tex);
  }
  const numbers = [...THEORY_HTML.matchAll(/<h3[^>]*>(\d+)\. /g)].map(m => Number(m[1]));
  assert.deepEqual(numbers, numbers.map((_, i) => i + 1));
});

// DOM falso, no mesmo molde de render.node.test.js.
class MockElement {
  constructor() {
    this.innerHTML = "";
    this.textContent = "";
    this.className = "";
    this.style = {};
    this.attributes = {};
    this.children = [];
    this.classList = { add() {}, remove() {}, toggle: () => false, contains: () => false };
  }
  getContext() {
    const noop = () => {};
    return Object.fromEntries(["fillRect", "strokeRect", "clearRect", "beginPath", "closePath", "moveTo", "lineTo", "stroke", "fill", "arc", "fillText", "scale", "translate", "rotate", "save", "restore", "setLineDash"]
      .map(name => [name, noop]).concat([["measureText", () => ({ width: 0 })]]));
  }
  querySelector() { return new MockElement(); }
  querySelectorAll() { return [new MockElement()]; }
  addEventListener() {}
  setAttribute(k, v) { this.attributes[k] = v; }
  getAttribute(k) { return this.attributes[k] || ""; }
  appendChild(child) { this.children.push(child); return child; }
  hasAttribute() { return false; }
  removeAttribute(k) { delete this.attributes[k]; }
  closest() { return null; }
  insertBefore(child) { this.children.push(child); return child; }
  prepend(child) { this.children.unshift(child); }
}

// Guarda os elementos por seletor e os ouvintes, para simular cliques.
class RecordingRoot extends MockElement {
  constructor() {
    super();
    this.nodes = new Map();
  }
  node(selector) {
    if (!this.nodes.has(selector)) {
      const element = new RecordingRoot();
      element.listeners = {};
      element.addEventListener = (type, fn) => { element.listeners[type] = fn; };
      this.nodes.set(selector, element);
    }
    return this.nodes.get(selector);
  }
  querySelector(selector) { return this.node(selector); }
  querySelectorAll(selector) { return [this.node(selector)]; }
}

globalThis.window = { location: {}, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }), renderMathInElement() {} };
globalThis.document = {
  documentElement: new MockElement(), body: new MockElement(),
  createElement: () => new MockElement(), getElementById: () => new MockElement(), addEventListener() {}
};

test("Fumaça: cada estação monta e redesenha sem erro", () => {
  for (const station of knnSpec().stations) {
    const render = station.setup(new MockElement(), {});
    assert.doesNotThrow(() => { render(); render(); }, station.id);
  }
});

test("Interações: cada opção das estações redesenha sem erro nem valores inválidos", () => {
  for (const station of knnSpec().stations.filter(s => !s.stage.includes("quiz-body"))) {
    const root = new RecordingRoot();
    const render = station.setup(root, {});
    render();
    const options = [...station.stage.matchAll(/data-(knn-[a-z]+)="([^"]+)"/g)];
    for (const [, name, value] of options) {
      const button = root.node(`[data-${name}]`);
      button.setAttribute(`data-${name}`, value);
      button.listeners.click();
    }
    for (const [, id] of station.stage.matchAll(/<button type="button" id="([^"]+)"/g)) {
      root.node(`#${id}`).listeners.click();
    }
    const html = [...root.nodes.values()].map(n => n.innerHTML).join("");
    assert.ok(html.length > 0, station.id);
    assert.ok(!/NaN|undefined|Infinity/.test(html), station.id);
  }
});

test("renderKnnChapter monta o capítulo inteiro no DOM falso", () => {
  const root = new MockElement();
  assert.doesNotThrow(() => renderKnnChapter(root, { title: "Mineração de Dados" }, { id: "teste-knn", number: "5", title: "KNN" }));
  assert.ok(root.innerHTML.includes("knn-vizinhos-stage"));
});
