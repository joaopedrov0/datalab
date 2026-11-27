// Estação interativa: estatísticas descritivas, distribuições e comparação por grupo.

import { STUDENT_VARIABLES, STRESS_LABELS, studentSurvey, describeColumn, groupSummary, histogramCounts } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, table, caption, num, svg, scale, text, boxShape, INDIGO, AMBER, GREEN, GRAY } from "../ui.js";

const VARIABLES = ["ansiedade", "autoestima", "sono", "carga"].map(id => STUDENT_VARIABLES.find(v => v.id === id));
const GROUPS = [{ id: "estresse", label: "Nível de estresse" }, { id: "turno", label: "Turno" }, { id: "idade", label: "Idade" }];
const COLORS = [INDIGO, GREEN, AMBER, "#7c3aed"];

export function explorationStation() {
  return {
    id: "kdd-explorar",
    title: "Explorar: resumo, distribuição e grupos",
    intro: intro("Antes de minerar, olhe os dados. Esta base é sintética: 300 estudantes fictícios, com respostas em escalas diferentes e algumas em branco. Escolha uma variável e um agrupamento."),
    stage: stage("kdd-explorar-stage",
      chipGroup("data-kdd-variable", VARIABLES, "Variável") + chipGroup("data-kdd-group", GROUPS, "Agrupar por"),
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-explore-describe" class="fit-col fit-scroll lg:col-span-4 space-y-3" aria-live="polite"></div>
        <div class="fit-col lg:col-span-8 space-y-1">
          ${caption("Em cima, o histograma de todos. Embaixo, um boxplot por grupo: caixa do 1º ao 3º quartil, traço grosso na mediana, círculos além de 1,5 × IQR.")}
          <div id="kdd-explore-plot" class="fit-svg"></div>
        </div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const rows = studentSurvey();
      let variableId = "ansiedade";
      let groupKey = "estresse";

      function render() {
        pressChips(root, "data-kdd-variable", id => id === variableId);
        pressChips(root, "data-kdd-group", id => id === groupKey);
        const variable = VARIABLES.find(v => v.id === variableId);
        const d = describeColumn(rows.map(r => r[variableId]));
        const groups = groupSummary(rows, groupKey, variableId);
        const nameOf = group => (groupKey === "estresse" ? STRESS_LABELS[group] : groupKey === "idade" ? `${group} anos` : group);

        $("#kdd-explore-describe").innerHTML = table(["describe()", "valor"], [
          ["count (preenchidos)", d.count], ["ausentes", d.nulls], ["mean (média)", num(d.mean, 2)], ["std (desvio padrão)", num(d.std, 2)],
          ["min", num(d.min)], ["25% (1º quartil)", num(d.q1, 1)], ["50% (mediana)", num(d.median, 1)], ["75% (3º quartil)", num(d.q3, 1)], ["max", num(d.max)]
        ], { title: `${variable.label}, escala de ${variable.min} a ${variable.max}` })
          + table(["Grupo", "n", "Média", "Mediana"], groups.map(g => [nameOf(g.group), g.count, num(g.mean, 2), num(g.median, 1)]), { title: "groupby: um resumo por grupo" });

        const W = 620, H = 380, left = 82;
        const bins = variable.max - variable.min + 1;
        const counts = histogramCounts(rows.map(r => r[variableId]).filter(v => v !== null), variable.min - 0.5, variable.max + 0.5, bins);
        const x = scale(variable.min - 0.5, variable.max + 0.5, left, W - 10);
        const tallest = Math.max(...counts);
        const base = 150;
        const slot = (H - base - 34) / groups.length;
        const boxHeight = Math.min(30, slot - 12);
        $("#kdd-explore-plot").innerHTML = svg(W, H, `Histograma e boxplots de ${variable.label}`,
          counts.map((c, i) => {
            const h = (c / tallest) * 126;
            return `<rect x="${x(variable.min + i - 0.5) + 1}" y="${base - h}" width="${(W - 10 - left) / bins - 2}" height="${h}" fill="${INDIGO}" fill-opacity="0.75" />${bins <= 8 ? text(x(variable.min + i), base - h - 4, c, { size: 11 }) : ""}`;
          }).join("")
          + `<line x1="${left}" x2="${W - 10}" y1="${base}" y2="${base}" stroke="${GRAY}" />`
          + text(6, 20, `maior barra: ${tallest}`, { anchor: "start", size: 11 })
          + groups.map((g, i) => {
            const top = base + 14 + i * slot;
            return text(left - 10, top + boxHeight / 2 + 4, nameOf(g.group), { anchor: "end", size: 12 }) + boxShape(g.box, x, top, boxHeight, COLORS[i % COLORS.length]);
          }).join("")
          + Array.from({ length: bins }, (_, i) => variable.min + i).filter(v => bins <= 12 || v % 3 === 0).map(v => text(x(v), H - 6, v, { size: 12 })).join(""));
      }

      onChips(root, "data-kdd-variable", id => { variableId = id || variableId; render(); });
      onChips(root, "data-kdd-group", id => { groupKey = id || groupKey; render(); });
      return render;
    }
  };
}
