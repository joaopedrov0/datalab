// Estação: aprendizagem supervisionada e não supervisionada sobre a mesma tabela.

import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, intro, chipGroup, onChips, syncChips } from "../ui.js";
import { ALGORITHMS, STUDENT_TABLE, LEARNING_GOALS } from "../learningData.js";

const ROLE_STYLE = {
  alvo: "bg-amber-100 dark:bg-amber-900/40 font-bold",
  atributo: "bg-indigo-50 dark:bg-indigo-900/30",
  fora: "opacity-50"
};

export function learningStation() {
  return {
    id: "demo-eval-aprendizagem",
    title: "Com resposta ou sem resposta",
    intro: intro(
      "Um modelo aprende com exemplos antigos para decidir sobre exemplos novos. A mesma tabela vira problemas diferentes conforme o que se quer obter. Escolha o objetivo e veja o papel de cada coluna."
    ),
    stage: `
      <div id="eval-learning-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Objetivo", "data-eval-goal", LEARNING_GOALS.map(g => [g.id, g.chip]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-7 space-y-2">
            <p class="text-xs text-slate-500">Cada linha é uma <strong>instância</strong> (observação). Cada coluna usada para prever é um <strong>atributo</strong> (<em>feature</em>, dimensão ou variável explicativa). A coluna a prever é o <strong>alvo</strong> (variável resposta ou dependente, <em>target</em>; na classificação, classe ou <em>label</em>).</p>
            <div id="eval-learning-table" class="overflow-x-auto"></div>
            <div id="eval-learning-verdict" class="${BOX_CLASS} text-sm" aria-live="polite"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">Algoritmos frequentes (marcados: atendem ao objetivo)</span>
            <ul id="eval-learning-algorithms" class="grid grid-cols-2 gap-1 text-xs"></ul>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let goalId = LEARNING_GOALS[0].id;

      function render() {
        const goal = LEARNING_GOALS.find(g => g.id === goalId) || LEARNING_GOALS[0];
        syncChips(root, "data-eval-goal", value => value === goal.id);
        const cells = (row, extra) => STUDENT_TABLE.columns.map(c => `
          <td class="px-2 py-0.5 border ${extra} font-mono ${ROLE_STYLE[goal.roles[c.key]]}">${goal.roles[c.key] === "alvo" && row === STUDENT_TABLE.newRow ? "?" : row[c.key]}</td>`).join("");

        $("#eval-learning-table").innerHTML = `
          <table class="w-full text-xs text-center border-collapse">
            <thead>
              <tr>${STUDENT_TABLE.columns.map(c => `
                <th class="px-2 py-1 border border-slate-200 dark:border-slate-700 ${ROLE_STYLE[goal.roles[c.key]]}">
                  ${c.label}<span class="block text-[10px] font-normal uppercase tracking-wider">${goal.roles[c.key]}</span>
                </th>`).join("")}</tr>
            </thead>
            <tbody>
              ${STUDENT_TABLE.rows.map(row => `<tr>${cells(row, "border-slate-200 dark:border-slate-700")}</tr>`).join("")}
              <tr>${cells(STUDENT_TABLE.newRow, "border-dashed border-slate-400")}</tr>
            </tbody>
          </table>
          <span class="block text-[11px] text-slate-500 mt-1">Dados fictícios. A última linha, tracejada, é um aluno que ainda não terminou o curso.</span>
        `;

        $("#eval-learning-verdict").innerHTML = `<strong>${goal.kind}: ${goal.problem}.</strong> ${goal.explanation}`;

        $("#eval-learning-algorithms").innerHTML = ALGORITHMS.map(a => {
          const active = a.problems.includes(goal.problemId);
          return `<li class="rank-row ${active ? "is-planted" : "border-slate-200 dark:border-slate-800"}" style="flex-direction:column;align-items:flex-start;gap:0">
            <span>${active ? "▸ " : ""}${a.name}</span>
            <span class="text-[10px] font-normal text-slate-500">${a.label} &middot; ${a.supervised ? "supervisionado" : "não supervisionado"}</span>
          </li>`;
        }).join("");
      }

      onChips(root, "data-eval-goal", value => {
        goalId = value;
        render();
      });

      return render;
    }
  };
}
