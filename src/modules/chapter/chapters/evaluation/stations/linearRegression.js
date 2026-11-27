// Estação: regressão linear simples, ajustando W e B à mão e por mínimos quadrados.

import { generateStudents, fitLine, lineMse, regressionMetrics } from "../../../../../engine/modelEvaluation.js";
import { STAGE_CLASS, BAR_CLASS, INDIGO, AMBER, GREEN, intro, slider, card, svg, axes, path, text, fmt } from "../ui.js";

export const NEW_STUDENT_HOURS = 5;
export const START_LINE = { w: 0.4, b: 4.5 };

export function linearRegressionStation() {
  return {
    id: "demo-eval-regressao-linear",
    title: "Regressão linear: ajuste a reta",
    intro: intro(
      "A regressão linear simples prevê um número com a reta y = W·x + B: <em>W</em> (peso) é a inclinação e <em>B</em> (viés) é o valor quando x = 0. Treinar é encontrar o par que erra menos nos 16 alunos fictícios."
    ),
    stage: `
      <div id="eval-linear-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${slider("eval-linear-w", "W (peso)", 0, 2, 0.01, START_LINE.w)}
          ${slider("eval-linear-b", "B (viés)", 0, 7, 0.1, START_LINE.b)}
          <button type="button" id="eval-linear-fit" class="chip" aria-pressed="false">Usar mínimos quadrados</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-7">
            <span class="text-xs text-slate-500">Cada traço vertical é um resíduo: nota real menos nota prevista.</span>
            <div id="eval-linear-chart" class="fit-svg"></div>
          </div>
          <div class="fit-col lg:col-span-5 space-y-2">
            <div id="eval-linear-readout" class="grid grid-cols-2 gap-2 text-xs" aria-live="polite"></div>
            <span class="text-xs text-slate-500">MSE conforme W varia, mantendo o seu B. O ponto é a sua reta.</span>
            <div id="eval-linear-curve" class="fit-svg"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const points = generateStudents();
      const best = fitLine(points);
      const bestMse = lineMse(points, best.w, best.b);
      let { w, b } = START_LINE;
      let fitted = false;

      function drawScatter() {
        const { sx, sy, body } = axes({
          width: 560, height: 340, x: [0, 8], y: [0, 11], xTicks: [0, 2, 4, 6, 8], yTicks: [0, 2, 4, 6, 8, 10],
          xLabel: "horas de estudo por dia (x)", yLabel: "nota final (y)"
        });
        const predict = x => w * x + b;
        const inside = v => v >= 0 && v <= 11;
        const clip = v => Math.max(0, Math.min(11, v));
        // A reta é recortada na área do gráfico.
        const line = Array.from({ length: 161 }, (_, i) => i / 20).filter(x => inside(predict(x)));
        const newGrade = predict(NEW_STUDENT_HOURS);
        return svg(560, 340, "Notas dos alunos, a reta escolhida e os resíduos", `
          ${body}
          ${points.map(p => `<line x1="${sx(p.x)}" x2="${sx(p.x)}" y1="${sy(p.y)}" y2="${sy(clip(predict(p.x)))}" stroke="${AMBER}" stroke-width="2" />`).join("")}
          ${line.length > 1 ? path(line.map(x => [sx(x), sy(predict(x))]), INDIGO, { width: 2.8 }) : ""}
          ${points.map(p => `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="4.5" fill="#64748b" stroke="white" />`).join("")}
          ${inside(newGrade) ? `
            <rect x="${sx(NEW_STUDENT_HOURS) - 5}" y="${sy(newGrade) - 5}" width="10" height="10" fill="${GREEN}" stroke="white" />
            ${text(sx(NEW_STUDENT_HOURS) + 10, sy(newGrade) + 18, "aluno novo", { anchor: "start", fill: GREEN, weight: 700 })}` : ""}
        `);
      }

      function drawCurve() {
        const values = Array.from({ length: 81 }, (_, i) => i / 40);
        const errors = values.map(v => lineMse(points, v, b));
        const current = lineMse(points, w, b);
        const top = Math.ceil(Math.max(...errors));
        const { sx, sy, body } = axes({
          width: 380, height: 220, x: [0, 2], y: [0, top], xTicks: [0, 0.5, 1, 1.5, 2], yTicks: [0, top / 2, top],
          xLabel: "W", yLabel: "MSE", xFormat: v => fmt(v, 1), yFormat: v => fmt(v, 0)
        });
        return svg(380, 220, "Erro quadrático médio em função de W", `
          ${body}
          ${path(values.map((v, i) => [sx(v), sy(errors[i])]), "#64748b")}
          <circle cx="${sx(w)}" cy="${sy(Math.min(top, current))}" r="6" fill="${INDIGO}" stroke="white" stroke-width="2" />
        `);
      }

      function render() {
        $("#eval-linear-w-val").textContent = fmt(w, 2);
        $("#eval-linear-b-val").textContent = fmt(b, 2);
        $("#eval-linear-fit").setAttribute("aria-pressed", String(fitted));
        $("#eval-linear-chart").innerHTML = drawScatter();
        $("#eval-linear-curve").innerHTML = drawCurve();

        const metrics = regressionMetrics(points.map(p => p.y), points.map(p => w * p.x + b));
        $("#eval-linear-readout").innerHTML = [
          card("MSE da sua reta", fmt(metrics.mse, 3), `menor possível: ${fmt(bestMse, 3)}`),
          card("R² nestes 16 alunos", fmt(metrics.r2, 3), "1 é sem erro; 0 empata com a média"),
          card(`Previsão para ${NEW_STUDENT_HOURS} h`, fmt(w * NEW_STUDENT_HOURS + b, 2), `${fmt(w, 2)} × ${NEW_STUDENT_HOURS} + ${fmt(b, 2)}`),
          card("MAE da sua reta", fmt(metrics.mae, 3), "pontos de nota, em média")
        ].join("");
      }

      $("#eval-linear-w").addEventListener("input", e => {
        w = Number(e.target.value);
        fitted = false;
        render();
      });
      $("#eval-linear-b").addEventListener("input", e => {
        b = Number(e.target.value);
        fitted = false;
        render();
      });
      $("#eval-linear-fit").addEventListener("click", () => {
        ({ w, b } = best);
        fitted = true;
        $("#eval-linear-w").value = String(w);
        $("#eval-linear-b").value = String(b);
        render();
      });

      return render;
    }
  };
}
