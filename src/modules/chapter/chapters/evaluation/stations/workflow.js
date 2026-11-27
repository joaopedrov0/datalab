// Estação: as etapas de construção de um modelo e quais dados cada uma pode usar.

import { STAGE_CLASS, BAR_CLASS, BOX_CLASS, intro, chipGroup, onChips, syncChips } from "../ui.js";
import { WORKFLOW_STEPS, DATA_BLOCKS } from "../workflowData.js";

const USE_STYLE = {
  usa: "background:rgba(79,70,229,0.16);border-color:#4f46e5",
  valida: "background:rgba(217,119,6,0.18);border-color:#d97706",
  lacrado: "background:transparent;border-color:#94a3b8;border-style:dashed"
};

// O mesmo papel visual recebe nomes diferentes conforme o bloco.
function useName(use, blockId) {
  if (use === "lacrado") return "guardado, não é tocado";
  if (use === "usa") return "em uso";
  if (blockId === "validation") return "mede a rodada";
  return blockId === "test" ? "exame final" : "recebem previsões";
}

export function workflowStation() {
  return {
    id: "demo-eval-etapas",
    title: "Do dado bruto à predição",
    intro: intro(
      "Construir um modelo é uma sequência de etapas, e uma pergunta protege a avaliação: <em>quais linhas esta etapa pode enxergar?</em> Percorra as etapas e acompanhe os blocos."
    ),
    stage: `
      <div id="eval-workflow-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("Etapa", "data-eval-step", WORKFLOW_STEPS.map((s, i) => [String(i), `${i + 1}. ${s.chip}`]))}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <span class="text-xs text-slate-500">Dados nesta etapa</span>
            <div id="eval-workflow-blocks" class="space-y-1.5" aria-live="polite"></div>
          </div>
          <div id="eval-workflow-detail" class="fit-col fit-scroll lg:col-span-7 space-y-2" aria-live="polite"></div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let index = 0;

      function render() {
        const step = WORKFLOW_STEPS[index] || WORKFLOW_STEPS[0];
        syncChips(root, "data-eval-step", value => Number(value) === index);

        $("#eval-workflow-blocks").innerHTML = DATA_BLOCKS.map(block => {
          const use = step.uses[block.id];
          if (!use) return "";
          return `<div class="p-2.5 rounded-lg border-2 text-xs" style="${USE_STYLE[use]}">
            <span class="flex flex-wrap justify-between gap-2"><strong>${block.name}</strong><span class="uppercase tracking-wider text-[10px]">${useName(use, block.id)}</span></span>
            <span class="block text-slate-500">${block.detail}</span>
          </div>`;
        }).join("");

        $("#eval-workflow-detail").innerHTML = `
          <h4 class="text-sm font-bold text-slate-900 dark:text-white">${step.title}</h4>
          <p class="text-sm text-slate-600 dark:text-slate-300">${step.what}</p>
          <ul class="text-sm list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">${step.items.map(item => `<li>${item}</li>`).join("")}</ul>
          <div class="${BOX_CLASS} text-sm"><strong>Erro comum:</strong> ${step.pitfall}</div>
        `;
      }

      onChips(root, "data-eval-step", value => {
        index = Number(value) || 0;
        render();
      });

      return render;
    }
  };
}
