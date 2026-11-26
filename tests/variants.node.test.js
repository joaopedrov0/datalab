import test from "node:test";
import assert from "node:assert/strict";

import { VARIANTS, resolveVariant, variantHref } from "../src/modules/chapter/variants/index.js";
import { toKeyedHierarchy } from "../src/modules/chapter/variants/treeShared.js";
import { SCROLLY_STEPS } from "../src/modules/chapter/variants/scrolly.js";
import { binaryImpurity, generatePresetDataset, trainDecisionTree } from "../src/engine/decisionTree.js";

test("Teste A/B: seleção de variante", async (t) => {
  await t.test("cai no baseline sem parâmetro ou com valor desconhecido", () => {
    assert.equal(resolveVariant("").id, "vanilla");
    assert.equal(resolveVariant("?variant=inexistente").id, "vanilla");
  });

  await t.test("resolve cada variante registrada e mantém a query antes do hash", () => {
    for (const { id } of VARIANTS) {
      assert.equal(resolveVariant(`?variant=${id}`).id, id);
      assert.equal(variantHref(id, "cap"), `?variant=${id}#chapter/cap`);
    }
  });

  await t.test("cada adaptador exporta createAdapter", async () => {
    for (const variant of VARIANTS.filter(v => v.load)) {
      const adapter = await variant.load();
      assert.equal(typeof adapter.createAdapter, "function", variant.id);
    }
  });
});

test("Teste A/B: chaves de nó estáveis ao aprofundar a árvore", () => {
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

test("Scrollytelling cobre as quatro estações", () => {
  assert.deepEqual(Object.keys(SCROLLY_STEPS), [1, 2, 3, 4].map(n => `station-${n}-stage`));
});
