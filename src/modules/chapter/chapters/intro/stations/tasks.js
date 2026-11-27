// Estação interativa: o que cada tarefa recebe e o que devolve.

import { TASKS, BASKETS, taskPoints, fitLine, principalAxis } from "../taskData.js";

const COLORS = ["#4f46e5", "#d97706", "#059669"];
const GRAY = "#94a3b8";
const W = 560;
const H = 380;
const PAD = 22;

const sx = x => (PAD + x * (W - 2 * PAD)).toFixed(1);
const sy = y => (H - PAD - y * (H - 2 * PAD)).toFixed(1);
const dot = (p, fill, r = 6, extra = "") => `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="${r}" fill="${fill}" ${extra} />`;
const line = (a, b, stroke, width = 2, dash = "") => `<line x1="${sx(a.x)}" y1="${sy(a.y)}" x2="${sx(b.x)}" y2="${sy(b.y)}" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash}" />`;
const label = (p, text, color, dy = -12, anchor = "middle") => `<text x="${sx(p.x)}" y="${Number(sy(p.y)) + dy}" text-anchor="${anchor}" font-size="14" font-weight="700" fill="${color}">${text}</text>`;

const DRAWINGS = {
  classification(points, solved) {
    const query = { x: 0.62, y: 0.52 };
    return points.map(p => dot(p, COLORS[p.group])).join("")
      + (solved ? line({ x: 0.1, y: 0.92 }, { x: 0.9, y: 0.12 }, GRAY, 2, "7 6") : "")
      + dot(query, solved ? COLORS[1] : "#ffffff", 10, 'stroke="#0f172a" stroke-width="2.5"')
      + label(query, solved ? "classe âmbar" : "?", solved ? COLORS[1] : GRAY, -17);
  },
  regression(points, solved) {
    const { slope, intercept } = fitLine(points);
    const at = x => ({ x, y: slope * x + intercept });
    const query = 0.92;
    return points.map(p => dot(p, COLORS[0])).join("")
      + (solved
        ? line(at(0.05), at(query), COLORS[1], 3) + line({ x: query, y: 0 }, at(query), GRAY, 1.5, "5 5") + dot(at(query), COLORS[1], 9) + label(at(query), `previsto: ${at(query).y.toFixed(2)}`, COLORS[1], -16, "end")
        : line({ x: query, y: 0 }, { x: query, y: 1 }, GRAY, 1.5, "5 5") + label({ x: query, y: 0.5 }, "y = ?", GRAY, 0, "end"));
  },
  clustering(points, solved) {
    if (!solved) return points.map(p => dot(p, GRAY)).join("");
    const centers = [0, 1, 2].map(group => {
      const members = points.filter(p => p.group === group);
      return { x: members.reduce((s, p) => s + p.x, 0) / members.length, y: members.reduce((s, p) => s + p.y, 0) / members.length };
    });
    return points.map(p => dot(p, COLORS[p.group])).join("")
      + centers.map((c, i) => dot(c, "#ffffff", 9, `stroke="${COLORS[i]}" stroke-width="4"`) + label(c, `grupo ${i + 1}`, COLORS[i], -22)).join("");
  },
  anomaly(points, solved) {
    return points.map(p => dot(p, solved && p.group === 1 ? "#dc2626" : GRAY)
      + (solved && p.group === 1 ? dot(p, "none", 16, 'stroke="#dc2626" stroke-width="2.5"') + label(p, "verificar", "#dc2626", -24) : "")).join("");
  },
  reduction(points, solved) {
    if (!solved) return points.map(p => dot(p, COLORS[0])).join("");
    const axis = principalAxis(points);
    const end = t => ({ x: axis.mean.x + t * axis.direction.x, y: axis.mean.y + t * axis.direction.y });
    return line(end(-0.52), end(0.52), GRAY, 2)
      + points.map(p => line(p, axis.project(p), GRAY, 1, "3 3") + dot(p, GRAY, 3.5) + dot(axis.project(p), COLORS[2], 5)).join("")
      + label({ x: 0.04, y: 0.93 }, `1 eixo retém ${(axis.explained * 100).toFixed(0)}% da variância`, COLORS[2], 0, "start");
  },
  association(_, solved) {
    const rows = BASKETS.map((items, row) => {
      const y = 34 + row * 50;
      let x = 96;
      const chips = items.map(item => {
        const width = 22 + item.length * 8.5;
        const linked = solved && items.includes("celular") && items.includes("capinha") && (item === "celular" || item === "capinha");
        const chip = `<rect x="${x}" y="${y}" width="${width}" height="30" rx="8" fill="${linked ? "#e0e7ff" : "#f1f5f9"}" stroke="${linked ? COLORS[0] : "#cbd5e1"}" stroke-width="${linked ? 2.5 : 1}" /><text x="${x + width / 2}" y="${y + 20}" text-anchor="middle" font-size="13.5" fill="#0f172a">${item}</text>`;
        x += width + 10;
        return chip;
      }).join("");
      return `<text x="24" y="${y + 20}" font-size="13" fill="${GRAY}">pedido ${row + 1}</text>${chips}`;
    }).join("");
    const withPhone = BASKETS.filter(b => b.includes("celular")).length;
    const withBoth = BASKETS.filter(b => b.includes("celular") && b.includes("capinha")).length;
    return rows + (solved ? `<text x="24" y="${H - 22}" font-size="15" font-weight="700" fill="${COLORS[0]}">celular → capinha: ${withBoth} dos ${withPhone} pedidos com celular</text>` : "");
  }
};

