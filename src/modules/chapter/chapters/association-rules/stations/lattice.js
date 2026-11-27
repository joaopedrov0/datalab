// Estação: o reticulado dos conjuntos e a propriedade anti-monotônica do suporte.

import { latticeStatus, supportCount, itemsetKey } from "../../../../../engine/associationRules.js";
import { ITEMS, RECEIPTS, nameOf, namesOf } from "../data.js";
import { STAGE_CLASS, BAR_CLASS, PANEL_CLASS, intro, onChoice, markPressed } from "../ui.js";

export const LATTICE_THRESHOLDS = [1, 2, 3, 4, 5, 6];

const short = items => items.map(id => nameOf(id)[0]).join("");
const STATE = {
  frequent: { mark: "✓", text: "frequente", css: "border-2 border-emerald-600 bg-emerald-50 dark:bg-emerald-950" },
  infrequent: { mark: "×", text: "contado e abaixo do mínimo", css: "border-2 border-amber-600 bg-amber-50 dark:bg-amber-950" },
  pruned: { mark: "–", text: "descartado sem contar", css: "border border-dashed border-slate-400 text-slate-500" }
};
const contains = (big, small) => small.every(item => big.includes(item));

export function latticeStation() {
  return {
    id: "demo-assoc-anti-monotonia",
    title: "A propriedade que permite podar",
    intro: intro("Acrescentar um item a um conjunto nunca aumenta o número de recibos que o contêm. Mude o mínimo e clique em um conjunto para ver o que está ligado a ele."),
    stage: `
      <div id="assoc-lattice-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <span class="text-slate-500">Mínimo de recibos:</span>
          <div class="inline-flex gap-1" role="group" aria-label="Mínimo de recibos">
            ${LATTICE_THRESHOLDS.map(t => `<button type="button" data-assoc-lat-min="${t}" class="chip">${t}</button>`).join("")}
          </div>
          <span class="text-slate-500">C = Café, L = Leite, M = Manteiga, P = Pão, S = Suco</span>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col fit-scroll lg:col-span-8 space-y-3">
            <div id="assoc-lat-grid" class="space-y-3"></div>
            <p class="text-xs text-slate-500">✓ frequente · × contado e abaixo do mínimo · – (tracejado) tem um subconjunto não frequente e nem precisa ser contado. Contorno azul-claro: contém o conjunto clicado ou está contido nele.</p>
          </div>
          <div id="assoc-lat-info" class="fit-col fit-scroll lg:col-span-4 space-y-2 text-sm" aria-live="polite"></div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let minCount = 3;
      let selected = itemsetKey(["leite", "manteiga"]);

      function render() {
        markPressed(root, "data-assoc-lat-min", minCount);
        const nodes = latticeStatus(RECEIPTS, ITEMS, minCount);
        const focus = nodes.find(node => itemsetKey(node.items) === selected) || nodes[0];

        const grid = $("#assoc-lat-grid");
        grid.innerHTML = ITEMS.map((_, level) => `
          <div class="flex flex-wrap items-center justify-center gap-1" role="group" aria-label="Conjuntos de tamanho ${level + 1}">
            ${nodes.filter(node => node.size === level + 1).map(node => {
              const state = STATE[node.status];
              const related = node !== focus && (contains(node.items, focus.items) || contains(focus.items, node.items));
              const ring = node === focus ? "outline:3px solid #4f46e5;outline-offset:1px" : related ? "outline:2px solid #0ea5e9" : "";
              return `<button type="button" data-assoc-lat-node="${node.items.join(",")}" class="w-14 py-1 rounded-md text-center text-xs leading-tight ${state.css}" style="${ring}" aria-pressed="${node === focus}" aria-label="${namesOf(node.items)}: ${state.text}">
                <span class="block font-bold">${short(node.items)}</span><span class="block font-mono">${state.mark} ${node.status === "pruned" ? "" : node.count}</span>
              </button>`;
            }).join("")}
          </div>
        `).join("");
        // Os botões são recriados a cada desenho, por isso recebem o clique aqui.
        grid.querySelectorAll("[data-assoc-lat-node]").forEach(button => {
          button.addEventListener("click", () => {
            selected = itemsetKey(button.getAttribute("data-assoc-lat-node").split(","));
            render();
          });
        });

        const supersets = nodes.filter(node => node.size > focus.size && contains(node.items, focus.items));
        const largest = Math.max(0, ...supersets.map(node => node.count));
        const counted = nodes.filter(node => node.status !== "pruned").length;
        const subsets = nodes.filter(node => node.size === focus.size - 1 && contains(focus.items, node.items));
        const count = supportCount(RECEIPTS, focus.items);
        $("#assoc-lat-info").innerHTML = `
          <h4 class="font-bold text-slate-900 dark:text-white">${namesOf(focus.items)}</h4>
          <p>Recibos que o contêm: <strong>${count}</strong> de ${RECEIPTS.length}${focus.status === "pruned" ? " (conferido aqui só para você; a poda dispensa essa conta)" : ""}. Situação: ${STATE[focus.status].text}.</p>
          ${subsets.length ? `<p class="text-xs">Tirando um item: ${subsets.map(node => `${short(node.items)} (${node.count})`).join(", ")}. Nenhum tem contagem menor que ${count}.</p>` : ""}
          <p class="text-xs">${supersets.length
            ? `Conjuntos maiores que o contêm: ${supersets.length}. A maior contagem entre eles é ${largest}, que não passa de ${count}.`
            : "Não há conjunto maior que o contenha."}</p>
          ${supersets.length && count < minCount ? `<p class="text-sm font-semibold">Como este conjunto ficou abaixo de ${minCount}, todos os que o contêm também ficam.</p>` : ""}
          <p class="text-sm ${PANEL_CLASS}">Com mínimo ${minCount}, basta contar <strong>${counted}</strong> dos ${nodes.length} conjuntos. Frequentes: ${nodes.filter(node => node.status === "frequent").length}.</p>
        `;
      }

      onChoice(root, "data-assoc-lat-min", value => {
        minCount = Number(value) || minCount;
        render();
      });

      return render;
    }
  };
}
