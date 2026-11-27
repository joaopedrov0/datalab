// Estação interativa: a distância de Minkowski muda quem é o vizinho mais próximo.

import { minkowski } from "../../../../../engine/knn.js";
import { num, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, BOX_CLASS, BLUE, AMBER, GREEN, introText, chips, bindChips, pressChips, mark, svgText } from "./shared.js";

export const DISTANCE_POINTS = {
  query: { x: 2, y: 2 },
  a: { x: 5, y: 5 },
  b: { x: 2, y: 7 }
};
const KEYS = ["x", "y"];
const W = 480;
const H = 400;
// Mesma escala nos dois eixos, para o contorno não se deformar.
const UNIT = 31;
const sx = v => W / 2 + (v - 2) * UNIT;
const sy = v => H / 2 - (v - 2) * UNIT;

// Pontos que estão à distância "radius" da consulta.
function contour(radius, p) {
  return Array.from({ length: 241 }, (_, i) => {
    const t = (i / 240) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const scale = radius / minkowski({ x: c, y: s }, { x: 0, y: 0 }, KEYS, p);
    return `${sx(DISTANCE_POINTS.query.x + c * scale).toFixed(1)},${sy(DISTANCE_POINTS.query.y + s * scale).toFixed(1)}`;
  }).join(" ");
}

export function distancesStation() {
  return {
    id: "demo-knn-distancias",
    title: "Como medir a proximidade",
    intro: introText("Qual ponto está mais perto de Q: A ou B? Depende de como se mede. O contorno verde reúne todos os lugares tão distantes de Q quanto o vizinho mais próximo."),
    stage: `
      <div id="knn-distancias-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("order", "Ordem p", [["1", "1 (Manhattan)"], ["1.5", "1,5"], ["2", "2 (euclidiana)"], ["4", "4"], ["inf", "infinito"]])}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-7">
            <div id="knn-distancias-plot" class="fit-svg ${BOX_CLASS}"></div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
            <div id="knn-distancias-calc" class="space-y-2" aria-live="polite"></div>
            <div id="knn-distancias-verdict" class="${PANEL_CLASS}"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let order = "2";

      function render() {
        pressChips(root, "order", order);
        const p = order === "inf" ? Infinity : Number(order);
        const { query, a, b } = DISTANCE_POINTS;
        const rows = [["A", a], ["B", b]].map(([name, point]) => ({
          name,
          dx: Math.abs(point.x - query.x),
          dy: Math.abs(point.y - query.y),
          d: minkowski(query, point, KEYS, p)
        }));
        const nearest = rows[0].d <= rows[1].d ? rows[0] : rows[1];

        const seg = (from, to, color, dash = "") => `<line x1="${sx(from.x)}" y1="${sy(from.y)}" x2="${sx(to.x)}" y2="${sy(to.y)}" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}" />`;
        const corner = { x: a.x, y: query.y };
        $("#knn-distancias-plot").innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Pontos Q, A e B e o contorno de mesma distância">
            <polygon points="${contour(nearest.d, p)}" fill="rgba(5,150,105,0.10)" stroke="${GREEN}" stroke-width="2.5" />
            ${p === 1 ? seg(query, corner, BLUE) + seg(corner, a, BLUE) : seg(query, a, BLUE)}
            ${seg(query, b, AMBER, "6 4")}
            <circle cx="${sx(query.x)}" cy="${sy(query.y)}" r="6" fill="${GREEN}" />
            ${mark(sx(a.x), sy(a.y), false, 8)}
            ${mark(sx(b.x), sy(b.y), true, 8)}
            ${svgText(sx(query.x) - 10, sy(query.y) + 18, "Q (2; 2)", { anchor: "end", weight: 700 })}
            ${svgText(sx(a.x) + 12, sy(a.y) - 6, "A (5; 5)", { anchor: "start", weight: 700 })}
            ${svgText(sx(b.x), sy(b.y) - 14, "B (2; 7)", { weight: 700 })}
          </svg>
        `;
        const label = p === Infinity ? "infinito" : num(p, p % 1 ? 1 : 0);
        $("#knn-distancias-calc").innerHTML = rows.map(r => `
          <div class="${PANEL_CLASS}">
            <p class="font-bold">${r.name}: diferenças ${r.dx} e ${r.dy}</p>
            <p class="font-mono text-xs">${p === 1 ? `${r.dx} + ${r.dy}`
              : p === 2 ? `√(${r.dx}² + ${r.dy}²)`
                : p === Infinity ? `maior entre ${r.dx} e ${r.dy}`
                  : `(${r.dx}^${label} + ${r.dy}^${label})^(1/${label})`} = <strong>${num(r.d, 3)}</strong></p>
          </div>
        `).join("");
        $("#knn-distancias-verdict").innerHTML = `Com p = ${label}, o vizinho mais próximo (K = 1) é <strong>${nearest.name}</strong>. ${p === 1
          ? "Somando os deslocamentos por eixo, A paga 3 + 3 e B paga só 5."
          : "Quanto maior p, mais pesa a maior diferença: a de A é 3 e a de B é 5."}`;
      }

      bindChips(root, "order", v => { order = v; render(); });
      return render;
    }
  };
}
