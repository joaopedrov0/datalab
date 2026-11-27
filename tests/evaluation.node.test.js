import test from "node:test";
import assert from "node:assert/strict";

import {
  generateStudents, fitLine, lineMse, fitLinear, regressionMetrics, trainFeatureTree,
  compareDeliveryModels, runTripExperiment, generateScores, thresholdReport, cheapestThreshold, THRESHOLDS,
  rocCurve, areaUnderRoc, precisionRecallCurve, averagePrecision, generateCloud, crossValidate, repeatedEstimates,
  standardDeviation, selectionTrial, selectionStudy, temporalExperiment, median
} from "../src/engine/modelEvaluation.js";
import { trainRegressionTree, predictRegression } from "../src/engine/regressionTree.js";
import { evaluationSpec } from "../src/modules/chapter/chapters/evaluation/index.js";
import { THEORY_HTML } from "../src/modules/chapter/chapters/evaluation/theory.js";
import { CLASSIFICATION_EXERCISES, REGRESSION_EXERCISES } from "../src/modules/chapter/chapters/evaluation/exercises.js";
import { ALGORITHMS, LEARNING_GOALS, STUDENT_TABLE } from "../src/modules/chapter/chapters/evaluation/learningData.js";
import { WORKFLOW_STEPS, DATA_BLOCKS } from "../src/modules/chapter/chapters/evaluation/workflowData.js";
import { CV_DATA, CV_REPEATS } from "../src/modules/chapter/chapters/evaluation/stations/crossValidation.js";
import { START_TRIPS } from "../src/modules/chapter/chapters/evaluation/stations/trips.js";
import { PREVALENCES, COSTS } from "../src/modules/chapter/chapters/evaluation/stations/threshold.js";
import { START_TRIAL, STUDY_SIZE } from "../src/modules/chapter/chapters/evaluation/stations/selection.js";

const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
const fixed = (value, digits) => Number(value.toFixed(digits));
const seeds = Array.from({ length: 30 }, (_, i) => i + 1);

test("Regressão linear: mínimos quadrados", async t => {
  await t.test("a conta à mão da teoria", () => {
    const { w, b } = fitLine([{ x: 1, y: 3 }, { x: 2, y: 5 }, { x: 3, y: 6 }]);
    near(w, 1.5);
    near(b, 5 / 3);
  });

  await t.test("os números dos 16 alunos citados no texto", () => {
    const students = generateStudents();
    assert.equal(students.length, 16);
    const { w, b } = fitLine(students);
    assert.deepEqual([fixed(w, 2), fixed(b, 2), fixed(lineMse(students, w, b), 3)], [0.85, 2.23, 0.216]);
    assert.equal(fixed(regressionMetrics(students.map(p => p.y), students.map(p => w * p.x + b)).r2, 3), 0.936);
    for (const [dw, db] of [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]]) {
      assert.ok(lineMse(students, w + dw, b + db) > lineMse(students, w, b));
    }
  });

  await t.test("a versão com várias variáveis recupera um plano exato e concorda com a reta", () => {
    const rows = [[0, 0], [1, 0], [0, 1], [2, 3]].map(([a, c]) => ({ a, c, y: 4 + 2 * a - 3 * c }));
    fitLinear(rows, ["a", "c"], "y").coefficients.forEach((v, i) => near(v, [4, 2, -3][i], 1e-9));
    const students = generateStudents(9);
    const simple = fitLine(students);
    near(fitLinear(students, ["x"], "y").predict({ x: 3 }), simple.w * 3 + simple.b, 1e-8);
    assert.throws(() => fitLinear([{ a: 1, y: 1 }, { a: 1, y: 2 }], ["a"], "y"));
  });
});

test("Métricas de regressão", () => {
  const m = regressionMetrics([2, -2, 2, -2, 12], [0, 0, 0, 0, 0]);
  near(m.mae, 4);
  near(m.mse, 32);
  near(m.rmse, Math.sqrt(32));
  near(regressionMetrics([1, 2, 3], [2, 2, 2]).r2, 0);
  near(regressionMetrics([1, 2, 3], [1, 2, 3]).r2, 1);
  assert.ok(regressionMetrics([1, 2, 3], [3, 2, 1]).r2 < 0);
  assert.equal(regressionMetrics([5, 5], [5, 5]).r2, 1);
  assert.equal(regressionMetrics([5, 5], [4, 5]).r2, 0);
});

