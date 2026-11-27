import test from "node:test";
import assert from "node:assert/strict";

import { loadVizHooks } from "../src/modules/chapter/viz/index.js";
import { toKeyedHierarchy } from "../src/modules/chapter/viz/treeShared.js";
import { resolveLayout, layoutHref, clampSlide } from "../src/modules/chapter/layout/slideDeck.js";
import { binaryImpurity, generatePresetDataset, trainDecisionTree } from "../src/engine/decisionTree.js";

test("Carregamento de D3 e Plot", async (t) => {
  const ok = hooks => ({ name: "ok", load: async () => ({ createAdapter: async () => hooks }) });
  const broken = { name: "quebrada", load: async () => { throw new Error("CDN fora do ar"); } };

  await t.test("a falha de uma biblioteca não derruba a outra", async (t) => {
    t.mock.method(console, "error", () => {});
    const { hooks, failed } = await loadVizHooks([broken, ok({ gainChart: 1 })]);
    assert.deepEqual(hooks, { gainChart: 1 });
    assert.deepEqual(failed, ["quebrada"]);
  });

  await t.test("os adaptadores reais exportam createAdapter", async () => {
    for (const path of ["d3Tree.js", "plotCharts.js"]) {
      const adapter = await import(`../src/modules/chapter/viz/${path}`);
      assert.equal(typeof adapter.createAdapter, "function", path);
    }
  });
});

test("Teste A/B de layout", async (t) => {
  await t.test("empilhado é o padrão e a query vem antes do hash", () => {
    assert.equal(resolveLayout("").id, "stack");
    assert.equal(resolveLayout("?layout=inexistente").id, "stack");
    assert.equal(resolveLayout("?layout=slides").id, "slides");
    assert.equal(layoutHref("slides", "cap"), "?layout=slides#chapter/cap");
  });

  await t.test("a navegação para nas extremidades", () => {
    assert.equal(clampSlide(-1, 4), 0);
    assert.equal(clampSlide(2, 4), 2);
    assert.equal(clampSlide(4, 4), 3);
  });
});

test("Chaves de nó da árvore D3 são estáveis ao aprofundar", () => {
  const { train } = generatePresetDataset("credit", 0.12, 101);
  const keysOf = (item, acc = new Map()) => {
    acc.set(item.key, item.node);
    item.children.forEach(child => keysOf(child, acc));
    return acc;
  };
  const shallow = keysOf(toKeyedHierarchy(trainDecisionTree(train, { maxDepth: 2 })));
  const deep = keysOf(toKeyedHierarchy(trainDecisionTree(train, { maxDepth: 5 })));

  for (const [key, node] of shallow) {
    assert.ok(deep.has(key), key);
    assert.deepEqual(deep.get(key).bounds, node.bounds, key);
  }
});

test("binaryImpurity cobre os extremos e o máximo das duas curvas", () => {
  assert.equal(binaryImpurity(0, "entropy"), 0);
  assert.equal(binaryImpurity(1, "entropy"), 0);
  assert.equal(binaryImpurity(0.5, "entropy"), 1);
  assert.equal(binaryImpurity(0.5, "gini"), 0.5);
});
