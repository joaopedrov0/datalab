// Estação: regressão pela média das árvores.

import { generateSineDataset, trainRegressionTree, predictRegression, SINE_DOMAIN } from "../../../../../engine/regressionTree.js";
import { trainRegressionForest, predictRegressionForest, regressionScores } from "../../../../../engine/randomForest.js";
import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, INDIGO, AMBER, GRAY, intro, chips, bindChips, pressChips, metric, decimal } from "../ui.js";

export const REGRESSION_NOISE = [["0.1", "baixo"], ["0.3", "médio"], ["0.5", "alto"]];

export function regressionModel(noise, depth) {
  const data = generateSineDataset({ noise, seed: 7 });
  const maxDepth = depth === "none" ? Infinity : Number(depth);
  return {
    data,
    tree: trainRegressionTree(data.train, { maxDepth }),
    forest: trainRegressionForest(data.train, { nTrees: 50, maxDepth, seed: 1 })
  };
}

function plot({ data, tree, forest }, k) {
  const W = 600, H = 320, pad = 28, low = -2.2, high = 2.2;
  const x = v => pad + (v / SINE_DOMAIN[1]) * (W - pad - 8);
  const y = v => H - 22 - ((Math.max(low, Math.min(high, v)) - low) / (high - low)) * (H - 34);
  const xs = Array.from({ length: 301 }, (_, i) => (i / 300) * SINE_DOMAIN[1]);
  const curve = (predict, stroke, width, extra = "") => `<path d="${xs.map((v, i) => `${i ? "L" : "M"}${x(v).toFixed(1)} ${y(predict(v)).toFixed(1)}`).join(" ")}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra} />`;
  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Pontos de treino, árvore comum e média de ${k} árvores">
      ${[-1, 0, 1].map(t => `<line x1="${pad}" y1="${y(t)}" x2="${W - 8}" y2="${y(t)}" stroke="rgba(148,163,184,0.3)" /><text x="${pad - 5}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="${GRAY}">${t}</text>`).join("")}
      ${data.train.map(p => `<circle cx="${x(p.x).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="2.6" fill="${GRAY}" />`).join("")}
      ${forest.trees.slice(0, Math.min(k, 6)).map(t => curve(v => predictRegression(t, v), INDIGO, 1, 'opacity="0.22"')).join("")}
      ${curve(v => predictRegression(tree, v), AMBER, 1.6, 'stroke-dasharray="5 4"')}
      ${curve(v => predictRegressionForest(forest, v, k), INDIGO, 2.8)}
      <text x="${pad}" y="${H - 5}" font-size="11.5" fill="${GRAY}">grossa: média · tracejada: árvore comum · finas: até 6 árvores bootstrap · pontos: treino</text>
    </svg>
  `;
}

export function regressionForestStation() {
  const cache = new Map();
  return {
    id: "demo-rf-regressao",
    title: "Regressão: a média das árvores",
    intro: intro("Quando o alvo é um número, cada árvore dá um valor e a floresta responde com a <strong>média</strong>. Aqui há um só atributo, então não há o que sortear nos nós: o que se vê é o efeito do bagging."),
    stage: `
      <div id="rf-regression-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("rf-regression-noise", "Ruído", REGRESSION_NOISE)}
          ${chips("rf-regression-depth", "max_depth", [["2", 2], ["5", 5], ["none", "sem limite"]])}
          ${chips("rf-regression-k", "Árvores na média", [[1, 1], [5, 5], [50, 50]])}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-8 space-y-2">
            <div id="rf-regression-plot" class="fit-svg ${BOX_CLASS}"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-4 space-y-2">
            <div id="rf-regression-metrics" class="grid grid-cols-2 gap-2" aria-live="polite"></div>
            <p class="text-sm text-slate-600 dark:text-slate-300">Sem limite e sem pontos de mesmo <em>x</em>, a árvore comum passa por todos os pontos de treino e copia o ruído. A média de árvores de amostras diferentes atenua os saltos isolados. MSE menor é melhor.</p>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let noise = "0.3";
      let depth = "none";
      let k = 50;

      function render() {
        const key = `${noise}|${depth}`;
        if (!cache.has(key)) cache.set(key, regressionModel(Number(noise), depth));
        const model = cache.get(key);
        pressChips(root, "rf-regression-noise", noise);
        pressChips(root, "rf-regression-depth", depth);
        pressChips(root, "rf-regression-k", k);
        $("#rf-regression-plot").innerHTML = plot(model, k);
        const treePredict = v => predictRegression(model.tree, v);
        const forestPredict = v => predictRegressionForest(model.forest, v, k);
        const score = (points, predict) => decimal(regressionScores(points, predict).mse, 3);
        $("#rf-regression-metrics").innerHTML =
          metric("Árvore: treino", score(model.data.train, treePredict), "MSE")
          + metric("Árvore: teste", score(model.data.test, treePredict), "MSE")
          + metric("Média: treino", score(model.data.train, forestPredict), "MSE")
          + metric("Média: teste", score(model.data.test, forestPredict), "MSE");
      }

      bindChips(root, "rf-regression-noise", value => { noise = value; render(); });
      bindChips(root, "rf-regression-depth", value => { depth = value; render(); });
      bindChips(root, "rf-regression-k", value => { k = Number(value); render(); });
      return render;
    }
  };
}
