// Estação interativa: quem são os vizinhos e como eles votam.

import { classify } from "../../../../../engine/knn.js";
import { TRAILS, TRAIL_KEYS, TRAIL_QUERY } from "../data.js";
import { num, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, BOX_CLASS, GREEN, introText, chips, slider, bindChips, pressChips, drawMark } from "./shared.js";

const W = 440;
const H = 360;
const PAD = 30;
const SPAN = 10;
const px = v => PAD + (v / SPAN) * (W - 2 * PAD);
const py = v => H - PAD - (v / SPAN) * (H - 2 * PAD);

export function neighborsStation() {
  return {
    id: "demo-knn-vizinhos",
    title: "Quem são os vizinhos?",
    intro: introText("Dez trilhas já foram classificadas como <strong>Leve</strong> (círculo) ou <strong>Puxada</strong> (quadrado) por duas notas de 0 a 10. Para classificar a trilha nova, o KNN procura as K mais próximas e conta os votos. Troque K e veja o que acontece com a resposta."),
    stage: `
      <div id="knn-vizinhos-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("k", "K", [1, 3, 5, 7, 9].map(k => [k, k]))}
          ${chips("metric", "Distância", [[2, "Euclidiana"], [1, "Manhattan"]])}
          ${chips("weight", "Voto", [["uniform", "Igual"], ["distance", "Por 1/distância"]])}
          ${slider("knn-qx", "Subida", 0, 10, 0.1, TRAIL_QUERY.climb)}
          ${slider("knn-qy", "Piso", 0, 10, 0.1, TRAIL_QUERY.ground)}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-6 space-y-1">
            <p class="text-[11px] text-slate-500">Horizontal: subida. Vertical: piso difícil. Clique no plano para mover a trilha nova.</p>
            <div class="fit-canvas ${BOX_CLASS} overflow-hidden">
              <canvas id="knn-vizinhos-canvas" width="${W}" height="${H}" class="w-full h-auto block cursor-crosshair" style="--ratio: ${(W / H).toFixed(3)}" role="img" aria-label="Plano com as trilhas conhecidas e a trilha nova; a lista ao lado traz os mesmos dados"></canvas>
            </div>
          </div>
          <div class="fit-col fit-scroll lg:col-span-6 space-y-2">
            <div id="knn-vizinhos-result" class="${PANEL_CLASS}" aria-live="polite"></div>
            <div id="knn-vizinhos-calc" class="font-mono text-xs text-slate-600 dark:text-slate-300"></div>
            <div id="knn-vizinhos-rank" class="space-y-0.5"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let k = 3;
      let p = 2;
      let weights = "uniform";
      let query = { ...TRAIL_QUERY };
      let picked = null;

      function drawPlane(result) {
        const canvas = $("#knn-vizinhos-canvas");
        if (!canvas || typeof canvas.getContext !== "function") return;
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, W, H);
        ctx.strokeStyle = "rgba(148,163,184,0.35)";
        ctx.lineWidth = 1;
        ctx.fillStyle = "#64748b";
        ctx.font = "11px sans-serif";
        for (let v = 0; v <= SPAN; v += 2) {
          ctx.beginPath(); ctx.moveTo(px(v), py(0)); ctx.lineTo(px(v), py(SPAN)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(px(0), py(v)); ctx.lineTo(px(SPAN), py(v)); ctx.stroke();
          ctx.fillText(String(v), px(v) - 3, H - 12);
          ctx.fillText(String(v), 10, py(v) + 4);
        }
        // Ligações até os vizinhos que votam: reta na euclidiana, caminho em L na Manhattan.
        ctx.strokeStyle = GREEN;
        ctx.lineWidth = 2;
        result.neighbors.forEach(n => {
          ctx.beginPath();
          ctx.moveTo(px(query.climb), py(query.ground));
          if (p === 1) ctx.lineTo(px(n.row.climb), py(query.ground));
          ctx.lineTo(px(n.row.climb), py(n.row.ground));
          ctx.stroke();
        });
        TRAILS.forEach(t => {
          drawMark(ctx, px(t.climb), py(t.ground), t.label === "Puxada", 6);
          ctx.fillStyle = "#64748b";
          ctx.fillText(t.name, px(t.climb) + 9, py(t.ground) - 7);
        });
        ctx.beginPath();
        ctx.arc(px(query.climb), py(query.ground), 8, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = GREEN;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = GREEN;
        ctx.fillText("?", px(query.climb) - 3, py(query.ground) + 4);
      }

      function calculation(n) {
        const dx = Math.abs(query.climb - n.row.climb);
        const dy = Math.abs(query.ground - n.row.ground);
        return p === 2
          ? `${n.row.name}: √(${num(dx, 1)}² + ${num(dy, 1)}²) = √${num(dx * dx + dy * dy)} = ${num(n.distance, 3)}`
          : `${n.row.name}: ${num(dx, 1)} + ${num(dy, 1)} = ${num(n.distance, 3)}`;
      }

      function render() {
        pressChips(root, "k", k);
        pressChips(root, "metric", p);
        pressChips(root, "weight", weights);
        [["#knn-qx", query.climb], ["#knn-qy", query.ground]].forEach(([id, value]) => {
          $(id).value = String(value);
          $(`${id}-out`).textContent = num(value, 1);
        });

        const result = classify(TRAILS, query, { keys: TRAIL_KEYS, k, p, weights });
        const tally = ["Leve", "Puxada"].map(label => `${label}: ${weights === "uniform" ? `${result.votes[label] || 0} voto(s)` : `peso ${num(result.votes[label] || 0)}`}`).join(" · ");
        $("#knn-vizinhos-result").innerHTML = `
          <p class="font-bold text-slate-900 dark:text-white">Previsão: ${result.label}</p>
          <p>${tally}</p>
          ${result.voteTie ? '<p class="text-amber-700 dark:text-amber-400">Empate nos votos: vence a primeira classe em ordem alfabética.</p>' : ""}
          ${result.boundaryTie ? '<p class="text-amber-700 dark:text-amber-400">Empate na borda: o próximo exemplo está à mesma distância do último escolhido. A ordem da base decidiu quem entrou.</p>' : ""}
        `;
        const shown = result.ranked.find(n => n.row.name === picked) || result.ranked[0];
        $("#knn-vizinhos-calc").textContent = calculation(shown);
        $("#knn-vizinhos-rank").innerHTML = result.ranked.map((n, i) => {
          const voter = result.neighbors[i];
          return `<button type="button" data-knn-row="${n.row.name}" class="rank-row w-full ${voter ? "is-planted" : ""}">
            <span class="w-6 text-left">${i + 1}º</span>
            <span class="flex-1 text-left">${n.row.name} ${n.row.label === "Puxada" ? "■" : "●"} ${n.row.label} (${num(n.row.climb, 1)}; ${num(n.row.ground, 1)})</span>
            <span class="font-mono">d = ${num(n.distance, 3)}</span>
            <span class="w-16 text-right">${voter ? (weights === "uniform" ? "vota" : `× ${num(voter.weight)}`) : ""}</span>
          </button>`;
        }).join("");
        $("#knn-vizinhos-rank").querySelectorAll("[data-knn-row]").forEach(button => {
          button.addEventListener("click", () => {
            picked = button.getAttribute("data-knn-row");
            render();
          });
        });
        drawPlane(result);
      }

      bindChips(root, "k", v => { k = Number(v); render(); });
      bindChips(root, "metric", v => { p = Number(v); render(); });
      bindChips(root, "weight", v => { weights = v; render(); });
      $("#knn-qx").addEventListener("input", e => { query = { ...query, climb: Number(e.target.value) }; render(); });
      $("#knn-qy").addEventListener("input", e => { query = { ...query, ground: Number(e.target.value) }; render(); });
      const plane = $("#knn-vizinhos-canvas");
      plane.addEventListener("click", e => {
        const rect = plane.getBoundingClientRect?.();
        if (!rect?.width || !rect.height) return;
        const clamp = v => Math.round(Math.max(0, Math.min(SPAN, v)) * 10) / 10;
        const x = ((e.clientX - rect.left) / rect.width) * W;
        const y = ((e.clientY - rect.top) / rect.height) * H;
        query = { climb: clamp(((x - PAD) / (W - 2 * PAD)) * SPAN), ground: clamp(((H - PAD - y) / (H - 2 * PAD)) * SPAN) };
        render();
      });

      return render;
    }
  };
}