test("A árvore de vários atributos concorda com a árvore de um atributo", () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({ x: i, y: Math.sin(i / 5) * 10 + (i % 3) }));
  const many = trainFeatureTree(rows, { features: [{ key: "x", kind: "num" }], target: "y", maxDepth: 3, minSamplesLeaf: 3 });
  const one = trainRegressionTree(rows, { maxDepth: 3, minSamplesLeaf: 3 });
  for (const row of rows) near(many.predict(row), predictRegression(one, row.x), 1e-9);
  near(many.importances.x, 1);
});

test("Entregas: modelos contra estimativas simples", async t => {
  const table = accident => Object.fromEntries(compareDeliveryModels({ accident }).results.map(r => [r.id, [fixed(r.mae, 2), fixed(r.rmse, 2), fixed(r.r2, 3)]]));

  await t.test("a tabela da teoria", () => {
    assert.deepEqual(table(0), {
      media: [9.71, 11.52, -0.034], regra: [4.7, 5.91, 0.727], reta: [4.63, 5.82, 0.736],
      linear: [2.97, 3.83, 0.886], arvore: [3.62, 4.6, 0.835]
    });
  });

  await t.test("o teste é posterior ao treino e a regra usa a mediana do treino", () => {
    const { train, test: held, results } = compareDeliveryModels();
    assert.ok(Math.max(...train.map(r => r.mes)) < Math.min(...held.map(r => r.mes)));
    near(results.find(r => r.id === "regra").predictions[0], held[0].rota + median(train.map(r => r.preparo)));
  });

  await t.test("um único imprevisto altera um caso e pesa mais no RMSE", () => {
    const clean = compareDeliveryModels();
    const odd = compareDeliveryModels({ accident: 60 });
    assert.equal(clean.test.filter((r, i) => r.total !== odd.test[i].total).length, 1);
    assert.deepEqual(table(60).linear, [3.97, 8.73, 0.548]);
  });

  await t.test("em outras amostras a ordem entre reta e regra se inverte", () => {
    const wins = seeds.map(seed => {
      const r = Object.fromEntries(compareDeliveryModels({ seed }).results.map(x => [x.id, x.mae]));
      return r.regra < r.reta;
    });
    assert.ok(wins.includes(true) && wins.includes(false));
  });
});

test("Viagens: hiperparâmetros e atributos", async t => {
  const run = options => runTripExperiment({ ...START_TRIPS, ...options });
  const base = run({});

  await t.test("os números do texto", () => {
    assert.deepEqual([base.trainSize, base.testSize], [480, 120]);
    assert.deepEqual([Math.round(base.test.mae), fixed(base.test.r2, 3), Math.round(base.baseline.mae)], [287, 0.681, 677]);
    const deep = run({ maxDepth: 15, minSamplesLeaf: 1 });
    assert.deepEqual([Math.round(deep.train.mae), Math.round(deep.test.mae)], [159, 317]);
    assert.equal(Math.round(run({ featureKeys: ["orgao", "mes"] }).test.mae), 599);
    assert.equal(Math.round(run({ featureKeys: ["destino", "mes"] }).test.mae), 276);
    const season = run({ featureKeys: ["destino", "orgao", "mes", "alta"] });
    assert.deepEqual([Math.round(season.test.mae), fixed(season.test.r2, 3)], [263, 0.764]);
  });

  await t.test("o que o texto generaliza se mantém em 30 amostras", () => {
    let withoutOrganNotWorse = 0;
    for (const seed of seeds) {
      const full = run({ seed });
      assert.ok(run({ seed, featureKeys: ["destino", "orgao", "mes", "alta"] }).test.mae < full.test.mae, `alta ${seed}`);
      assert.ok(run({ seed, featureKeys: ["orgao", "mes"] }).test.mae > full.test.mae * 1.5, `destino ${seed}`);
      if (run({ seed, featureKeys: ["destino", "mes"] }).test.mae <= full.test.mae) withoutOrganNotWorse++;
    }
    assert.ok(withoutOrganNotWorse > 15 && withoutOrganNotWorse < 30, String(withoutOrganNotWorse));
  });
});

