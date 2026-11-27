import test from "node:test";
import assert from "node:assert/strict";

import {
  assignPoints, updateCentroids, inertiaOf, runKMeans, randomInit, plusPlusInit, kMeans, meanPoint,
  silhouetteValues, silhouetteScore, sweepK, dbscan, singleLinkage, bestMatch, distance, seededRng
} from "../src/engine/clustering.js";
import { stepData, initData, K_DATASETS, SHAPES } from "../src/modules/chapter/chapters/clustering/data.js";
import { STARTS, stepRun } from "../src/modules/chapter/chapters/clustering/stations/steps.js";
import { INIT_METHODS, SHOWN_SEEDS, singleStart, manyStarts, bestInertia, reachedBest } from "../src/modules/chapter/chapters/clustering/stations/init.js";
import { MAX_K, sweepDataset, bestSilhouetteK } from "../src/modules/chapter/chapters/clustering/stations/chooseK.js";
import { scaleResult } from "../src/modules/chapter/chapters/clustering/stations/scale.js";
import { OUTLIER_MIN, OUTLIER_MAX, OUTLIER_STEP, outlierResult, outlierReading } from "../src/modules/chapter/chapters/clustering/stations/outliers.js";
import { MIN_POINTS, METHODS, shapeResult } from "../src/modules/chapter/chapters/clustering/stations/shapes.js";
import { profileResult, level } from "../src/modules/chapter/chapters/clustering/stations/profiles.js";
import { CALC_DATA, CALCULATIONS, CONCEPTS } from "../src/modules/chapter/chapters/clustering/exercises.js";
import { THEORY_HTML } from "../src/modules/chapter/chapters/clustering/theory.js";
import { clusteringSpec, renderClusteringChapter } from "../src/modules/chapter/chapters/clustering/index.js";

const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
const range = (from, to) => Array.from({ length: to - from }, (_, i) => from + i);
const mismatches = (shape, seed, run) => {
  const { points, truth } = shape.build(seed);
  return bestMatch(truth, run(points, shape)).mismatched;
};

test("Motor: atribuir, atualizar e inércia", () => {
  const points = [[0, 0], [2, 0], [10, 0]];
  assert.deepEqual(assignPoints(points, [[0, 0], [10, 0]]), [0, 0, 1]);
  assert.deepEqual(assignPoints([[5, 0]], [[0, 0], [10, 0]]), [0], "empate vai para o menor índice");
  assert.deepEqual(updateCentroids(points, [0, 0, 1], [[0, 0], [10, 0]]), [[1, 0], [10, 0]]);
  assert.deepEqual(updateCentroids(points, [0, 0, 0], [[0, 0], [7, 7]])[1], [7, 7], "grupo vazio mantém o centroide");
  near(inertiaOf(points, [0, 0, 1], [[1, 0], [10, 0]]), 2);
  assert.deepEqual(meanPoint([[1], [2], [9]]), [4]);
});

test("Motor: determinismo e inicializações", () => {
  const { points } = stepData();
  assert.deepEqual(stepData(), stepData());
  assert.deepEqual(kMeans(points, 3), kMeans(points, 3));
  for (const init of [randomInit, plusPlusInit]) {
    const centers = init(points, 4, 5);
    assert.deepEqual(centers, init(points, 4, 5));
    assert.equal(new Set(centers.map(String)).size, 4);
    assert.ok(centers.every(c => points.some(p => String(p) === String(c))));
  }
  // Com só dois valores distintos, o k-means++ nunca repete um centro.
  const twoValues = [[0], [0], [0], [5]];
  for (const seed of range(1, 30)) assert.notEqual(...plusPlusInit(twoValues, 2, seed).map(String));
});

test("A inércia não sobe entre meios passos e o algoritmo converge", () => {
  const { points } = initData();
  for (const seed of range(1, 60)) {
    const result = runKMeans(points, randomInit(points, 5, seed));
    assert.ok(result.converged, `seed ${seed}`);
    const values = result.history.map(f => f.inertia).filter(v => v !== null);
    assert.ok(values.every((v, i) => i === 0 || v <= values[i - 1] + 1e-6), `seed ${seed}`);
    assert.deepEqual(assignPoints(points, result.centroids), result.labels);
    assert.deepEqual(updateCentroids(points, result.labels, result.centroids), result.centroids);
  }
  for (const k of [2, 3, 4]) {
    for (const start of STARTS) {
      const run = stepRun(k, start.id);
      assert.ok(run.converged && run.history.at(-1).phase === "converged");
    }
  }
});

test("Silhueta", () => {
  const points = [[0], [2], [10], [12]];
  const values = silhouetteValues(points, [0, 0, 1, 1]);
  near(values[0], (11 - 2) / 11);
  assert.equal(silhouetteValues(points, [0, 0, 0, 1])[3], 0);
  assert.equal(silhouetteScore(points, [0, 0, 0, 0]), null);
});

