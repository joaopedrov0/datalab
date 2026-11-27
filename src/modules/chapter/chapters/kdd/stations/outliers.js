// Estação interativa: apontar valores fora do padrão e decidir caso a caso.

import { ROOM_PRICES, PRICE_FACTS, OUTLIER_METHODS, flagOutliers, applyDecisions, describeColumn, boxStats } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, card, note, caption, num, svg, text, boxShape, INDIGO, RED } from "../ui.js";

const DECISIONS = [["manter", "Manter"], ["corrigir", "Corrigir"], ["remover", "Remover"]];

export function outliersStation() {
  return {
    id: "kdd-fora-do-padrao",
    title: "Valores fora do padrão",
    intro: intro("Há 24 diárias fictícias de quartos de uma mesma região. Compare as formas de apontar suspeitos e faça a inspeção humana: leia cada ficha e decida. Estar fora do padrão não é o mesmo que estar errado."),
    stage: stage("kdd-fora-do-padrao-stage",
      chipGroup("data-kdd-detect", OUTLIER_METHODS, "Como apontar") + `<button type="button" id="kdd-out-reset" class="text-indigo-600 dark:text-indigo-400 hover:underline">Desfazer decisões</button>`,
      `<div>
        ${caption("Eixo comprimido (raiz quadrada), em reais. Quadrado vermelho: apontado pela regra. No boxplot, círculos ficam além de 1,5 × IQR.")}
        <div id="kdd-out-plot"></div>
      </div>
      <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-out-inspect" class="fit-col fit-scroll lg:col-span-7 space-y-1.5"></div>
        <div id="kdd-out-stats" class="fit-col fit-scroll lg:col-span-5 space-y-2" aria-live="polite"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let method = "tukey";
      let decisions = {};

      function render() {
        pressChips(root, "data-kdd-detect", id => id === method);
        const values = applyDecisions(ROOM_PRICES, decisions);
        const flagged = flagOutliers(values, method);
        const stats = describeColumn(values);
        const before = describeColumn(ROOM_PRICES);

        const W = 900, H = 112, max = Math.sqrt(2200);
        const x = v => 20 + (Math.sqrt(v) / max) * (W - 40);
        $("#kdd-out-plot").innerHTML = svg(W, H, "Pontos e boxplot das diárias",
          values.map((v, i) => flagged.includes(v)
            ? `<rect x="${x(v) - 5}" y="${6 + (i % 3) * 10}" width="10" height="10" fill="${RED}" />`
            : `<circle cx="${x(v)}" cy="${11 + (i % 3) * 10}" r="4" fill="${INDIGO}" fill-opacity="0.7" />`).join("")
          + boxShape(boxStats(values), x, 54, 26)
          + [20, 75, 200, 500, 1000, 2100].map(v => text(x(v), H - 8, num(v), { size: 12 })).join(""));

        const suspects = Object.keys(PRICE_FACTS).map(Number).sort((a, b) => b - a);
        $("#kdd-out-inspect").innerHTML = caption("Inspeção humana. As fichas simulam a consulta ao anúncio original.")
          + suspects.map(value => `
            <div class="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs flex flex-wrap items-center gap-2">
              <strong class="font-mono w-12">${num(value)}</strong>
              <span class="flex-1 min-w-[12rem] text-slate-600 dark:text-slate-300">${PRICE_FACTS[value].note}</span>
              <span class="flex gap-1" role="group" aria-label="Decisão para ${value}">
                ${DECISIONS.filter(([id]) => id !== "corrigir" || PRICE_FACTS[value].verdict === "erro").map(([id, label]) => `<button type="button" data-kdd-decide="${value}:${id}" class="chip" aria-pressed="${(decisions[value] ?? "manter") === id}">${label}</button>`).join("")}
              </span>
            </div>`).join("");

        $("#kdd-out-stats").innerHTML = `
          ${note(`<strong>Regra:</strong> ${OUTLIER_METHODS.find(m => m.id === method)?.rule}. Apontados agora: <strong>${flagged.length ? flagged.map(v => num(v)).join(", ") : "nenhum"}</strong>.`)}
          <div class="grid grid-cols-3 gap-2">
            ${card("Média", num(stats.mean), `era ${num(before.mean)}`)}
            ${card("Mediana", num(stats.median, 1), `era ${num(before.median, 1)}`)}
            ${card("Desvio padrão", num(stats.std), `era ${num(before.std)}`)}
          </div>
          ${method === "z" ? note("O 2.100 aumenta tanto o desvio padrão que o 960 deixa de parecer distante. Isso se chama mascaramento: corrija o 2.100 e veja o que a regra passa a apontar.") : ""}
        `;

        root.querySelectorAll("[data-kdd-decide]").forEach(button => {
          button.addEventListener("click", () => {
            const [value, decision] = button.getAttribute("data-kdd-decide").split(":");
            if (!decision) return;
            decisions[value] = decision;
            render();
          });
        });
      }

      onChips(root, "data-kdd-detect", id => { method = id || method; render(); });
      $("#kdd-out-reset").addEventListener("click", () => { decisions = {}; render(); });
      return render;
    }
  };
}
