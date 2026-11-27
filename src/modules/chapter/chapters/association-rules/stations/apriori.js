// Estação: o Apriori passo a passo (juntar, podar, contar, filtrar).

import { apriori, searchSpace } from "../../../../../engine/associationRules.js";
import { ITEMS, RECEIPTS, namesOf, nameOf } from "../data.js";
import { STAGE_CLASS, BAR_CLASS, PANEL_CLASS, intro, percent, onChoice, markPressed } from "../ui.js";

export const APRIORI_THRESHOLDS = [2, 3, 4];

// Cada nível vira um passo de geração com poda e, se sobrar candidato, um de contagem.
export function aprioriSteps(result) {
  const steps = result.levels.flatMap(level => [
    { type: "generate", level },
    ...(level.candidates.length ? [{ type: "count", level }] : [])
  ]);
  return [...steps, { type: "end" }];
}

const generateText = level => level.k === 1
  ? "No primeiro nível, cada item da base é um candidato."
  : level.k === 2
    ? "Junção: todo par formado por dois itens de L1. Um par com item não frequente nem chega a ser gerado."
    : `Junção: unem-se dois conjuntos de L${level.k - 1} que, com os itens em ordem alfabética, só diferem no último. Poda: sai, antes da contagem, quem tem um subconjunto de tamanho ${level.k - 1} fora de L${level.k - 1}.`;

export function aprioriStation() {
  return {
    id: "demo-assoc-apriori",
    title: "Apriori passo a passo",
    intro: intro("O Apriori avança por tamanho: gera candidatos a partir dos frequentes do nível anterior, poda, percorre os recibos para contar e guarda quem atingiu o mínimo."),
    stage: `
      <div id="assoc-apriori-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <span class="text-slate-500">Mínimo de recibos:</span>
          <div class="inline-flex gap-1" role="group" aria-label="Mínimo de recibos">
            ${APRIORI_THRESHOLDS.map(t => `<button type="button" data-assoc-ap-min="${t}" class="chip">${t}</button>`).join("")}
          </div>
          <button type="button" id="assoc-ap-prev" class="chip">Passo anterior</button>
          <button type="button" id="assoc-ap-next" class="chip">Próximo passo</button>
          <span id="assoc-ap-position" class="font-mono text-slate-500"></span>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-4">
            <span class="block text-xs text-slate-500">Os ${RECEIPTS.length} recibos</span>
            <ol class="text-xs space-y-0.5">${RECEIPTS.map((r, i) => `<li><span class="font-mono text-slate-500">${i + 1}.</span> ${r.map(nameOf).join(", ")}</li>`).join("")}</ol>
          </div>
          <div id="assoc-ap-step" class="fit-col fit-scroll lg:col-span-8 space-y-2" aria-live="polite"></div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let minCount = 3;
      let step = 0;

      function table(rows) {
        return `<table class="w-full text-xs">
          <thead><tr class="border-b border-slate-300 dark:border-slate-700 text-left"><th class="py-1">Candidato</th><th>Recibos</th><th>Situação</th></tr></thead>
          <tbody>${rows.map(([name, count, state, strong]) => `<tr class="border-b border-slate-100 dark:border-slate-800 ${strong ? "font-semibold" : ""}"><td class="py-0.5">${name}</td><td class="font-mono">${count}</td><td>${state}</td></tr>`).join("")}</tbody>
        </table>`;
      }

      function render() {
        markPressed(root, "data-assoc-ap-min", minCount);
        const result = apriori(RECEIPTS, { minCount });
        const steps = aprioriSteps(result);
        step = Math.min(step, steps.length - 1);
        const current = steps[step];
        $("#assoc-ap-position").textContent = `passo ${step + 1} de ${steps.length}`;
        $("#assoc-ap-prev").disabled = step === 0;
        $("#assoc-ap-next").disabled = step === steps.length - 1;
        const countedSoFar = steps.slice(0, step + 1).reduce((total, s) => total + (s.type === "count" ? s.level.candidates.length : 0), 0);

        let body;
        if (current.type === "end") {
          body = `
            <h4 class="text-sm font-bold text-slate-900 dark:text-white">Fim: ${result.frequent.length} conjuntos frequentes</h4>
            <p class="text-xs">Não resta candidato maior para contar.</p>
            ${result.levels.filter(l => l.frequent.length).map(l => `<p class="text-xs"><strong>L${l.k}:</strong> ${l.frequent.map(f => `{${namesOf(f.items)}} (${f.count})`).join("; ")}</p>`).join("")}
          `;
        } else {
          const { level, type } = current;
          const pruned = level.pruned.map(p => [namesOf(p.items), "-", `podado: {${namesOf(p.missing)}} não é frequente`, false]);
          if (type === "generate") {
            const rows = [...level.candidates.map(c => [namesOf(c.items), "?", "a contar", false]), ...pruned];
            body = `
              <h4 class="text-sm font-bold text-slate-900 dark:text-white">Nível ${level.k}: gerar os candidatos C${level.k}</h4>
              <p class="text-xs">${generateText(level)}</p>
              ${table(rows)}
            `;
          } else {
            body = `
              <h4 class="text-sm font-bold text-slate-900 dark:text-white">Nível ${level.k}: contar e filtrar</h4>
              <p class="text-xs">Uma leitura da base conta os candidatos que sobraram. L${level.k} guarda os presentes em pelo menos ${minCount} recibos (suporte de ${percent(minCount / result.n)}).</p>
              ${table(level.candidates.map(c => [namesOf(c.items), c.count, c.frequent ? `✓ entra em L${level.k}` : "× abaixo do mínimo", c.frequent]))}
            `;
          }
        }

        $("#assoc-ap-step").innerHTML = `${body}
          <p class="text-sm ${PANEL_CLASS}">Conjuntos contados até aqui: <strong>${countedSoFar}</strong>. Uma busca exaustiva contaria ${searchSpace(ITEMS.length).itemsets}.</p>`;
      }

      onChoice(root, "data-assoc-ap-min", value => {
        minCount = Number(value) || minCount;
        step = 0;
        render();
      });
      $("#assoc-ap-prev").addEventListener("click", () => {
        step = Math.max(0, step - 1);
        render();
      });
      $("#assoc-ap-next").addEventListener("click", () => {
        step += 1;
        render();
      });

      return render;
    }
  };
}
