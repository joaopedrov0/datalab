// Estação interativa: a normalização e o vizinho mais parecido.

import { SCALING_METHODS, CUSTOMERS, QUERY_CUSTOMER, EXTREME_CUSTOMER, neighbourByScale } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, checkbox, onChips, pressChips, table, note, caption, num, svg, scale, text, INDIGO, AMBER, GREEN, GRAY } from "../ui.js";

export function scalingStation() {
  return {
    id: "kdd-normalizar",
    title: "Normalizar: quem é o cliente mais parecido?",
    intro: intro("Normalizar leva as variáveis a escalas comparáveis. Procure o cliente mais parecido com o cliente novo (26 anos, renda 5.200) pela distância em linha reta, e depois inclua um cliente de renda muito alta."),
    stage: stage("kdd-normalizar-stage",
      chipGroup("data-kdd-scaling", SCALING_METHODS, "Escala") + checkbox("kdd-scale-extreme", "Incluir o cliente J (renda 90.000)"),
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="fit-col lg:col-span-6 space-y-1">
          ${caption("Horizontal: idade; vertical: renda, após a escala. Cada eixo é esticado até a borda, por isso o desenho não mostra o peso relativo dos eixos; a tabela mostra.")}
          <div id="kdd-scale-plot" class="fit-svg"></div>
        </div>
        <div id="kdd-scale-side" class="fit-col fit-scroll lg:col-span-6 space-y-2" aria-live="polite"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let method = "none";
      let extreme = false;

      function render() {
        pressChips(root, "data-kdd-scaling", id => id === method);
        const customers = extreme ? [...CUSTOMERS, EXTREME_CUSTOMER] : CUSTOMERS;
        const result = neighbourByScale(customers, QUERY_CUSTOMER, method);
        const all = [...result.ranking, result.target];
        const W = 500, H = 370;
        const x = scale(Math.min(...all.map(p => p.x)), Math.max(...all.map(p => p.x)), 30, W - 44);
        const y = scale(Math.min(...all.map(p => p.y)), Math.max(...all.map(p => p.y)), H - 24, 20);
        const mark = (p, fill, r) => `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="${r}" fill="${fill}" />${text(x(p.x) + 10, y(p.y) + 4, p.name, { anchor: "start", size: 13, fill, weight: 700 })}`;
        $("#kdd-scale-plot").innerHTML = svg(W, H, `Clientes após a escala; o mais parecido é ${result.nearest.name}`,
          `<line x1="${x(result.target.x)}" y1="${y(result.target.y)}" x2="${x(result.nearest.x)}" y2="${y(result.nearest.y)}" stroke="${GREEN}" stroke-width="3" />`
          + result.ranking.map(p => mark(p, p.name === result.nearest.name ? GREEN : INDIGO, 6)).join("")
          + mark(result.target, AMBER, 8)
          + `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke="${GRAY}" stroke-opacity="0.4" />`);

        const digits = method === "none" ? 0 : 3;
        $("#kdd-scale-side").innerHTML = table(["Cliente", "Idade", "Renda", "Diferença na idade", "Diferença na renda", "Distância"],
          result.ranking.slice(0, 5).map((c, i) => [i === 0 ? `<strong>${c.name} ★</strong>` : c.name, c.age, num(c.income), num(c.ageGap, digits), num(c.incomeGap, digits), num(c.distance, digits)]),
          { title: "Os 5 mais próximos de Novo (26 anos, 5.200), com as diferenças já na escala escolhida" })
          + note(method === "none"
            ? "Sem escala, quem manda é a renda: B, com 32 anos a mais e 100 reais de diferença, vence A, com 10 anos a mais e 200 reais de diferença."
            : extreme && method === "robust"
              ? "A mediana e o IQR mudam pouco com um único extremo, e o vizinho escolhido continua o mesmo."
              : extreme
                ? "O extremo estica a régua da renda (mínimo e máximo, ou desvio padrão). Os demais ficam espremidos, a idade passa a decidir e o vizinho muda."
                : "Com escalas comparáveis, idade e renda passam a contar. Qual escala usar é uma decisão de projeto, e ela pode mudar o resultado.");
      }

      onChips(root, "data-kdd-scaling", id => { method = id || method; render(); });
      $("#kdd-scale-extreme").addEventListener("change", e => { extreme = e.target.checked; render(); });
      return render;
    }
  };
}