test("Limiar, prevalência e custos", async t => {
  const items = generateScores({ prevalence: 0.1 });
  const counts = (prevalence, threshold) => thresholdReport(generateScores({ prevalence }), threshold);

  await t.test("as matrizes citadas", () => {
    assert.deepEqual(thresholdReport(items, 0.5).counts, { tp: 91, fp: 74, fn: 9, tn: 826 });
    assert.deepEqual(thresholdReport(items, 0.8).counts, { tp: 45, fp: 5, fn: 55, tn: 895 });
    const high = thresholdReport(items, 0.8);
    assert.deepEqual([fixed(high.accuracy, 3), fixed(high.precision, 3), fixed(high.recall, 3)], [0.94, 0.9, 0.45]);
    const half = thresholdReport(items, 0.5);
    assert.deepEqual([fixed(half.accuracy, 3), fixed(half.precision, 3), fixed(half.recall, 3)], [0.917, 0.552, 0.91]);
  });

  await t.test("com 2% de positivos, o modelo tem menos acurácia que nunca alertar", () => {
    const rare = counts(0.02, 0.5);
    assert.deepEqual([fixed(rare.accuracy, 3), fixed(rare.precision, 3)], [0.917, 0.188]);
    assert.ok(rare.accuracy < 0.98);
  });

  await t.test("recall e falsos positivos nunca sobem com o limiar; a precisão pode cair", () => {
    let precisionFell = false;
    let previous = thresholdReport(items, THRESHOLDS[0]);
    for (const threshold of THRESHOLDS.slice(1)) {
      const current = thresholdReport(items, threshold);
      assert.ok(current.recall <= previous.recall && current.counts.fp <= previous.counts.fp);
      if (current.alerts && current.precision < previous.precision) precisionFell = true;
      previous = current;
    }
    assert.ok(precisionFell);
  });

  await t.test("o limiar de menor custo desce quando FN pesa e sobe quando FP pesa", () => {
    const [even, missed, alarm] = COSTS.map(c => cheapestThreshold(items, c).threshold);
    assert.ok(missed < even && even < alarm, [missed, even, alarm].join());
  });
});

test("ROC e precisão-recall", () => {
  const perfect = [{ label: 1, score: 0.9 }, { label: 1, score: 0.8 }, { label: 0, score: 0.2 }];
  near(areaUnderRoc(perfect), 1);
  near(averagePrecision(perfect), 1);
  near(areaUnderRoc([{ label: 1, score: 0.5 }, { label: 0, score: 0.5 }]), 0.5);

  const sample = generateScores({ count: 200, prevalence: 0.1 });
  const positives = sample.filter(i => i.label === 1);
  const negatives = sample.filter(i => i.label === 0);
  const pairs = positives.flatMap(p => negatives.map(n => (p.score > n.score ? 1 : p.score === n.score ? 0.5 : 0)));
  near(areaUnderRoc(sample), pairs.reduce((a, b) => a + b, 0) / pairs.length, 1e-9);
  assert.deepEqual([rocCurve(sample).at(-1).fpr, rocCurve(sample).at(-1).tpr, precisionRecallCurve(sample).at(-1).recall], [1, 1, 1]);

  const bases = PREVALENCES.map(prevalence => generateScores({ prevalence }));
  assert.deepEqual(bases.map(b => fixed(areaUnderRoc(b), 3)), [0.958, 0.969, 0.98]);
  assert.deepEqual(bases.map(b => fixed(averagePrecision(b), 3)), [0.955, 0.813, 0.556]);
});

test("Validação cruzada", async t => {
  const rows = generateCloud(CV_DATA.seed, CV_DATA.count);

  await t.test("cada linha é validada uma única vez", () => {
    const { splits } = crossValidate(rows, { folds: 5 });
    assert.equal(new Set(splits.flatMap(s => s.validation.map(r => r.id))).size, rows.length);
    assert.equal(splits.flatMap(s => s.validation).length, rows.length);
  });

  await t.test("os números citados", () => {
    const first = crossValidate(rows, { folds: 5, seed: 1, depth: 3 });
    assert.deepEqual([Math.min(...first.scores), Math.max(...first.scores), fixed(first.mean, 3)], [0.4375, 0.75, 0.575]);
    const many = repeatedEstimates(rows, { folds: 5, depth: 3, repeats: CV_REPEATS });
    assert.deepEqual([Math.min(...many.holdout), Math.max(...many.holdout)], [0.4375, 0.8125]);
    assert.deepEqual([Math.min(...many.crossValidation), Math.max(...many.crossValidation)], [0.4875, 0.675]);
  });

  await t.test("a validação cruzada oscila menos entre sorteios nas 270 combinações", () => {
    let narrower = 0;
    for (const seed of seeds) {
      const base = generateCloud(seed, CV_DATA.count);
      for (const folds of [3, 5, 10]) {
        for (const depth of [2, 3, 5]) {
          const e = repeatedEstimates(base, { folds, depth, repeats: CV_REPEATS });
          if (standardDeviation(e.crossValidation) < standardDeviation(e.holdout)) narrower++;
        }
      }
    }
    assert.equal(narrower, 270);
  });
});

