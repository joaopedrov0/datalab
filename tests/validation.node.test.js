import test from "node:test";
import assert from "node:assert/strict";

import { trainTestSplit, kFold, fitStandardizer, shuffle } from "../src/engine/validation.js";

const rows = Array.from({ length: 40 }, (_, id) => ({ id, label: id < 30 ? 0 : 1, value: id }));

test("shuffle é determinístico, preserva os itens e muda com a semente", () => {
  assert.deepEqual(shuffle(rows, 3), shuffle(rows, 3));
  assert.notDeepEqual(shuffle(rows, 3), shuffle(rows, 4));
  assert.deepEqual(shuffle(rows, 3).map(r => r.id).sort((a, b) => a - b), rows.map(r => r.id));
});

test("a divisão estratificada preserva a proporção das classes sem sobreposição", () => {
  const { train, test: held } = trainTestSplit(rows, { testFraction: 0.2, stratifyKey: "label" });
  assert.equal(held.length, 8);
  assert.equal(held.filter(r => r.label === 1).length, 2);
  assert.equal(new Set([...train, ...held].map(r => r.id)).size, 40);
});

test("cada linha cai em exatamente uma validação", () => {
  const splits = kFold(rows, { folds: 5, stratifyKey: "label" });
  assert.equal(splits.length, 5);
  assert.equal(new Set(splits.flatMap(s => s.validation.map(r => r.id))).size, 40);
  for (const s of splits) {
    assert.equal(s.train.length + s.validation.length, 40);
    assert.equal(s.validation.filter(r => r.label === 1).length, 2);
  }
});

test("a padronização usa apenas as estatísticas das linhas de ajuste", () => {
  const scaler = fitStandardizer([{ v: 0 }, { v: 2 }], ["v"]);
  assert.deepEqual(scaler.stats.v, { mean: 1, std: 1 });
  assert.equal(scaler.transform({ v: 5 }).v, 4);
  assert.equal(fitStandardizer([{ v: 7 }], ["v"]).transform({ v: 7 }).v, 0);
});
