import test from "node:test";
import assert from "node:assert/strict";

import { generateOrders, minePairs, pairStats, countOrdersWith, isPlanted } from "../src/engine/baskets.js";
import { randomDistances, distanceContrast, histogram } from "../src/engine/dimensionality.js";
import { TASKS, taskPoints, fitLine, principalAxis } from "../src/modules/chapter/chapters/intro/taskData.js";
import { MINING_SEEDS, ORDER_COUNTS } from "../src/modules/chapter/chapters/intro/stations/mining.js";
import { DIMENSIONS } from "../src/modules/chapter/chapters/intro/stations/dimensions.js";
import { SCENARIOS, EXERCISES } from "../src/modules/chapter/chapters/intro/exercises.js";
import { introSpec } from "../src/modules/chapter/chapters/intro/index.js";

const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);

test("Contagem de pares", () => {
  const orders = [new Set(["a", "b"]), new Set(["a", "b"]), new Set(["a"]), new Set(["c"])];
  assert.equal(countOrdersWith(orders, "a", "b"), 2);
  const stats = pairStats(orders, "a", "b");
  near(stats.expected, 1.5);
  near(stats.ratio, 2 / 1.5);
});

test("Cenários que a demonstração de mineração descreve", async (t) => {
  await t.test("no primeiro sorteio com 40 pedidos, o campeão é acaso", () => {
    assert.equal(isPlanted(minePairs(generateOrders(ORDER_COUNTS[0], MINING_SEEDS[0]))[0]), false);
  });

  await t.test("com 2000 pedidos, a relação plantada lidera em todos os sorteios, com folga", () => {
    for (const seed of MINING_SEEDS) {
      const [first, second] = minePairs(generateOrders(2000, seed));
      assert.ok(isPlanted(first), `seed ${seed}`);
      assert.ok(first.ratio > second.ratio * 1.5, `seed ${seed}`);
    }
  });
});

test("Concentração de distâncias", () => {
  const ratios = DIMENSIONS.map(d => distanceContrast(randomDistances(d)).ratio);
  assert.ok(ratios.every((r, i) => i === 0 || r > ratios[i - 1]), ratios.join());
  assert.ok(ratios[0] < 0.01 && ratios.at(-1) > 0.75);
  assert.equal(histogram([0, 0.5, 1], 4, 1).reduce((a, b) => a + b, 0), 3);
});

test("Geometria dos desenhos das tarefas", async (t) => {
  await t.test("a reta de mínimos quadrados recupera uma reta exata", () => {
    const { slope, intercept } = fitLine([0, 1, 2].map(x => ({ x, y: 2 * x + 1 })));
    near(slope, 2);
    near(intercept, 1);
  });

  await t.test("o eixo principal de pontos colineares retém toda a variância", () => {
    const axis = principalAxis([0, 1, 2].map(x => ({ x, y: x })));
    near(axis.explained, 1);
    near(axis.project({ x: 2, y: 2 }).x, 2);
  });

  await t.test("todos os pontos ficam dentro do quadro", () => {
    for (const task of TASKS) {
      assert.ok(taskPoints(task.id).every(p => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1), task.id);
    }
  });
});

test("Composição e exercícios do capítulo", () => {
  const { stations } = introSpec();
  const stageIds = stations.map(s => s.stage.match(/id="([a-z0-9-]+-stage)"/)?.[1]);
  assert.equal(new Set(stageIds).size, stations.length);
  for (const q of [...SCENARIOS, ...EXERCISES]) {
    assert.ok(q.answer >= 0 && q.options[q.answer] && q.explanation, q.prompt);
  }
});
