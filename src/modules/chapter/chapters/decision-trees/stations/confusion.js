// Estação interativa: matriz de confusão da árvore nos dados de teste.

import { generatePresetDataset, trainDecisionTree, predictWithPath } from "../../../../../engine/decisionTree.js";
import { confusionCounts, confusionCell, classificationMetrics } from "../../../../../engine/metrics.js";

const CELLS = {
  tp: { name: "Verdadeiro positivo", hint: "era Risco e a árvore alertou" },
  fp: { name: "Falso positivo", hint: "era Aprovado e a árvore alertou" },
  fn: { name: "Falso negativo", hint: "era Risco e passou sem alerta" },
  tn: { name: "Verdadeiro negativo", hint: "era Aprovado e passou" }
};

const percent = value => `${(value * 100).toFixed(1)}%`;

export function confusionStation() {
  return {
    id: "demo-matriz-confusao",
    title: "Matriz de Confusão no Teste",
    intro: `
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
        A acurácia conta acertos, mas não diz <em>quais</em> erros a árvore comete. Aqui a classe positiva é <strong>Risco</strong>. Mude a profundidade e clique em uma célula para localizar os clientes correspondentes.
      </p>
    `,
    stage: `
      <div id="confusion-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div class="flex flex-wrap items-center gap-4 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
          <label class="flex items-center gap-2">
            <span class="text-slate-500">Profundidade máx.</span>
            <input id="cm-depth" type="range" min="1" max="7" value="3" class="w-32 accent-indigo-600">
            <span id="cm-depth-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400">3</span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input id="cm-baseline" type="checkbox" class="accent-indigo-600">
            <span>Trocar a árvore por um "modelo" que nunca alerta</span>
          </label>
        </div>

        <div class="fit-grid grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="fit-col space-y-2">
            <span class="text-xs text-slate-500">42 clientes de teste. Cor: classe real (índigo = Aprovado, âmbar = Risco). Contorno vermelho: erro.</span>
            <div class="fit-canvas rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <canvas id="cm-canvas" width="460" height="330" class="w-full h-auto block" style="--ratio: 1.394"></canvas>
            </div>
          </div>

          <div class="fit-col fit-scroll space-y-3">
            <div class="grid grid-cols-[auto_1fr_1fr] gap-1.5 text-center text-xs items-stretch">
              <span></span>
              <span class="text-slate-500 font-semibold">Previsto: Risco</span>
              <span class="text-slate-500 font-semibold">Previsto: Aprovado</span>
              <span class="self-center text-slate-500 font-semibold text-right">Real: Risco</span>
              <button type="button" data-cm-cell="tp" class="cm-cell"></button>
              <button type="button" data-cm-cell="fn" class="cm-cell"></button>
              <span class="self-center text-slate-500 font-semibold text-right">Real: Aprovado</span>
              <button type="button" data-cm-cell="fp" class="cm-cell"></button>
              <button type="button" data-cm-cell="tn" class="cm-cell"></button>
            </div>
            <p id="cm-selection" class="text-xs text-slate-500" aria-live="polite"></p>
            <dl id="cm-metrics" class="grid grid-cols-2 gap-2 text-xs"></dl>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const dataset = generatePresetDataset("credit", 0.12, 101);
      let depth = 3;
      let neverAlert = false;
      let selected = null;

      function draw(tree, predicted) {
        const canvas = $("#cm-canvas");
        if (!canvas || typeof canvas.getContext !== "function") return;
        const ctx = canvas.getContext("2d");
        const w = canvas.width || 460;
        const h = canvas.height || 330;
        ctx.clearRect(0, 0, w, h);

        (function regions(node) {
          if (!node.isLeaf) {
            regions(node.left);
            regions(node.right);
            return;
          }
          const alert = !neverAlert && node.prediction === 1;
          ctx.fillStyle = alert ? "rgba(217,119,6,0.14)" : "rgba(79,70,229,0.10)";
          const b = node.bounds;
          ctx.fillRect(b.xMin * w, (1 - b.yMax) * h, (b.xMax - b.xMin) * w, (b.yMax - b.yMin) * h);
        })(tree);

        dataset.test.forEach((point, i) => {
          const cell = confusionCell(point.label, predicted[i]);
          const isError = cell === "fp" || cell === "fn";
          ctx.save();
          ctx.globalAlpha = selected && selected !== cell ? 0.15 : 1;
          ctx.beginPath();
          ctx.arc(point.x * w, (1 - point.y) * h, selected === cell ? 8 : 6, 0, Math.PI * 2);
          ctx.fillStyle = point.label === 0 ? "#4f46e5" : "#d97706";
          ctx.fill();
          ctx.lineWidth = isError ? 3 : 1.2;
          ctx.strokeStyle = isError ? "#dc2626" : "#ffffff";
          ctx.stroke();
          ctx.restore();
        });
      }

      function render() {
        const tree = trainDecisionTree(dataset.train, { maxDepth: depth, minSamplesSplit: 4 });
        const actual = dataset.test.map(p => p.label);
        const predicted = dataset.test.map(p => (neverAlert ? 0 : predictWithPath(tree, p).prediction));
        const counts = confusionCounts(actual, predicted);
        const m = classificationMetrics(counts);

        $("#cm-depth-val").textContent = String(depth);

        root.querySelectorAll("[data-cm-cell]").forEach(button => {
          const key = button.getAttribute("data-cm-cell");
          button.className = `cm-cell ${key === "tp" || key === "tn" ? "is-hit" : "is-miss"}`;
          button.setAttribute("aria-pressed", String(selected === key));
          button.innerHTML = `<span class="block text-2xl font-bold font-mono">${counts[key]}</span><span class="block text-[10px] uppercase tracking-wider">${CELLS[key]?.name || ""}</span>`;
        });
        $("#cm-selection").textContent = selected
          ? `${CELLS[selected].name}: ${CELLS[selected].hint}. Clique de novo para ver todos.`
          : "Clique em uma célula para destacar os clientes no gráfico.";

        const flagged = counts.tp + counts.fp;
        const risky = counts.tp + counts.fn;
        const cards = [
          ["Acurácia", percent(m.accuracy), `(${counts.tp} + ${counts.tn}) / ${dataset.test.length}`],
          ["Precisão", percent(m.precision), flagged ? `${counts.tp} de ${flagged} alertas eram Risco` : "sem alertas: definida como 0"],
          ["Sensibilidade (recall)", percent(m.recall), `${counts.tp} de ${risky} riscos foram alertados`],
          ["F1", m.f1.toFixed(3), "média harmônica de precisão e recall"]
        ];
        $("#cm-metrics").innerHTML = cards.map(([name, value, detail]) => `
          <div class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <dt class="text-slate-500">${name}</dt>
            <dd class="font-mono font-bold text-base text-slate-900 dark:text-white">${value}</dd>
            <dd class="text-[11px] text-slate-500">${detail}</dd>
          </div>
        `).join("");

        draw(tree, predicted);
      }

      $("#cm-depth").addEventListener("input", e => {
        depth = Number(e.target.value);
        render();
      });
      $("#cm-baseline").addEventListener("change", e => {
        neverAlert = e.target.checked;
        render();
      });
      root.querySelectorAll("[data-cm-cell]").forEach(button => {
        button.addEventListener("click", () => {
          const key = button.getAttribute("data-cm-cell");
          selected = selected === key ? null : key;
          render();
        });
      });

      return render;
    }
  };
}