test("DBSCAN, ligação simples e correspondência de grupos", () => {
  const points = [[0], [1], [2], [10], [11], [12], [30]];
  assert.deepEqual(dbscan(points, { eps: 1.5, minPoints: 2 }), [0, 0, 0, 1, 1, 1, -1]);
  assert.deepEqual(singleLinkage(points, 3), [0, 0, 0, 1, 1, 1, 2]);
  assert.equal(bestMatch([0, 0, 1, 1], [1, 1, 0, 0]).mismatched, 0);
  assert.equal(bestMatch([0, 0, 1, 1], [0, -1, 1, 2]).mismatched, 2);
});

test("Partida: aleatória, k-means++ e várias partidas", () => {
  const [random, plus] = INIT_METHODS.map(([id]) => manyStarts(id));
  // Valores citados na teoria.
  assert.equal(random.hits, 85);
  assert.equal(plus.hits, 186);
  const { points } = initData();
  for (const base of [0, 200, 400, 1000]) {
    const hits = method => range(base + 1, base + 201).filter(s => reachedBest(singleStart(method, s).inertia)).length;
    const r = hits("random");
    const p = hits("k-means++");
    assert.ok(r >= 66 && r <= 91, `${base}: ${r}`);
    assert.ok(p >= 173 && p <= 186, `${base}: ${p}`);
  }
  // Os sorteios mostrados incluem falhas dos dois métodos: o k-means++ não garante.
  for (const [method] of INIT_METHODS) {
    assert.ok(range(1, SHOWN_SEEDS + 1).some(s => !reachedBest(singleStart(method, s).inertia)), method);
  }
  for (const seed of range(1, 21)) near(kMeans(points, 5, { init: "random", restarts: 10, seed }).inertia, bestInertia(), 1e-6);
});

test("Escolha de k: leituras do slide e ressalvas da teoria", () => {
  const separated = sweepDataset("separated").rows;
  const pairs = sweepDataset("pairs").rows;
  assert.equal(bestSilhouetteK(separated), 4);
  assert.equal(bestSilhouetteK(pairs), 2);
  const drop = (rows, k) => rows[k - 2].inertia - rows[k - 1].inertia;
  assert.ok(drop(separated, 4) > 20 * drop(separated, 5));
  assert.ok(drop(pairs, 4) > 5 * drop(pairs, 5));
  for (const dataset of K_DATASETS) {
    const { rows } = sweepDataset(dataset.id);
    assert.ok(rows.every((r, i) => i === 0 || r.inertia < rows[i - 1].inertia), dataset.id);
    assert.equal(rows[0].silhouette, null);
  }

  const uniformBest = new Set();
  for (const seed of range(100, 130)) {
    const [a, b, c] = K_DATASETS.map(d => sweepK(d.build(seed).points, MAX_K));
    assert.equal(bestSilhouetteK(a), 4, `separadas ${seed}`);
    assert.equal(bestSilhouetteK(b), 2, `pares ${seed}`);
    assert.ok(Math.max(...c.slice(1).map(r => r.silhouette)) < 0.48, `uniforme ${seed}`);
    uniformBest.add(bestSilhouetteK(c));
  }
  assert.ok(uniformBest.size > 1);
});

test("Escala: padronizar ajuda em uma base e atrapalha na outra", () => {
  assert.equal(scaleResult("frequency", true).mismatched, 0);
  assert.ok(scaleResult("frequency", false).mismatched > 25);
  assert.equal(scaleResult("spending", false).mismatched, 0);
  assert.ok(scaleResult("spending", true).mismatched > 30);
  for (const seed of range(100, 150)) {
    assert.ok(scaleResult("frequency", false, seed).mismatched > 25, `${seed}`);
    assert.equal(scaleResult("frequency", true, seed).mismatched, 0, `${seed}`);
    assert.ok(scaleResult("spending", false, seed).mismatched <= 4, `${seed}`);
    assert.ok(scaleResult("spending", true, seed).mismatched > 30, `${seed}`);
  }
});