export function tasksStation() {
  return {
    id: "demo-tarefas",
    title: "As principais tarefas",
    intro: `
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
        Escolher a técnica começa por saber o que você tem e o que quer receber. Selecione uma tarefa e alterne entre os dois momentos.
      </p>
    `,
    stage: `
      <div id="tasks-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div class="flex flex-wrap gap-1.5 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs" role="group" aria-label="Tarefas">
          ${TASKS.map(t => `<button type="button" data-task="${t.id}" class="chip">${t.name}</button>`).join("")}
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-8 space-y-2">
            <div class="inline-flex gap-1 text-xs self-start" role="group" aria-label="Momento">
              <button type="button" data-task-view="given" class="chip">O que você tem</button>
              <button type="button" data-task-view="solved" class="chip">O que a técnica devolve</button>
            </div>
            <div id="tasks-drawing" class="fit-svg rounded-lg border border-slate-200 dark:border-slate-800 bg-white"></div>
          </div>
          <div id="tasks-card" class="fit-col fit-scroll lg:col-span-4 space-y-3 text-sm" aria-live="polite"></div>
        </div>
      </div>
    `,
    setup(container) {
      const $ = selector => container.querySelector(selector);
      let taskId = TASKS[0].id;
      let solved = false;

      function render() {
        const task = TASKS.find(t => t.id === taskId);
        container.querySelectorAll("[data-task]").forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-task") === taskId)));
        container.querySelectorAll("[data-task-view]").forEach(b => b.setAttribute("aria-pressed", String((b.getAttribute("data-task-view") === "solved") === solved)));

        $("#tasks-drawing").innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="${task.name}: ${solved ? task.returns : task.given}">
            ${DRAWINGS[task.id](taskPoints(task.id), solved)}
          </svg>
        `;
        const field = (title, text) => `<div><span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">${title}</span><p class="text-slate-700 dark:text-slate-200">${text}</p></div>`;
        $("#tasks-card").innerHTML = `
          <span class="self-start px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">${task.supervision}</span>
          <p class="text-base font-bold text-slate-900 dark:text-white">${task.question}</p>
          ${field("Entrada", task.given)}
          ${field("Saída", task.returns)}
          ${field("Exemplo", task.example)}
        `;
      }

      container.querySelectorAll("[data-task]").forEach(button => {
        button.addEventListener("click", () => {
          taskId = button.getAttribute("data-task");
          solved = false;
          render();
        });
      });
      container.querySelectorAll("[data-task-view]").forEach(button => {
        button.addEventListener("click", () => {
          solved = button.getAttribute("data-task-view") === "solved";
          render();
        });
      });

      return render;
    }
  };
}
