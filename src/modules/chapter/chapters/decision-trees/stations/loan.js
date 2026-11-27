// Estação interativa: a ideia de árvore em uma base de cinco clientes.
// Cores seguem a árvore: classe 0 em índigo, classe 1 em âmbar.

import { computeClassCounts, evaluateSplit, trainDecisionTree, predictWithPath } from "../../../../../engine/decisionTree.js";
import { buildSvgTreeMarkup } from "../treeSvg.js";
import { LOAN_CLIENTS, COUNTER_EXAMPLE, describeQuestion } from "../loanData.js";

// Perguntas candidatas: estado civil e os pontos médios entre rendas observadas.
export function loanCandidates(clients) {
  const incomes = [...new Set(clients.map(c => c.y))].sort((a, b) => a - b);
  return [
    { feature: "x", threshold: 0.5 },
    ...incomes.slice(1).map((income, i) => ({ feature: "y", threshold: (incomes[i] + income) / 2 }))
  ];
}

const maritalLabel = x => (x === 1 ? "Casado" : "Solteiro");
const decisionLabel = label => (label === 1 ? "Aprovado" : "Negado");

export function loanStation() {
  return {
    id: "demo-emprestimo",
    title: "O que é uma árvore de decisão",
    intro: `
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
        Uma árvore decide fazendo perguntas em sequência. Escolha a primeira pergunta para este banco, compare quanto cada uma organiza os clientes e veja a árvore completa classificar alguém novo.
      </p>
    `,
    stage: `
      <div id="loan-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="fit-col fit-scroll space-y-3">
            <table class="w-full text-xs text-left">
              <thead class="text-[10px] uppercase tracking-wider text-slate-400">
                <tr><th class="py-1">Cliente</th><th>Estado civil</th><th>Renda</th><th>Empréstimo</th></tr>
              </thead>
              <tbody id="loan-rows" class="font-mono"></tbody>
            </table>
            <label class="flex items-center gap-2 text-xs cursor-pointer">
              <input id="loan-extra" type="checkbox" class="accent-indigo-600">
              <span>Incluir um 6º cliente: casado, R$ 1500, <strong>negado</strong></span>
            </label>
            <div>
              <span class="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5">Qual deve ser a primeira pergunta? (ganho de Gini)</span>
              <div id="loan-candidates" class="space-y-1"></div>
            </div>
            <div id="loan-split" class="text-xs space-y-1.5" aria-live="polite"></div>
          </div>

          <div class="fit-col space-y-3">
            <span class="text-xs text-slate-500">Árvore completa treinada com estes clientes</span>
            <div id="loan-tree" class="fit-svg rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-2"></div>
            <div class="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs space-y-2">
              <span class="font-semibold text-slate-800 dark:text-slate-200">Novo cliente</span>
              <div class="flex flex-wrap items-center gap-3">
                <select id="loan-new-marital" class="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="0">Solteiro</option>
                  <option value="1" selected>Casado</option>
                </select>
                <label class="flex items-center gap-2">
                  <span class="text-slate-500">Renda</span>
                  <input id="loan-new-income" type="range" min="500" max="6000" step="250" value="1000" class="w-32 accent-indigo-600">
                  <span id="loan-new-income-val" class="font-mono font-bold text-indigo-600 dark:text-indigo-400"></span>
                </label>
              </div>
              <p id="loan-verdict" aria-live="polite"></p>
            </div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let includeExtra = false;
      let chosen = 0;

      function render() {
        const clients = includeExtra ? [...LOAN_CLIENTS, COUNTER_EXAMPLE] : LOAN_CLIENTS;
        const candidates = loanCandidates(clients).map(c => ({ ...c, split: evaluateSplit(clients, c.feature, c.threshold) }));
        chosen = Math.min(chosen, candidates.length - 1);
        const bestGain = Math.max(...candidates.map(c => c.split.gain));
        const winners = candidates.filter(c => bestGain - c.split.gain < 1e-9);

        $("#loan-rows").innerHTML = clients.map((c, i) => `
          <tr class="border-t border-slate-100 dark:border-slate-800">
            <td class="py-1">${i + 1}</td><td>${maritalLabel(c.x)}</td><td>R$ ${c.y}</td>
            <td class="font-bold ${c.label ? "text-amber-700 dark:text-amber-400" : "text-indigo-600 dark:text-indigo-400"}">${decisionLabel(c.label)}</td>
          </tr>
        `).join("");

        $("#loan-candidates").innerHTML = candidates.map((c, i) => `
          <button type="button" data-loan-candidate="${i}" aria-pressed="${i === chosen}" class="loan-candidate">
            <span class="w-36 text-left shrink-0">${describeQuestion(c)}</span>
            <span class="flex-1 h-2 rounded bg-slate-200 dark:bg-slate-700 overflow-hidden"><span class="block h-full bg-indigo-600" style="width:${(c.split.gain / 0.5) * 100}%"></span></span>
            <span class="font-mono w-12 text-right">${c.split.gain.toFixed(3)}</span>
          </button>
        `).join("");

        $("#loan-candidates").querySelectorAll("[data-loan-candidate]").forEach(button => {
          button.addEventListener("click", () => {
            chosen = Number(button.getAttribute("data-loan-candidate"));
            render();
          });
        });

        const { split } = candidates[chosen];
        const describeSide = (title, points, giniValue) => {
          const { c0, c1 } = computeClassCounts(points);
          return `<p><strong>${title}:</strong> ${c1} aprovado(s), ${c0} negado(s), Gini ${giniValue.toFixed(3)}</p>`;
        };
        const tie = winners.length > 1
          ? `<p class="text-amber-700 dark:text-amber-400">Empate no maior ganho: ${winners.map(describeQuestion).join(" e ")}. O algoritmo precisa de um critério de desempate, e árvores diferentes podem sair dos mesmos dados.</p>`
          : "";
        $("#loan-split").innerHTML = `
          ${describeSide("Sim", split.left, split.leftImpurity)}
          ${describeSide("Não", split.right, split.rightImpurity)}
          <p class="font-mono">Gini antes ${split.parentImpurity.toFixed(3)} → depois ${split.weightedImpurity.toFixed(3)}</p>
          ${tie}
        `;

        const tree = trainDecisionTree(clients, { maxDepth: 4, bounds: { xMin: 0, xMax: 1, yMin: 0, yMax: 6000 } });
        const sample = { x: Number($("#loan-new-marital").value || 1), y: Number($("#loan-new-income").value || 1000) };
        const trace = predictWithPath(tree, sample);

        $("#loan-tree").innerHTML = buildSvgTreeMarkup(tree, {
          classNames: ["Negado", "Aprovado"],
          highlightPath: trace.path,
          formatRule: describeQuestion,
          width: 520,
          height: 270
        });

        $("#loan-new-income-val").textContent = `R$ ${sample.y}`;
        const sameStatus = clients.filter(c => c.x === sample.x);
        $("#loan-verdict").innerHTML = `
          ${maritalLabel(sample.x)} com R$ ${sample.y}: <strong>${decisionLabel(trace.prediction)}</strong>.
          <span class="text-slate-500">A base tem ${sameStatus.length} cliente(s) com esse estado civil. Com tão poucos exemplos, a regra reflete a amostra, não uma política de crédito.</span>
        `;
      }

      $("#loan-extra").addEventListener("change", e => {
        includeExtra = e.target.checked;
        render();
      });
      $("#loan-new-marital").addEventListener("change", render);
      $("#loan-new-income").addEventListener("input", render);

      return render;
    }
  };
}