test("Escolha de hiperparâmetro", () => {
  const study = selectionStudy(STUDY_SIZE);
  assert.deepEqual([fixed(study.byTest.reported, 3), fixed(study.byTest.future, 3)], [0.789, 0.734]);
  assert.deepEqual([fixed(study.byCv.reported, 3), fixed(study.byCv.future, 3)], [0.743, 0.728]);
  // O problema é o número relatado: o modelo escolhido pelo teste não saiu pior.
  assert.ok(study.byTest.future >= study.byCv.future);
  // Há amostras nas duas direções.
  assert.ok(study.byTest.overestimated < STUDY_SIZE);

  const shown = selectionTrial(START_TRIAL);
  assert.ok(shown.byTest.test - shown.byTest.future > 0.05);
  assert.equal(shown.byTest.test, Math.max(...shown.rows.map(r => r.test)));
  assert.equal(shown.byCv.cv, Math.max(...shown.rows.map(r => r.cv)));
});

test("Separação temporal", async t => {
  const maes = options => {
    const e = temporalExperiment(options);
    return [e.random.mae, e.temporal.mae, e.future.mae];
  };

  await t.test("os números citados", () => {
    assert.deepEqual(maes({}).map(v => fixed(v, 1)), [12.4, 19.7, 25.2]);
  });

  await t.test("as separações não têm vazamento de linhas e a temporal respeita a ordem", () => {
    const e = temporalExperiment();
    for (const run of [e.random, e.temporal, e.future]) {
      const trained = new Set(run.train.map(r => r.dia));
      assert.ok(run.test.every(r => !trained.has(r.dia)));
      assert.equal(run.test.length, 60);
    }
    assert.ok(Math.max(...e.temporal.train.map(r => r.dia)) < Math.min(...e.temporal.test.map(r => r.dia)));
  });

  await t.test("com tendência, em 30 amostras o sorteio fica abaixo do erro futuro", () => {
    const all = seeds.map(seed => maes({ seed, splitSeed: seed }));
    assert.ok(all.every(([random, , future]) => random < future));
    const average = i => all.reduce((sum, v) => sum + v[i], 0) / all.length;
    assert.deepEqual([0, 1, 2].map(i => fixed(average(i), 1)), [11.3, 21.3, 22.5]);
  });

  await t.test("sem tendência, ou com o modelo linear, as médias ficam próximas", () => {
    for (const options of [{ trend: 0 }, { model: "linear" }, { trend: 0, model: "linear" }]) {
      const all = seeds.map(seed => maes({ ...options, seed, splitSeed: seed }));
      const averages = [0, 1, 2].map(i => all.reduce((sum, v) => sum + v[i], 0) / all.length);
      assert.ok(Math.max(...averages) - Math.min(...averages) < 1, JSON.stringify(options));
    }
  });
});

test("Contas dos exercícios", () => {
  const p = 30 / 50, r = 30 / 40;
  near((2 * p * r) / (p + r), 2 / 3);
  assert.equal(median([18, 22, 25, 27, 90]) + 410, 435);
  near((18 + 22 + 25 + 27 + 90) / 5 + 410, 446.4);
  assert.equal(1.5 * 8 + 20, 32);
});

test("Conteúdo das primeiras estações", () => {
  assert.equal(ALGORITHMS.length, 13);
  for (const goal of LEARNING_GOALS) {
    assert.ok(ALGORITHMS.some(a => a.problems.includes(goal.problemId)), goal.id);
    assert.deepEqual(Object.keys(goal.roles), STUDENT_TABLE.columns.map(c => c.key));
  }
  const blocks = new Set(DATA_BLOCKS.map(b => b.id));
  for (const step of WORKFLOW_STEPS) assert.ok(Object.keys(step.uses).every(id => blocks.has(id)), step.title);
});

