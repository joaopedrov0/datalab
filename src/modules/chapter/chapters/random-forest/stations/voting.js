// Estação: voto de cada árvore, regra de combinação e a inspeção de uma árvore (estimators_).

import { generatePumps, PUMP_FEATURES, PUMP_CLASSES, trainForest, forestVotes, forestProba, predictForest, leafOf, argmax } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, BUTTON_CLASS, SHORT_PUMP_FEATURES, intro, chips, bindChips, pressChips, metric, percent, decimal, treeDiagram } from "../ui.js";

export const VOTING_TREES = 25;
export const VOTING_LEAF = [1, 10];

// Casos de teste interessantes: o mais folgado, o mais apertado e (se houver) um em que as regras divergem.
export function votingCases(forest, test) {
  const rows = test.map((s, i) => {
    const votes = forestVotes(forest, s.v);
    return { i, margin: Math.abs(votes[0] - votes[1]), differ: argmax(votes) !== predictForest(forest, s.v) };
  });
  const wide = rows.reduce((best, r) => (r.margin > best.margin ? r : best));
  const close = rows.reduce((best, r) => (r.margin < best.margin ? r : best));
  const differ = rows.find(r => r.differ);
  return { wide: wide.i, close: close.i, differ: differ ? differ.i : null };
}

export function votingModel(minSamplesLeaf) {
  const { train, test } = generatePumps({ seed: 1 });
  const forest = trainForest(train, { nTrees: VOTING_TREES, minSamplesLeaf, seed: 1 });
  return { test, forest, cases: votingCases(forest, test) };
}

export function votingStation() {
  const cache = new Map();
  return {
    id: "demo-rf-votacao",
    title: "Votação, e uma árvore por dentro",
    intro: intro("A bomba desce por todas as árvores. Escolha uma para ver o caminho nos primeiros níveis, como em <code>plot_tree(clf.estimators_[k])</code>. Em <code>[a, b]</code> estão as linhas de treino de cada classe, contando repetições."),
    stage: `
      <div id="rf-voting-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-voting-leaf", "min_samples_leaf", VOTING_LEAF.map(n => [n, n]))}
          ${chips("rf-voting-case", "Bomba", [["wide", "folgada"], ["close", "apertada"], ["differ", "regras divergem"]])}
          <button type="button" id="rf-voting-next" class="${BUTTON_CLASS}">Outra bomba</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <p id="rf-voting-pump" class="text-xs text-slate-600 dark:text-slate-300"></p>
            <div id="rf-voting-trees" class="grid grid-cols-5 gap-1"></div>
            <p class="text-[11px] text-slate-500">S: segue operando · F: falha. O número é a proporção de falhas na folha.</p>
            <div id="rf-voting-result" class="grid grid-cols-2 gap-2" aria-live="polite"></div>
            <p id="rf-voting-note" class="text-xs text-slate-600 dark:text-slate-300"></p>
          </div>
          <div class="fit-col lg:col-span-7 space-y-2">
            <p id="rf-voting-tree-title" class="text-xs font-semibold text-slate-700 dark:text-slate-200"></p>
            <div id="rf-voting-diagram" class="fit-svg ${BOX_CLASS} bg-white"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let leafSize = 1;
      let caseId = "close";
      let row = null;
      let selected = 0;

      const model = () => {
        if (!cache.has(leafSize)) cache.set(leafSize, votingModel(leafSize));
        return cache.get(leafSize);
      };

      function render() {
        const { test, forest, cases } = model();
        const index = row ?? cases[caseId] ?? cases.close;
        const sample = test[index];
        pressChips(root, "rf-voting-leaf", leafSize);
        pressChips(root, "rf-voting-case", row === null ? caseId : "");
        $("#rf-voting-pump").innerHTML = `<strong>Bomba de teste ${index + 1}</strong>: ${PUMP_FEATURES.map((f, j) => `${f.name} ${f.digits ? decimal(sample.v[j], f.digits) : sample.v[j]}${f.unit ? ` ${f.unit}` : ""}`).join(" · ")}. Real: <strong>${PUMP_CLASSES[sample.label]}</strong>.`;
        $("#rf-voting-trees").innerHTML = forest.trees.map((tree, t) => {
          const leaf = leafOf(tree, sample.v);
          return `<button type="button" data-rf-voting-tree="${t}" class="rounded-md border-2 py-0.5 text-center text-[11px] ${leaf.prediction ? "border-amber-600 bg-amber-50 dark:bg-amber-950" : "border-indigo-500 bg-indigo-50 dark:bg-indigo-950"} ${t === selected ? "ring-2 ring-emerald-500" : ""}" aria-pressed="${t === selected}" aria-label="Árvore ${t}: ${PUMP_CLASSES[leaf.prediction]}"><span class="font-bold">${leaf.prediction ? "F" : "S"}</span> <span class="font-mono">${decimal(leaf.proba[1], 1)}</span></button>`;
        }).join("");
        root.querySelectorAll("[data-rf-voting-tree]").forEach(button => {
          button.addEventListener("click", () => {
            selected = Number(button.getAttribute("data-rf-voting-tree"));
            render();
          });
        });
        const votes = forestVotes(forest, sample.v);
        const proba = forestProba(forest, sample.v);
        $("#rf-voting-result").innerHTML =
          metric("Voto majoritário", PUMP_CLASSES[argmax(votes)], `${votes[0]} S × ${votes[1]} F`)
          + metric("Média das proporções", PUMP_CLASSES[argmax(proba)], `falha: ${percent(proba[1])}`);
        $("#rf-voting-note").textContent = leafSize === 1
          ? "Aqui não há linhas idênticas com rótulos diferentes: as folhas ficam puras, cada proporção é 0 ou 1 e as duas regras coincidem. O botão \"regras divergem\" passa para 10."
          : "Com folhas misturadas, uma árvore pode estar mais ou menos segura. A média das proporções, regra do scikit-learn, leva isso em conta.";

        const tree = forest.trees[selected];
        const path = new Set();
        let node = tree;
        while (node) {
          path.add(node.id);
          node = node.isLeaf ? null : sample.v[node.feature] <= node.threshold ? node.left : node.right;
        }
        $("#rf-voting-tree-title").textContent = `estimators_[${selected}], até o 3º nível. Contorno grosso: caminho da bomba.`;
        $("#rf-voting-diagram").innerHTML = treeDiagram(tree, { features: SHORT_PUMP_FEATURES, classNames: PUMP_CLASSES, maxDepth: 2, path });
      }

      bindChips(root, "rf-voting-leaf", value => { leafSize = Number(value); row = null; render(); });
      bindChips(root, "rf-voting-case", value => {
        caseId = value;
        row = null;
        if (value === "differ") leafSize = 10;
        render();
      });
      $("#rf-voting-next").addEventListener("click", () => {
        const { test, cases } = model();
        row = ((row ?? cases[caseId] ?? cases.close) + 1) % test.length;
        render();
      });
      return render;
    }
  };
}