test("Ponto avulso: arrasta o centroide e depois o captura", () => {
  const positions = range(0, (OUTLIER_MAX - OUTLIER_MIN) / OUTLIER_STEP + 1).map(i => OUTLIER_MIN + i * OUTLIER_STEP);
  const two = positions.map(x => ({ x, ...outlierResult(x, 2) }));
  const before = two.filter(r => !r.alone);
  const after = two.filter(r => r.alone);
  assert.ok(before.length > 5 && after.length > 0);
  assert.ok(before.every(r => r.mismatched === 0));
  const dragged = before.map(r => r.centroids[r.labels[r.outlier]][0]);
  assert.ok(dragged.every((v, i) => i === 0 || v > dragged[i - 1]));
  for (const r of after) {
    assert.equal(r.mismatched, 20);
    assert.equal(r.outlierDistance, 0);
    assert.notEqual(r.farthest, r.outlier);
    assert.match(outlierReading(r), /tomou um centroide/);
  }
  assert.notEqual(two[0].farthest, two[0].outlier, "perto das nuvens, ele não se destaca");
  assert.ok(before.slice(1).every(r => r.farthest === r.outlier));

  const three = positions.map(x => outlierResult(x, 3));
  assert.ok(three.some(r => !r.alone && r.mismatched > 0));
  assert.ok(three.some(r => r.alone && r.mismatched === 0));
  assert.ok(three.every(r => r.alone === (r.mismatched === 0)));
});

test("Formatos: comportamento da base exibida", () => {
  const miss = (shape, method) => shapeResult(shape, method).mismatched;
  assert.equal(miss("round", "kmeans"), 0);
  for (const id of ["long", "rings", "moons"]) {
    assert.ok(miss(id, "kmeans") > 40, id);
    assert.equal(miss(id, "single"), 0, id);
    assert.equal(miss(id, "dbscan"), 0, id);
  }
  for (const [method] of METHODS) assert.ok(miss("sizes", method) > 0, method);
  const moons = SHAPES.find(s => s.id === "moons").build();
  assert.equal(new Set(dbscan(moons.points, { eps: 9, minPoints: MIN_POINTS })).size, 1);
});

test("Formatos: estabilidade em 40 sorteios", () => {
  const shape = id => SHAPES.find(s => s.id === id);
  const km = (points, s) => kMeans(points, s.k).labels;
  const single = (points, s) => singleLinkage(points, s.k);
  const density = (points, s) => dbscan(points, { eps: s.eps, minPoints: MIN_POINTS });
  const seeds = range(100, 140);

  for (const seed of seeds) {
    assert.equal(mismatches(shape("round"), seed, km), 0);
    assert.ok(mismatches(shape("long"), seed, km) > 40);
    assert.ok(mismatches(shape("rings"), seed, km) > 40);
    assert.ok(mismatches(shape("moons"), seed, km) > 40);
    assert.equal(mismatches(shape("rings"), seed, single), 0);
    assert.equal(mismatches(shape("rings"), seed, density), 0);
    for (const run of [km, single, density]) assert.ok(mismatches(shape("sizes"), seed, run) > 0);
  }
  const moonSingle = seeds.map(s => mismatches(shape("moons"), s, single));
  const moonDensity = seeds.map(s => mismatches(shape("moons"), s, density));
  assert.equal(moonSingle.filter(v => v === 0).length, 35);
  assert.equal(moonDensity.filter(v => v === 0).length, 24);
  assert.equal(moonDensity.filter(v => v > 20).length, 16);
});

test("Perfis: três grupos legíveis e numeração sem ordem", () => {
  const first = profileResult(0);
  assert.equal(first.points.length, 95);
  assert.equal(bestMatch(first.truth, first.labels).mismatched, 0);
  const second = profileResult(1);
  assert.equal(bestMatch(first.labels, second.labels).mismatched, 0);
  assert.notDeepEqual(first.labels, second.labels);
  const shapes = first.groups.map(g => g.z.map(level).join()).sort();
  assert.equal(new Set(shapes).size, 3);
  assert.ok(first.groups.some(g => level(g.z[0]) === "bem acima" && level(g.z[1]) === "bem abaixo"));
  assert.ok(first.groups.some(g => level(g.z[1]) === "bem acima"));
  assert.ok(first.groups.some(g => level(g.z[2]) === "bem acima"));
});

test("Contas dos exercícios e da teoria", () => {
  const { plane, line } = CALC_DATA;
  const points = Object.values(plane.points);
  const labels = assignPoints(points, plane.centroids);
  assert.deepEqual(labels, [0, 0, 1, 1]);
  assert.deepEqual(updateCentroids(points, labels, plane.centroids), [[1.5, 2.5], [8, 3.5]]);

  const values = line.values.map(v => [v]);
  const result = runKMeans(values, line.centroids.map(v => [v]));
  assert.deepEqual(result.history[1].labels, [0, 1, 1, 1, 1]);
  near(result.history[2].centroids[1][0], 8.75);
  assert.deepEqual(result.labels, [0, 0, 0, 1, 1]);
  near(result.centroids[0][0], 11 / 3);
  near(result.centroids[1][0], 13);

  near(inertiaOf([[12], [14], [2], [4], [9]], [0, 0, 1, 1, 1], [[13], [5]]), 28);
  near((8 - 6) / Math.max(6, 8), 0.25);
  near(distance([3000, 0], [3000, 4]), 4);
  near(distance([3000, 0], [3050, 0]), 50);
  near(distance([3, 0], [3.05, 0]), 0.05);
  near(inertiaOf([[1], [2], [9]], [0, 0, 0], [[4]]), 38);
  near(inertiaOf([[1], [2], [9]], [0, 0, 0], [[2]]), 50);
});

