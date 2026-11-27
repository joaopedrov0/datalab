// Estação interativa: filtrar padrões interessantes e escolher como apresentá-los.

import { candidatePatterns, MIN_COVERAGE } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, note, table, barList, num, pct, GRAY } from "../ui.js";

const CRITERIA = [{ id: "valid", label: "Válido" }, { id: "novel", label: "Novo" }, { id: "useful", label: "Útil" }, { id: "interpretable", label: "Interpretável" }];
export const FORMATS = [
  { id: "report", label: "Relatório" },
  { id: "chart", label: "Gráfico" },
  { id: "table", label: "Tabela" },
  { id: "map", label: "Mapa" },
  { id: "solid", label: "Figura 3D" }
];

function presentation(format, pattern) {
  const c = pattern.confirmed;
  if (format === "report") {
    return note(`“Entre ${num(c.covered)} alunos com menos de 4 visitas no primeiro mês, ${num(c.hits)} cancelaram (${pct(c.confidence)}). No grupo de confirmação inteiro, a taxa foi de ${pct(c.base)}. Sugestão: procurar esses alunos ainda no primeiro mês e medir se o contato muda algo.”`)
      + note("Serve a quem vai decidir: informa o tamanho do grupo, a base de comparação e a ação, sem afirmar causa.");
  }
  if (format === "chart") {
    return barList([{ label: "Alunos da regra", value: c.confidence }, { label: "Todos os alunos", value: c.base, color: GRAY }], { max: 1, format: v => pct(v) })
      + note("Compara de relance. A escala começa no zero e há um grupo de referência.");
  }
  if (format === "table") {
    return table(["Amostra", "Na regra", "Cancelaram", "Taxa", "Taxa geral", "Razão"], [["Descoberta", pattern.found], ["Confirmação", c]].map(([name, s]) => [name, s.covered, s.hits, pct(s.confidence), pct(s.base), num(s.lift, 2)]))
      + note("Boa para conferir valores exatos e para quem vai auditar a análise.");
  }
  if (format === "map") return note("Informação geográfica ajuda quando o lugar faz parte do padrão, como cancelamento por unidade ou bairro. Esta regra não tem lugar: um mapa não acrescentaria nada.");
  return note("Figuras tridimensionais podem ajudar com superfícies e dados espaciais, de preferência com rotação. Para comparar duas taxas, a perspectiva atrapalha a leitura dos comprimentos.");
}

export function evaluationStation() {
  return {
    id: "kdd-avaliar",
    title: "Avaliar padrões e apresentar",
    intro: intro("Cinco regras vieram de uma amostra de 400 alunos fictícios e foram conferidas em outros 400. Exija os critérios de um padrão interessante, um a um, e escolha como apresentar o que sobrar."),
    stage: stage("kdd-avaliar-stage",
      chipGroup("data-kdd-criterion", CRITERIA, "Exigir"),
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-eval-list" class="fit-col fit-scroll lg:col-span-7 space-y-1.5" aria-live="polite"></div>
        <div class="fit-col fit-scroll lg:col-span-5 space-y-2">
          <div class="text-xs">${chipGroup("data-kdd-format", FORMATS, "Apresentar a 1ª regra em")}</div>
          <div id="kdd-eval-format" class="space-y-2" aria-live="polite"></div>
        </div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const patterns = candidatePatterns();
      const required = new Set();
      let format = "report";

      function render() {
        pressChips(root, "data-kdd-criterion", id => required.has(id));
        pressChips(root, "data-kdd-format", id => id === format);
        const passes = p => [...required].every(c => p.checks[c]);
        $("#kdd-eval-list").innerHTML = `<p class="text-xs text-slate-500">Seguem <strong>${patterns.filter(passes).length}</strong> de ${patterns.length}. Válido: ao menos ${MIN_COVERAGE} alunos na confirmação e razão de 1,2 ou mais (taxa na regra ÷ taxa geral). “Novo” e “útil” são julgamentos de quem conhece o negócio, declarados aqui.</p>`
          + patterns.map(p => `
            <div class="p-2 rounded-lg border ${passes(p) ? "border-emerald-600" : "border-slate-200 dark:border-slate-700 opacity-50"} text-xs">
              <div class="flex justify-between gap-2"><strong>${p.text}</strong><span class="whitespace-nowrap">${passes(p) ? "✓ segue" : "✗ sai"}</span></div>
              <p class="font-mono text-[11px] text-slate-500">descoberta: ${pct(p.found.confidence)} de ${p.found.covered}, razão ${num(p.found.lift, 2)} · confirmação: ${pct(p.confirmed.confidence)} de ${p.confirmed.covered}, razão ${num(p.confirmed.lift, 2)}</p>
              <p class="text-[11px] text-slate-600 dark:text-slate-300">${CRITERIA.map(c => `${p.checks[c.id] ? "✓" : "✗"} ${c.label.toLowerCase()}`).join(" · ")}. ${p.why}</p>
            </div>`).join("");
        $("#kdd-eval-format").innerHTML = presentation(format, patterns[0]);
      }

      onChips(root, "data-kdd-criterion", id => {
        if (!id) return;
        if (required.has(id)) required.delete(id);
        else required.add(id);
        render();
      });
      onChips(root, "data-kdd-format", id => { format = id || format; render(); });
      return render;
    }
  };
}
