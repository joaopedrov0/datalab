// Estação interativa: criar, escolher e resumir atributos.

import { loanBook, attributeRelevance, principalComponents, correlation } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, barList, table, note, caption, num, pct, svg, scale, text, INDIGO, AMBER, GREEN, GRAY } from "../ui.js";

const MODES = [
  { id: "create", label: "Criar (engenharia)" },
  { id: "select", label: "Escolher (seleção)" },
  { id: "reduce", label: "Resumir (redução)" }
];
const CANDIDATES = [{ id: "renda", label: "Renda" }, { id: "parcela", label: "Parcela" }, { id: "comprometimento", label: "Parcela ÷ renda" }];

export function attributesStation() {
  return {
    id: "kdd-atributos",
    title: "Atributos: criar, escolher e resumir",
    intro: intro("Em 400 empréstimos fictícios, cada linha é uma instância; a coluna que se quer prever (atraso: sim ou não) é o alvo; e as colunas usadas para prevê-lo são os atributos, ou features. Veja três formas de trabalhar com eles."),
    stage: stage("kdd-atributos-stage",
      chipGroup("data-kdd-attribute", MODES, "Operação") + `<div id="kdd-candidates">${chipGroup("data-kdd-candidate", CANDIDATES, "Olhar")}</div>`,
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-attr-main" class="fit-col fit-scroll lg:col-span-8 space-y-2" aria-live="polite"></div>
        <div id="kdd-attr-side" class="fit-col fit-scroll lg:col-span-4 space-y-2"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const rows = loanBook();
      let mode = "create";
      let candidate = "renda";

      function renderCreate() {
        const sorted = [...rows].sort((a, b) => a[candidate] - b[candidate]);
        const format = v => (candidate === "comprometimento" ? pct(v) : num(v));
        const bands = Array.from({ length: 5 }, (_, i) => sorted.slice(i * 80, (i + 1) * 80));
        $("#kdd-attr-main").innerHTML = caption("Taxa de atraso em 5 faixas de 80 contratos, do menor para o maior valor do atributo")
          + barList(bands.map(b => ({ label: `${format(b[0][candidate])} a ${format(b[b.length - 1][candidate])}`, value: b.filter(r => r.atraso).length / b.length })), { max: 1, format: v => pct(v) })
          + table(["Atributo", "Correlação com o atraso"], CANDIDATES.map(c => [c.label, num(correlation(rows.map(r => r[c.id]), rows.map(r => r.atraso)), 2)]));
        $("#kdd-attr-side").innerHTML = note({
          renda: "Sozinha, a renda quase não separa quem atrasa.",
          parcela: "A parcela ajuda um pouco: parcelas maiores atrasam mais.",
          comprometimento: "A razão entre as duas separa muito melhor. A informação já estava nas colunas; a nova coluna a deixou visível."
        }[candidate] ?? "") + note("Estes dados foram gerados para o atraso depender da razão. Em dados reais, a ideia de um atributo novo vem do conhecimento do domínio e precisa ser testada.");
      }

      function renderSelect() {
        const ranking = attributeRelevance(rows);
        $("#kdd-attr-main").innerHTML = caption("Força da correlação (valor absoluto) de cada coluna com o atraso")
          + barList(ranking.map(a => ({ label: a.label, value: Math.abs(a.r), color: a.id === "dias_cobranca" ? AMBER : INDIGO })), { max: 1, format: v => num(v, 2) })
          + table(["Atributo", "Situação"], ranking.map(a => [a.label, a.note]));
        $("#kdd-attr-side").innerHTML = note("<strong>Dias em cobrança</strong> (âmbar) lidera, mas só é preenchido depois que o atraso acontece. Na hora de conceder o empréstimo ele não existe: usá-lo é vazar a resposta.")
          + note("<strong>Renda anual</strong> repete a mensal, e o <strong>número do contrato</strong> é um identificador.")
          + note("Correlação baixa, sozinha, não prova que um atributo é inútil: a renda tem correlação quase nula e é necessária para calcular a razão.");
      }

      function renderReduce() {
        const result = principalComponents(rows, "renda", "limite");
        const W = 520, H = 360;
        const x = scale(-3.2, 3.2, 20, W - 20);
        const y = scale(-3.2, 3.2, H - 10, 10);
        $("#kdd-attr-main").innerHTML = `${caption("Renda (horizontal) e limite do cartão (vertical), padronizados; 1 em cada 5 contratos. Cada ponto desce em tracejado até o eixo principal.")}<div class="fit-svg">${svg(W, H, "Projeção de duas variáveis em um eixo principal",
          `<line x1="${x(-2.4)}" y1="${y(-2.4)}" x2="${x(2.4)}" y2="${y(2.4)}" stroke="${GRAY}" stroke-width="2" />`
          + result.points.map((p, i) => {
            if (i % 5) return "";
            const q = result.projected[i];
            return `<line x1="${x(p.x)}" y1="${y(p.y)}" x2="${x(q.x)}" y2="${y(q.y)}" stroke="${GRAY}" stroke-dasharray="3 3" /><circle cx="${x(p.x)}" cy="${y(p.y)}" r="3" fill="${INDIGO}" /><circle cx="${x(q.x)}" cy="${y(q.y)}" r="4" fill="${GREEN}" />`;
          }).join("")
          + text(W - 20, H - 14, "verde: posição no novo eixo", { anchor: "end", size: 12 }))}</div>`;
        $("#kdd-attr-side").innerHTML = note(`Correlação entre as duas: <strong>${num(result.r, 2)}</strong>. Um único eixo guarda <strong>${pct(result.explained, 1)}</strong> da variância das duas colunas padronizadas.`)
          + note("É a redução de dimensionalidade por componentes principais (PCA). O novo eixo mistura as colunas originais, o que dificulta explicá-lo. Ele preserva variância, que não é necessariamente o que ajuda a prever o alvo.")
          + note("Seleção mantém algumas das colunas originais; este tipo de redução cria colunas novas a partir de várias.");
      }

      function render() {
        pressChips(root, "data-kdd-attribute", id => id === mode);
        pressChips(root, "data-kdd-candidate", id => id === candidate);
        $("#kdd-candidates").hidden = mode !== "create";
        ({ create: renderCreate, select: renderSelect, reduce: renderReduce })[mode]();
      }

      onChips(root, "data-kdd-attribute", id => { mode = id || mode; render(); });
      onChips(root, "data-kdd-candidate", id => { candidate = id || candidate; render(); });
      return render;
    }
  };
}