test("Composição, ids e exercícios", () => {
  assert.equal(typeof renderClusteringChapter, "function");
  const { stations, theory } = clusteringSpec();
  const stageIds = stations.map(s => s.stage.match(/id="([a-z0-9-]+-stage)"/)?.[1]);
  assert.ok(stageIds.every(id => id?.startsWith("clu-")));
  assert.equal(new Set(stageIds).size, stations.length);
  const ids = [...stations.map(s => s.stage).join("").matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const all = [...ids, ...stations.map(s => s.id), ...[...theory.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])];
  assert.equal(new Set(all).size, all.length);
  assert.ok(all.every(id => /^(sec-)?clu-/.test(id)), all.join());
  for (const q of [...CALCULATIONS, ...CONCEPTS]) {
    assert.ok(q.answer >= 0 && q.options[q.answer] && q.explanation, q.prompt);
    assert.equal(new Set(q.options).size, q.options.length, q.prompt);
  }
  for (const set of [CALCULATIONS, CONCEPTS]) assert.ok(new Set(set.map(q => q.answer)).size >= 3);
});

test("Teoria: KaTeX íntegro e seções numeradas", () => {
  // Uma barra simples em template ou string viraria caractere de controle ou sumiria.
  assert.ok(!/[\u0000-\u0008\u000b-\u001f]/.test(THEORY_HTML));
  const formulas = [...THEORY_HTML.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)].map(m => m[1] ?? m[2]);
  assert.ok(formulas.length > 20);
  for (const tex of formulas) {
    assert.ok(!/(?<![\\a-zA-Z])(sum|frac|sqrt|mu|sigma|lVert|rVert|bar|max|ln|cdot)(?![a-zA-Z])/.test(tex), tex);
    assert.ok(!/<\/?[a-z]/.test(tex), tex);
  }
  const rest = THEORY_HTML.replace(/\$\$[\s\S]+?\$\$|\$[^$]+?\$/g, "");
  assert.ok(!rest.includes("$"), "há $ sem par");
  const titles = [...THEORY_HTML.matchAll(/<h3[^>]*>(\d+)\./g)].map(m => Number(m[1]));
  assert.deepEqual(titles, titles.map((_, i) => i + 1));
});

test("Fumaça: cada estação desenha em um DOM falso", () => {
  const element = () => ({
    innerHTML: "", textContent: "", className: "", style: {},
    classList: { add() {}, remove() {}, toggle: () => false, contains: () => false },
    querySelector: () => element(),
    querySelectorAll: () => [element()],
    addEventListener() {},
    setAttribute() {},
    getAttribute: () => ""
  });
  globalThis.window ??= { renderMathInElement() {} };
  for (const station of clusteringSpec().stations) {
    const render = station.setup(element(), {});
    assert.doesNotThrow(() => { render(); render(); }, station.id);
  }
});

test("Fumaça: botões mudam o estado sem quebrar o desenho", () => {
  for (const station of clusteringSpec().stations.slice(0, 7)) {
    const handlers = [];
    const outputs = new Map();
    const make = (attributes = {}) => ({
      innerHTML: "", textContent: "",
      addEventListener(type, handler) { handlers.push({ handler, attributes }); },
      setAttribute() {},
      getAttribute: name => attributes[name] ?? ""
    });
    const values = {
      "data-clu-step-k": "4", "data-clu-step-start": "b", "data-clu-init-method": "k-means++",
      "data-clu-k-data": "uniform", "data-clu-k-value": "1", "data-clu-scale-data": "spending",
      "data-clu-scale-std": "yes", "data-clu-out-k": "3", "data-clu-shape": "sizes",
      "data-clu-method": "dbscan", "data-clu-numbering": "2"
    };
    const root = {
      querySelector: selector => {
        if (!outputs.has(selector)) outputs.set(selector, make());
        return outputs.get(selector);
      },
      querySelectorAll: selector => {
        const name = selector.slice(1, -1);
        return [make({ [name]: values[name] })];
      }
    };
    const render = station.setup(root, {});
    render();
    for (const { handler } of [...handlers]) handler({ target: { value: "96" } });
    const drawn = [...outputs.values()].map(o => o.innerHTML).join("");
    assert.ok(drawn.includes("<svg"), station.id);
    assert.ok(!/NaN|undefined|Infinity/.test(drawn), station.id);
  }
});

test("Gerador de números: sementes diferentes dão sequências diferentes", () => {
  assert.notEqual(seededRng(1)(), seededRng(2)());
});
