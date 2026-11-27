// Estação: árvores sem poda, uma a uma, contra a fronteira da floresta.

import { generatePresetDataset } from "../../../../../engine/decisionTree.js";
import { trainTree, trainForest, leafOf, forestVotes, predictForest, treeAccuracy, forestAccuracy, treeStats } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BUTTON_CLASS, intro, chips, bindChips, pressChips, metric, percent } from "../ui.js";

export const BOUNDARY_CASES = [
  { id: "a", label: "Curvas", preset: "moons", seed: 7 },
  { id: "b", label: "Quadrantes", preset: "xor", seed: 101 },
  { id: "c", label: "Regra em L", preset: "credit", seed: 3 }
];
export const BOUNDARY_NOISE = 0.1;

export function boundaryData(id) {
  const config = BOUNDARY_CASES.find(c => c.id === id) || BOUNDARY_CASES[0];
  const data = generatePresetDataset(config.preset, BOUNDARY_NOISE, config.seed);
  const convert = points => points.map(p => ({ v: [p.x, p.y], label: p.label }));
  const train = convert(data.train);
  return {
    train,
    test: convert(data.test),
    single: trainTree(train),
    // Com 2 atributos, sortear 1 por nó é o único sorteio possível.
    forest: trainForest(train, { nTrees: 100, maxFeatures: 1, seed: 1 })
  };
}

export function boundaryStation() {
  const cache = new Map();
  return {
    id: "demo-rf-fronteira",
    title: "Árvores sem poda, uma a uma e juntas",
    intro: intro("Cada árvore cresce <strong>sem poda</strong> sobre a própria amostra e desenha recortes particulares. Alterne entre uma árvore isolada e o grupo: no grupo, a cor mais forte indica maior concordância."),
    stage: `
      <div id="rf-boundary-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-boundary-case", "Base", BOUNDARY_CASES.map(c => [c.id, c.label]))}
          ${chips("rf-boundary-view", "Mostrar", [["full", "árvore comum"], ["one", "1 da floresta"], ["forest", "floresta"]])}
          ${chips("rf-boundary-k", "Árvores", [[1, 1], [5, 5], [25, 25], [100, 100]])}
          <button type="button" id="rf-boundary-next" class="${BUTTON_CLASS}">Ver outra árvore</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-8 space-y-2">
            <div class="fit-canvas rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white">
              <canvas id="rf-boundary-canvas" width="460" height="330" class="w-full h-auto block" style="--ratio: 1.394" role="img" aria-label="Regiões previstas; os círculos são a classe 0 e os quadrados a classe 1"></canvas>
            </div>
            <p class="text-[11px] text-slate-500">Círculos índigo: classe 0. Quadrados âmbar: classe 1. São os pontos de treino.</p>
          </div>
          <div class="fit-col fit-scroll lg:col-span-4 space-y-2">
            <p id="rf-boundary-title" class="text-sm font-semibold text-slate-900 dark:text-white" aria-live="polite"></p>
            <div id="rf-boundary-metrics" class="grid grid-cols-2 gap-2"></div>
            <p id="rf-boundary-text" class="text-sm text-slate-600 dark:text-slate-300"></p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let caseId = "a";
      let view = "forest";
      let k = 100;
      let treeIndex = 0;

      const model = () => {
        if (!cache.has(caseId)) cache.set(caseId, boundaryData(caseId));
        return cache.get(caseId);
      };

      function draw(data) {
        const canvas = $("#rf-boundary-canvas");
        if (!canvas || typeof canvas.getContext !== "function") return;
        const ctx = canvas.getContext("2d");
        const w = 460, h = 330, cell = 5;
        ctx.clearRect(0, 0, w, h);
        for (let px = 0; px < w; px += cell) {
          for (let py = 0; py < h; py += cell) {
            const v = [(px + cell / 2) / w, 1 - (py + cell / 2) / h];
            const share = view === "forest"
              ? forestVotes(data.forest, v, k)[1] / k
              : leafOf(view === "one" ? data.forest.trees[treeIndex] : data.single, v).prediction;
            const alpha = (0.07 + Math.abs(share - 0.5) * 0.62).toFixed(3);
            ctx.fillStyle = share > 0.5 ? `rgba(217,119,6,${alpha})` : `rgba(79,70,229,${alpha})`;
            ctx.fillRect(px, py, cell, cell);
          }
        }
        data.train.forEach((point, i) => {
          const x = point.v[0] * w;
          const y = (1 - point.v[1]) * h;
          const copies = view === "one" ? data.forest.inBag[treeIndex][i] : 1;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.2;
          ctx.fillStyle = copies ? (point.label === 0 ? "#4f46e5" : "#d97706") : "rgba(100,116,139,0.4)";
          const radius = 3.5 + Math.min(2, Math.max(0, copies - 1));
          if (point.label === 0) {
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
            ctx.strokeRect(x - radius, y - radius, 2 * radius, 2 * radius);
          }
        });
      }

      function render() {
        const data = model();
        pressChips(root, "rf-boundary-case", caseId);
        pressChips(root, "rf-boundary-view", view);
        pressChips(root, "rf-boundary-k", view === "forest" ? k : "");
        draw(data);
        let title, train, test, leaves, text;
        if (view === "forest") {
          title = k === 1 ? "Floresta de 1 árvore" : `Floresta de ${k} árvores`;
          train = forestAccuracy(data.forest, data.train, { k });
          test = forestAccuracy(data.forest, data.test, { k });
          leaves = Math.round(data.forest.trees.slice(0, k).reduce((sum, t) => sum + treeStats(t).leaves, 0) / k);
          text = "Onde as árvores discordam, a cor fica clara, e os recortes que poucas fazem perdem força.";
        } else {
          const tree = view === "one" ? data.forest.trees[treeIndex] : data.single;
          title = view === "one" ? `Árvore ${treeIndex} da floresta` : "Árvore comum: todas as linhas e atributos";
          train = treeAccuracy(tree, data.train);
          test = treeAccuracy(tree, data.test);
          leaves = treeStats(tree).leaves;
          text = view === "one"
            ? "Pontos cinzentos ficaram fora da amostra desta árvore; pontos maiores entraram repetidos. Por isso ela pode errar no treino completo."
            : "Sem limites, ela separa todos os pontos de treino, inclusive os de rótulo trocado pelo ruído.";
        }
        $("#rf-boundary-title").textContent = title;
        $("#rf-boundary-metrics").innerHTML =
          metric("Treino", percent(train), `${data.train.length} pontos`)
          + metric("Teste", percent(test), `${data.test.length} pontos`)
          + metric(view === "forest" ? "Folhas por árvore" : "Folhas", leaves)
          + metric("Árvore comum: teste", percent(treeAccuracy(data.single, data.test)), "referência");
        $("#rf-boundary-text").textContent = `${text} Compare as três bases: o grupo nem sempre supera a árvore comum.`;
      }

      bindChips(root, "rf-boundary-case", value => { caseId = value; treeIndex = 0; render(); });
      bindChips(root, "rf-boundary-view", value => { view = value; render(); });
      bindChips(root, "rf-boundary-k", value => { k = Number(value); view = "forest"; render(); });
      $("#rf-boundary-next").addEventListener("click", () => {
        if (view === "one") treeIndex = (treeIndex + 1) % 100;
        view = "one";
        render();
      });
      return render;
    }
  };
}
