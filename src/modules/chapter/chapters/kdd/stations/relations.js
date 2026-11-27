// Estação interativa: correlação com o alvo e médias por grupo de fatores.

import { STUDENT_VARIABLES, studentSurvey, targetCorrelations, pairCorrelation, groupScores } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, barList, note, caption, num, svg, text, INDIGO, AMBER } from "../ui.js";

const ORDERS = [{ id: "signed", label: "Com sinal, maior primeiro" }, { id: "absolute", label: "Por força (valor absoluto)" }];
const MODES = [{ id: "raw", label: "Escalas originais" }, { id: "aligned", label: "Mesma escala e sentido" }];
const VIEWS = [{ id: "ranking", label: "Ranking com o alvo" }, { id: "heatmap", label: "Mapa de calor" }];

const signed = v => `${v >= 0 ? "+" : "−"}${num(Math.abs(v), 2)}`;

function heatmap(rows) {
  const names = [...STUDENT_VARIABLES.map(v => ({ id: v.id, label: v.label })), { id: "estresse", label: "Nível de estresse" }];
  const cell = 36, left = 150, top = 22;
  const size = names.length * cell;
  return svg(left + size + 4, top + size + 4, "Mapa de calor das correlações", names.map((a, i) =>
    text(left - 6, top + i * cell + 23, `${i + 1}. ${a.label}`, { anchor: "end", size: 12 })
    + text(left + i * cell + cell / 2, 15, i + 1, { size: 12 })
    + names.map((b, j) => {
      const r = i === j ? 1 : pairCorrelation(rows, a.id, b.id);
      return `<rect x="${left + j * cell}" y="${top + i * cell}" width="${cell - 1}" height="${cell - 1}" fill="${r >= 0 ? AMBER : INDIGO}" fill-opacity="${(Math.abs(r) * 0.55 + 0.04).toFixed(2)}" />`
        + `<text x="${left + j * cell + cell / 2}" y="${top + i * cell + 22}" text-anchor="middle" font-size="10.5" fill="currentColor">${num(r, 1)}</text>`;
    }).join("")).join(""));
}

export function relationsStation() {
  return {
    id: "kdd-relacoes",
    title: "Correlação e médias por grupo",
    intro: intro("Dois atalhos comuns podem enganar. Escolha os 5 fatores mais ligados ao estresse com e sem o sinal; depois, compare grupos de fatores antes e depois de colocá-los na mesma escala."),
    stage: stage("kdd-relacoes-stage",
      chipGroup("data-kdd-corr-view", VIEWS, "Correlação") + chipGroup("data-kdd-order", ORDERS, "Ordem"),
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-corr-left" class="fit-col fit-scroll lg:col-span-7 space-y-2 text-slate-900 dark:text-slate-100" aria-live="polite"></div>
        <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
          <div class="text-xs">${chipGroup("data-kdd-score", MODES, "Média por grupo")}</div>
          <div id="kdd-corr-groups" class="space-y-2" aria-live="polite"></div>
        </div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const rows = studentSurvey();
      let view = "ranking";
      let order = "signed";
      let mode = "raw";

      function render() {
        pressChips(root, "data-kdd-corr-view", id => id === view);
        pressChips(root, "data-kdd-order", id => id === order);
        pressChips(root, "data-kdd-score", id => id === mode);

        if (view === "heatmap") {
          $("#kdd-corr-left").innerHTML = `${caption("Correlação de Pearson entre cada par. Âmbar: positiva; índigo: negativa. O número traz o sinal.")}<div class="fit-svg">${heatmap(rows)}</div>`;
        } else {
          const list = targetCorrelations(rows, order);
          $("#kdd-corr-left").innerHTML = caption("Correlação com o nível de estresse (0, 1, 2). As 5 primeiras ficam em destaque. Âmbar: positiva; índigo: negativa.")
            + barList(list.map((v, i) => ({ label: `${i + 1}. ${v.label}`, value: v.r, color: v.r >= 0 ? AMBER : INDIGO, muted: i >= 5 })), { max: 1, format: signed })
            + note(order === "signed"
              ? "Autoestima e qualidade do sono têm, nesta base, as relações mais fortes, e ficaram fora do “top 5” porque são negativas."
              : "Pela força, as relações negativas entram no topo. O sinal continua informando a direção. Nada disso diz o que causa o quê.");
        }

        const scores = groupScores(rows, mode);
        $("#kdd-corr-groups").innerHTML = barList(scores.map(s => ({ label: s.group, value: s.score })), { max: mode === "raw" ? undefined : 1, format: v => num(v, 2) })
          + note(mode === "raw"
            ? "A média mistura escalas de 0 a 30 e 0 a 21 com escalas de 0 a 5, e soma autoestima (alta é bom) com ansiedade (alta é ruim). O grupo psicológico lidera muito por causa da régua."
            : "Cada variável foi levada a 0–1 pelos limites do questionário e as protetoras foram invertidas: 1 é sempre a pior situação. A ordem muda. Pesos iguais ainda são uma escolha, e média alta não é o mesmo que relação com o estresse.");
      }

      onChips(root, "data-kdd-corr-view", id => { view = id || view; render(); });
      onChips(root, "data-kdd-order", id => { order = id || order; view = "ranking"; render(); });
      onChips(root, "data-kdd-score", id => { mode = id || mode; render(); });
      return render;
    }
  };
}
