// Estação interativa: ações para valores incompletos e o que cada uma distorce.

import { MISSING_MECHANISMS, IMPUTATION_STRATEGIES, incomeSurvey, imputationReport } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, table, note, caption, num, svg, scale, text, INDIGO, AMBER, GRAY } from "../ui.js";

const NOTES = {
  drop: "Simples, mas joga fora também as outras colunas dessas pessoas. Quando a ausência depende da renda ou da experiência, quem sobra não representa o todo.",
  manual: "Aqui supomos uma fonte correta e acessível, por isso o resultado coincide com o verdadeiro. Na prática, custa tempo por registro, e nem sempre a fonte existe.",
  constant: "O zero entra nas contas como se fosse renda de verdade. Uma constante só é segura como rótulo separado, por exemplo “não informado” em uma categoria.",
  mean: "Todos os preenchidos recebem o mesmo valor e formam uma faixa horizontal: a dispersão encolhe e a relação com a experiência enfraquece.",
  median: "Resiste melhor que a média a valores extremos, mas também cria uma faixa horizontal e encolhe a dispersão.",
  group: "Usa outra coluna, o nível profissional, para escolher o valor. Preserva parte da relação, em degraus.",
  regression: "Estima o valor mais provável a partir da experiência, com uma reta. Os preenchidos caem exatamente sobre ela, o que faz a relação parecer mais forte do que é."
};

export function missingStation() {
  return {
    id: "kdd-ausentes",
    title: "Valores incompletos",
    intro: intro("São 150 pessoas fictícias, e parte delas não informou a renda. Como os dados são simulados, conhecemos a resposta verdadeira e podemos medir o estrago de cada ação. Troque também o motivo da ausência."),
    stage: stage("kdd-ausentes-stage",
      chipGroup("data-kdd-mechanism", MISSING_MECHANISMS, "A ausência") + chipGroup("data-kdd-impute", IMPUTATION_STRATEGIES, "Ação"),
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="fit-col lg:col-span-7 space-y-1">
          ${caption("● informado (índigo) · ◆ preenchido (âmbar) · horizontal: anos de experiência · vertical: renda mensal")}
          <div id="kdd-missing-plot" class="fit-svg"></div>
        </div>
        <div id="kdd-missing-side" class="fit-col fit-scroll lg:col-span-5 space-y-2" aria-live="polite"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let mechanism = "random";
      let strategy = "mean";

      function render() {
        pressChips(root, "data-kdd-mechanism", id => id === mechanism);
        pressChips(root, "data-kdd-impute", id => id === strategy);
        const report = imputationReport(incomeSurvey(mechanism), strategy);
        const W = 560, H = 380;
        const x = scale(0, 25, 52, W - 12);
        const y = scale(0, 11000, H - 30, 10);
        const points = report.rows.map(p => {
          const cx = x(p.years);
          const cy = y(Math.max(0, p.value));
          return p.filled
            ? `<path d="M${cx} ${cy - 5}l5 5l-5 5l-5-5z" fill="${AMBER}" />`
            : `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${INDIGO}" fill-opacity="0.65" />`;
        }).join("");
        $("#kdd-missing-plot").innerHTML = svg(W, H, "Dispersão de experiência e renda após o tratamento dos ausentes",
          [0, 2500, 5000, 7500, 10000].map(v => `<line x1="52" x2="${W - 12}" y1="${y(v)}" y2="${y(v)}" stroke="${GRAY}" stroke-opacity="0.25" />${text(46, y(v) + 4, num(v), { anchor: "end", size: 11 })}`).join("")
          + [0, 5, 10, 15, 20, 25].map(v => text(x(v), H - 10, v, { size: 11 })).join("")
          + points);

        const measures = [
          ["Registros usados", s => String(s.n)],
          ["Renda média", s => num(s.mean)],
          ["Desvio padrão", s => num(s.std)],
          ["Correlação com experiência", s => num(s.correlation, 2)]
        ];
        const action = IMPUTATION_STRATEGIES.find(s => s.id === strategy)?.label;
        const reason = MISSING_MECHANISMS.find(m => m.id === mechanism);
        $("#kdd-missing-side").innerHTML = `
          ${table(["Medida", "Verdadeira", "Após a ação"], measures.map(([name, format]) => [name, format(report.truth), `<strong>${format(report.stats)}</strong>`]))}
          <p class="text-xs text-slate-600 dark:text-slate-300">Sem renda informada: <strong>${report.missing}</strong> pessoas.
          ${report.meanError === null ? "Nenhum valor foi preenchido." : `Erro médio de cada valor preenchido: <strong>${num(report.meanError)}</strong> reais.`}</p>
          ${note(`<strong>${action}.</strong> ${NOTES[strategy] ?? ""}`)}
          ${note(`<strong>${reason?.label}:</strong> ${reason?.detail}. Os valores da tabela são de um sorteio; a aba de teoria resume o que se repete em 200.`)}
        `;
      }

      onChips(root, "data-kdd-mechanism", id => { mechanism = id || mechanism; render(); });
      onChips(root, "data-kdd-impute", id => { strategy = id || strategy; render(); });
      return render;
    }
  };
}