test("Composição: palcos e ids únicos", () => {
  const { stations, theory } = evaluationSpec();
  assert.equal(new Set(stations.map(s => s.id)).size, stations.length);
  assert.ok(stations.every(s => s.id.startsWith("demo-eval-")));
  const stageIds = stations.map(s => s.stage.trim().match(/^<div id="(eval-[a-z0-9-]+-stage)"/)?.[1]);
  assert.ok(stageIds.every(Boolean), JSON.stringify(stageIds));
  const ids = [...stations.map(s => s.stage + s.intro).join("").concat(theory).matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(id => id.startsWith("eval-") || id.startsWith("sec-eval-")), ids.join());
});

test("Exercícios com resposta válida e posição variada", () => {
  for (const list of [CLASSIFICATION_EXERCISES, REGRESSION_EXERCISES]) {
    for (const q of list) {
      assert.ok(Number.isInteger(q.answer) && q.options[q.answer] && q.explanation, q.prompt);
      assert.equal(new Set(q.options).size, q.options.length, q.prompt);
    }
    assert.equal(new Set(list.map(q => q.answer)).size, 4);
  }
});

test("Teoria: seções em sequência, delimitadores e barras do KaTeX", () => {
  const titles = [...THEORY_HTML.matchAll(/<h3[^>]*>(\d+)\./g)].map(m => Number(m[1]));
  assert.deepEqual(titles, titles.map((_, i) => i + 1));
  const prose = THEORY_HTML.replace(/<pre[\s\S]*?<\/pre>/g, "");
  assert.equal((prose.replace(/\$\$[\s\S]*?\$\$/g, "").match(/\$/g) || []).length % 2, 0);
  // Uma barra simples some na template string: o comando sobra sem ela.
  const math = [...prose.matchAll(/\$\$([\s\S]*?)\$\$|\$([^$<]+)\$/g)].map(m => m[1] ?? m[2]);
  assert.ok(math.length > 20);
  for (const tex of math) {
    assert.ok(!/(^|[^\\a-zA-Z{])(frac|sum|sqrt|hat|bar|operatorname|text|qquad|approx|dots|tfrac)(?![a-zA-Z])/.test(tex), tex);
    assert.ok(!/[\t\f\b\v\r]/.test(tex), tex);
  }
  assert.ok(!/\*\*/.test(prose.replace(/\$\$?[^$]*\$\$?/g, "")));
});

/* ---------- Teste de fumaça com DOM falso ---------- */

globalThis.window ??= { renderMathInElement: () => {} };

class FakeElement {
  constructor() {
    this.innerHTML = "";
    this.textContent = "";
    this.className = "";
    this.style = {};
    this.listeners = {};
    this.classList = { add() {}, remove() {}, toggle: () => false, contains: () => false };
  }
  getContext() { return {}; }
  querySelector() { return new FakeElement(); }
  querySelectorAll() { return [this.child ||= new FakeElement()]; }
  addEventListener(type, handler) { this.listeners[type] = handler; }
  setAttribute() {}
  getAttribute() { return ""; }
}

test("Cada estação monta, desenha duas vezes e reage aos controles", () => {
  for (const station of evaluationSpec().stations) {
    const elements = new Map();
    const root = new FakeElement();
    root.querySelector = selector => {
      if (!elements.has(selector)) {
        const element = new FakeElement();
        element.querySelector = root.querySelector;
        elements.set(selector, element);
      }
      return elements.get(selector);
    };
    const render = station.setup(root, {});
    assert.doesNotThrow(() => { render(); render(); }, station.id);
    for (const element of [root.child, ...elements.values()].filter(Boolean)) {
      for (const handler of Object.values(element.listeners)) {
        assert.doesNotThrow(() => handler({ target: { value: undefined, checked: true } }), station.id);
      }
      assert.ok(!/NaN|undefined|Infinity/.test(element.innerHTML) || station.id.includes("exercicios"), `${station.id}: ${element.innerHTML.match(/.{60}(NaN|undefined|Infinity).{30}/s)?.[0]}`);
    }
  }
});

test("As estações desenham o estado inicial sem valores inválidos", () => {
  for (const station of evaluationSpec().stations) {
    const elements = new Map();
    const root = new FakeElement();
    root.querySelector = selector => {
      if (!elements.has(selector)) {
        const element = new FakeElement();
        element.querySelector = root.querySelector;
        elements.set(selector, element);
      }
      return elements.get(selector);
    };
    station.setup(root, {})();
    for (const [selector, element] of elements) {
      assert.ok(!/NaN|undefined|Infinity/.test(element.innerHTML + element.textContent), `${station.id} ${selector}`);
    }
  }
});
