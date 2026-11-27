import test from "node:test";
import assert from "node:assert/strict";

import { evaluateSplit, trainDecisionTree, predictWithPath } from "../src/engine/decisionTree.js";
import { confusionCounts, confusionCell, classificationMetrics } from "../src/engine/metrics.js";
import { trainRegressionTree, predictRegression, regressionErrors, generateSineDataset, mean, median } from "../src/engine/regressionTree.js";
import { LOAN_CLIENTS, COUNTER_EXAMPLE } from "../src/modules/chapter/chapters/decision-trees/loanData.js";
import { loanCandidates } from "../src/modules/chapter/chapters/decision-trees/stations/loan.js";
import { EXERCISES } from "../src/modules/chapter/chapters/decision-trees/exercises.js";
import { decisionTreesSpec } from "../src/modules/chapter/chapters/decision-trees/index.js";
import { gradeAnswers } from "../src/modules/chapter/shell/quizStation.js";

const near = (actual, expected, tolerance = 1e-3) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
const gainOf = (clients, feature, threshold) => evaluateSplit(clients, feature, threshold).gain;
const train = clients => trainDecisionTree(clients, { maxDepth: 4, bounds: { xMin: 0, xMax: 1, yMin: 0, yMax: 6000 } });
const predictions = (tree, samples) => samples.map(([x, y]) => predictWithPath(tree, { x, y }).prediction);

test("Exemplo do empréstimo", async (t) => {
  await t.test("estado civil empata com renda ≤ 3500 na raiz", () => {
    near(gainOf(LOAN_CLIENTS, "x", 0.5), 0.2133);
    near(gainOf(LOAN_CLIENTS, "y", 3500), 0.2133);
    near(gainOf(LOAN_CLIENTS, "y", 2500), 0.0133);
    const best = Math.max(...loanCandidates(LOAN_CLIENTS).map(c => gainOf(LOAN_CLIENTS, c.feature, c.threshold)));
    near(best, 0.2133);
  });

  await t.test("reproduz a árvore e as previsões da aula (raiz em estado civil, renda em 4000)", () => {
    const tree = train(LOAN_CLIENTS);
    assert.equal(tree.feature, "x");
    assert.equal(tree.left.threshold, 4000);
    assert.deepEqual(predictions(tree, [[0, 1500], [1, 3500], [0, 6000], [1, 2500]]), [0, 1, 1, 1]);
  });

  await t.test("um contraexemplo muda a decisão para casados de baixa renda", () => {
    assert.deepEqual(predictions(train(LOAN_CLIENTS), [[1, 1000]]), [1]);
    assert.deepEqual(predictions(train([...LOAN_CLIENTS, COUNTER_EXAMPLE]), [[1, 1000]]), [0]);
  });
});

test("Métricas de classificação", async (t) => {
  await t.test("conta as quatro células", () => {
    assert.deepEqual(confusionCounts([1, 1, 0, 0, 1], [1, 0, 1, 0, 1]), { tp: 2, fp: 1, fn: 1, tn: 1 });
    assert.equal(confusionCell(1, 0), "fn");
    assert.equal(confusionCell(0, 1), "fp");
  });

  await t.test("calcula acurácia, precisão, recall e F1", () => {
    const m = classificationMetrics({ tp: 24, fp: 8, fn: 16, tn: 152 });
    near(m.accuracy, 0.88);
    near(m.precision, 0.75);
    near(m.recall, 0.6);
    near(m.f1, 0.6667);
  });

  await t.test("um modelo sem alertas tem precisão, recall e F1 iguais a zero", () => {
    const m = classificationMetrics({ tp: 0, fp: 0, fn: 40, tn: 160 });
    assert.deepEqual([m.accuracy, m.precision, m.recall, m.f1], [0.8, 0, 0, 0]);
  });
});

test("Árvore de regressão", async (t) => {
  const points = [10, 12, 14, 40].map((y, x) => ({ x, y }));

  await t.test("a folha usa média no MSE e mediana no MAE", () => {
    assert.equal(mean([10, 12, 14, 40]), 19);
    assert.equal(median([10, 12, 14, 40]), 13);
    assert.equal(predictRegression(trainRegressionTree(points, { maxDepth: 0 }), 1), 19);
    assert.equal(predictRegression(trainRegressionTree(points, { maxDepth: 0, criterion: "absolute_error" }), 1), 13);
  });

  await t.test("separa um degrau no ponto médio", () => {
    const tree = trainRegressionTree([0, 1, 2, 3].map(x => ({ x, y: x < 2 ? 0 : 5 })), { maxDepth: 2 });
    assert.equal(tree.threshold, 1.5);
    assert.equal(predictRegression(tree, 0), 0);
    assert.equal(predictRegression(tree, 3), 5);
    assert.equal(tree.left.isLeaf, true);
  });

  await t.test("outliers entram só no treino e preservam os anteriores", () => {
    const four = generateSineDataset({ outliers: 4 });
    const eight = generateSineDataset({ outliers: 8 });
    assert.equal(four.train.filter(p => p.isOutlier).length, 4);
    assert.equal(eight.train.filter(p => p.isOutlier).length, 8);
    assert.ok(four.train.every((p, i) => !p.isOutlier || eight.train[i].isOutlier));
    assert.deepEqual(four.test, eight.test);
  });

  await t.test("com 12 outliers e profundidade 3, o critério MAE erra menos no teste (cenário da demonstração)", () => {
    const { train, test: held } = generateSineDataset({ outliers: 12 });
    const maeOf = criterion => regressionErrors(trainRegressionTree(train, { maxDepth: 3, criterion }), held).mae;
    assert.ok(maeOf("absolute_error") < maeOf("squared_error") / 2);
  });
});

test("Composição do capítulo", async (t) => {
  const { stations } = decisionTreesSpec();

  await t.test("cada estação tem id único e um palco terminado em -stage", () => {
    const ids = stations.map(s => s.id);
    assert.equal(new Set(ids).size, ids.length);
    const stageIds = stations.map(s => s.stage.match(/id="([a-z0-9-]+-stage)"/)?.[1]);
    assert.ok(stageIds.every(Boolean), stageIds.join());
    assert.equal(new Set(stageIds).size, stageIds.length);
    assert.ok(stations.every(s => typeof s.setup === "function"));
  });

  await t.test("não há ids repetidos entre os palcos", () => {
    const all = stations.flatMap(s => [...s.stage.matchAll(/\sid="([^"$]+)"/g)].map(m => m[1]));
    assert.deepEqual(all.filter((id, i) => all.indexOf(id) !== i), []);
  });

  await t.test("os exercícios têm resposta válida e a correção conta os acertos", () => {
    for (const q of EXERCISES) assert.ok(q.options[q.answer] && q.explanation, q.prompt);
    assert.deepEqual(gradeAnswers(EXERCISES, { 0: EXERCISES[0].answer, 1: 99 }), { answered: 2, correct: 1, total: EXERCISES.length });
  });
});
