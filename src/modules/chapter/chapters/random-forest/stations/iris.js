// Estação: três espécies de íris, com a amostra de 60 flores do laboratório.

import { SAMPLE_DATASETS } from "../../../../../data/datasets.js";
import { trainTestSplit } from "../../../../../engine/validation.js";
import { trainForest, predictForest, forestAccuracy, treeAccuracy, accuracyScore, confusionMatrix } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, intro, chips, bindChips, pressChips, metric, percent } from "../ui.js";

// A ordem segue load_iris: 0 setosa, 1 versicolor, 2 virginica.
export const IRIS_CLASSES = ["setosa", "versicolor", "virginica"];
export const IRIS_ROWS = SAMPLE_DATASETS.iris.data.map(r => ({
  v: [r.sepal_length, r.sepal_width, r.petal_length, r.petal_width],
  label: IRIS_CLASSES.indexOf(r.species)
}));
export const IRIS_SPLITS = [2, 7, 8];
export const IRIS_TREES = 50;
export const IRIS_TEST_FRACTION = 0.3;

export function irisModel(splitSeed, nTrees = IRIS_TREES) {
  const { train, test } = trainTestSplit(IRIS_ROWS, { testFraction: IRIS_TEST_FRACTION, seed: splitSeed, stratifyKey: "label" });
  const forest = trainForest(train, { nTrees, nClasses: 3, seed: 1 });
  const predicted = test.map(s => predictForest(forest, s.v));
  const actual = test.map(s => s.label);
  return {
    train,
    test,
    trainAccuracy: forestAccuracy(forest, train),
    singleTrees: forest.trees.map(tree => treeAccuracy(tree, test)),
    testAccuracy: accuracyScore(actual, predicted),
    matrix: confusionMatrix(actual, predicted, 3)
  };
}

export function irisStation() {
  return {
    id: "demo-rf-iris",
    title: "Três classes: as flores de íris",
    intro: intro("Com três espécies, a votação tem três candidatas. A demonstração usa a <strong>amostra de 60 flores</strong> do laboratório (20 por espécie), e não a base completa de 150, com quatro medidas por flor e 30% para teste."),
    stage: `
      <div id="rf-iris-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-iris-split", "Divisão (semente)", IRIS_SPLITS.map(s => [s, s]))}
          <span class="text-slate-500">${IRIS_TREES} árvores em todos os casos</span>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-6 space-y-2">
            <div id="rf-iris-metrics" class="grid grid-cols-2 gap-2" aria-live="polite"></div>
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-200">Matriz de confusão no teste (linha: real · coluna: prevista)</p>
            <div id="rf-iris-matrix"></div>
            <p class="text-xs text-slate-500">Com 18 flores no teste, uma única flor vale cerca de 5,6 pontos percentuais.</p>
          </div>
          <div class="fit-col fit-scroll lg:col-span-6 space-y-2">
            <p class="text-sm text-slate-600 dark:text-slate-300">Para praticar com as 150 flores, parta deste código, ajuste a divisão e os hiperparâmetros ao que seu enunciado pedir, rode e interprete.</p>
            <pre class="chapter-code"><code>from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score

iris = load_iris()
print(iris.data.shape, iris.target_names)
# 0 setosa, 1 versicolor, 2 virginica

X_tr, X_te, y_tr, y_te = train_test_split(
    iris.data, iris.target, test_size=0.3,
    random_state=7, stratify=iris.target)

clf = RandomForestClassifier(
    n_estimators=50, random_state=7)
clf.fit(X_tr, y_tr)
print(accuracy_score(y_te, clf.predict(X_te)))</code></pre>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let split = 7;

      function render() {
        const model = irisModel(split);
        pressChips(root, "rf-iris-split", split);
        $("#rf-iris-metrics").innerHTML =
          metric("Treino", percent(model.trainAccuracy), `${model.train.length} flores`)
          + metric("Teste", percent(model.testAccuracy), `${model.test.length} flores`)
          + metric("Pior árvore sozinha", percent(Math.min(...model.singleTrees)), "no teste")
          + metric("Melhor árvore sozinha", percent(Math.max(...model.singleTrees)), "no teste");
        $("#rf-iris-matrix").innerHTML = `
          <table class="w-full text-xs text-center">
            <thead><tr><th></th>${IRIS_CLASSES.map((n, c) => `<th class="font-semibold">${c} ${n}</th>`).join("")}</tr></thead>
            <tbody>${model.matrix.map((line, real) => `<tr><th class="text-left font-semibold">${real} ${IRIS_CLASSES[real]}</th>${line.map((count, predicted) => `<td><div class="cm-cell ${real === predicted ? "is-hit" : count ? "is-miss" : ""}" style="padding:0.25rem">${count}</div></td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        `;
      }

      bindChips(root, "rf-iris-split", value => { split = Number(value); render(); });
      return render;
    }
  };
}
