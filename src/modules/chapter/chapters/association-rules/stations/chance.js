// Estação: pares escolhidos pelo maior lift, medidos de novo em recibos que não participaram.

import { replicatePairRules, itemsetKey } from "../../../../../engine/associationRules.js";
import { chanceReceipts, freshSeed, CHANCE_SIZES, CHANCE_SEEDS, CHANCE_LINK, CHANCE_PRODUCTS, namesOf, nameOf } from "../data.js";
import { STAGE_CLASS, BAR_CLASS, PANEL_CLASS, intro, decimal, integer, onChoice, markPressed } from "../ui.js";

const W = 760;
const ROW = 38;
const LEFT = 230;
const RIGHT = 20;

export const isPlantedPair = rule =>
  itemsetKey([...rule.antecedent, ...rule.consequent]) === itemsetKey([CHANCE_LINK.from, CHANCE_LINK.to]);

export const chanceRows = (size, seed) => replicatePairRules(chanceReceipts(size, seed), chanceReceipts(size, freshSeed(seed)));

export function chanceStation() {
  return {
    id: "demo-assoc-acaso",
    title: "Padrão ou coincidência?",
    intro: intro(`Entre ${CHANCE_PRODUCTS.length} produtos, escolhemos os seis pares de maior lift (vistos juntos em pelo menos 2 recibos). Depois medimos os mesmos pares numa segunda amostra, de igual tamanho, que não participou da escolha.`),
    stage: `
      <div id="assoc-chance-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          <span class="text-slate-500">Recibos em cada amostra:</span>
          <div class="inline-flex gap-1" role="group" aria-label="Recibos em cada amostra">
            ${CHANCE_SIZES.map(n => `<button type="button" data-assoc-ch-size="${n}" class="chip">${integer(n)}</button>`).join("")}
          </div>
          <button type="button" id="assoc-ch-resample" class="chip">Sortear outras amostras</button>
          <label class="flex items-center gap-2 ml-auto cursor-pointer"><input id="assoc-ch-reveal" type="checkbox" class="accent-indigo-600"><span>Revelar a única ligação real</span></label>
        </div>
        <span class="block text-xs text-slate-500">● círculo cheio: lift na amostra de descoberta. ◇ losango: lift do mesmo par na amostra nova. Linha tracejada: lift 1.</span>
        <div id="assoc-ch-chart" class="fit-svg"></div>
        <p id="assoc-ch-reading" class="text-sm ${PANEL_CLASS}" aria-live="polite"></p>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let size = CHANCE_SIZES[0];
      let seedIndex = 0;
      let reveal = false;

      function render() {
        markPressed(root, "data-assoc-ch-size", size);
        const rows = chanceRows(size, CHANCE_SEEDS[seedIndex]);
        const freshOf = rule => rule.fresh.lift ?? 0;
        const freshText = rule => (rule.fresh.lift === null ? "indefinido" : decimal(rule.fresh.lift));
        const maximum = Math.max(2, Math.ceil(Math.max(...rows.flatMap(r => [r.lift, freshOf(r)]))));
        const x = value => LEFT + (value / maximum) * (W - LEFT - RIGHT);
        const H = rows.length * ROW + 30;

        $("#assoc-ch-chart").innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="${rows.map(r => `${namesOf([...r.antecedent, ...r.consequent])}: lift ${decimal(r.lift)} na descoberta e ${freshText(r)} na amostra nova`).join("; ")}">
            ${Array.from({ length: maximum + 1 }, (_, t) => `<line x1="${x(t)}" y1="4" x2="${x(t)}" y2="${H - 24}" stroke="${t === 1 ? "#64748b" : "#94a3b8"}" stroke-opacity="${t === 1 ? 1 : 0.25}" stroke-width="${t === 1 ? 2 : 1}" stroke-dasharray="${t === 1 ? "6 4" : "0"}" /><text x="${x(t)}" y="${H - 6}" text-anchor="middle" font-size="13" fill="#94a3b8">${t}</text>`).join("")}
            ${rows.map((rule, i) => {
              const y = 20 + i * ROW;
              const planted = reveal && isPlantedPair(rule);
              const dx = x(freshOf(rule));
              return `
                ${planted ? `<rect x="2" y="${y - 17}" width="${W - 4}" height="34" rx="6" fill="#059669" fill-opacity="0.15" stroke="#059669" />` : ""}
                <text x="${LEFT - 14}" y="${y - 1}" text-anchor="end" font-size="14" font-weight="${planted ? 700 : 400}" fill="#64748b">${namesOf([...rule.antecedent, ...rule.consequent])}</text>
                <text x="${LEFT - 14}" y="${y + 14}" text-anchor="end" font-size="11" fill="#94a3b8">${planted ? "ligação real · " : ""}${decimal(rule.lift)} → ${freshText(rule)}</text>
                <line x1="${x(rule.lift)}" y1="${y}" x2="${dx}" y2="${y}" stroke="#94a3b8" stroke-width="2" />
                <circle cx="${x(rule.lift)}" cy="${y}" r="7" fill="#4f46e5" />
                <path d="M ${dx} ${y - 9} L ${dx + 9} ${y} L ${dx} ${y + 9} L ${dx - 9} ${y} Z" fill="#ffffff" fill-opacity="0.7" stroke="#d97706" stroke-width="3" />
              `;
            }).join("")}
          </svg>
        `;

        const dropped = rows.filter(r => freshOf(r) < r.lift).length;
        const below = rows.filter(r => freshOf(r) <= 1).length;
        $("#assoc-ch-reading").textContent = `Neste sorteio, dos ${rows.length} pares, ${dropped} tiveram lift menor na amostra nova, e ${below} ficaram em 1 ou abaixo. ${reveal
          ? `Só ${nameOf(CHANCE_LINK.from)} e ${nameOf(CHANCE_LINK.to)} têm ligação programada. Nos outros pares, qualquer lift diferente de 1 veio do sorteio.`
          : "Antes de revelar: em qual par você confiaria? Troque o tamanho e sorteie de novo."}`;
      }

      onChoice(root, "data-assoc-ch-size", value => {
        size = Number(value) || size;
        render();
      });
      $("#assoc-ch-resample").addEventListener("click", () => {
        seedIndex = (seedIndex + 1) % CHANCE_SEEDS.length;
        render();
      });
      $("#assoc-ch-reveal").addEventListener("change", e => {
        reveal = e.target.checked;
        render();
      });

      return render;
    }
  };
}
