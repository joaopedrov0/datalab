// Estação interativa: diagnosticar e limpar um cadastro pequeno e sujo.

import { CLEANING_STEPS, DIRTY_MEMBERS, MEMBER_FIELDS, cleanMembers } from "../../../../../engine/preparation.js";
import { intro, stage, checkbox, card, note, table, num, escapeHtml, onChips, pressChips } from "../ui.js";

const HEADERS = ["matrícula", "nome", "cidade", "nasc.", "idade", "mensalidade", "plano", "início", "fim"];

export function cleaningStation() {
  return {
    id: "kdd-limpeza",
    title: "Diagnosticar e limpar",
    intro: intro("Este cadastro fictício tem 12 linhas e defeitos de vários tipos. Ligue os passos um a um e observe o resumo. Depois, antecipe a remoção de duplicatas e veja se a ordem importa."),
    stage: stage("kdd-limpeza-stage",
      `<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Passos de limpeza">
        ${CLEANING_STEPS.map((s, i) => `<button type="button" data-kdd-clean="${s.id}" class="chip">${i + 1}. ${s.label}</button>`).join("")}
      </div>
      ${checkbox("kdd-clean-first", "Remover duplicatas antes de tudo")}`,
      `<div id="kdd-clean-cards" class="grid grid-cols-2 lg:grid-cols-5 gap-2" aria-live="polite"></div>
      <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-clean-table" class="fit-col fit-scroll lg:col-span-9 overflow-x-auto"></div>
        <div id="kdd-clean-side" class="fit-col fit-scroll lg:col-span-3 space-y-2"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const enabled = new Set();
      let dedupeFirst = false;
      let lastStep = null;

      function render() {
        const { rows, flags, report } = cleanMembers([...enabled], { dedupeFirst });
        pressChips(root, "data-kdd-clean", id => enabled.has(id));

        $("#kdd-clean-cards").innerHTML = [
          card("Linhas", String(report.rows), `${DIRTY_MEMBERS.length} no original`),
          card("Matrículas repetidas", String(report.repeatedIds), "deveria ser 0"),
          card("Cidades distintas", String(report.cities), "o cadastro cobre 3"),
          card("Idade média", num(report.meanAge, 1), report.agesAreNumbers ? "coluna numérica" : "a coluna ainda é texto"),
          card("Maior mensalidade", report.maxFee === null ? "texto" : num(report.maxFee, 2), report.maxFee === null ? "não dá para calcular" : "reais")
        ].join("");

        $("#kdd-clean-table").innerHTML = table(HEADERS, rows.map(row => MEMBER_FIELDS.map(field => {
          const flagged = flags.some(f => f.matricula === row.matricula && f.field === field);
          const value = row[field];
          if (value === null) return `<span class="font-mono text-amber-700 dark:text-amber-400">∅ ausente</span>`;
          const shown = typeof value === "number" ? (field === "mensalidade" ? num(value, 2) : String(value)) : escapeHtml(value).replace(/ $/, "␣");
          return flagged ? `<span class="font-bold text-red-600 dark:text-red-400">⚠ ${shown}</span>` : `<span class="font-mono">${shown || "—"}</span>`;
        })), { title: "␣ marca um espaço sobrando. Na coluna fim, — quer dizer aluno ativo; nas outras, campo vazio." });

        const step = CLEANING_STEPS.find(s => s.id === lastStep);
        const missing = MEMBER_FIELDS.filter(f => report.nonNull[f] < report.rows)
          .map(f => `${f}: ${report.rows - report.nonNull[f]}`);
        $("#kdd-clean-side").innerHTML = [
          note(step ? `<strong>${step.label}.</strong> ${step.detail}` : "Comece pelo diagnóstico: o que está vazio, repetido, escrito de formas diferentes ou é impossível?"),
          note(`<strong>Ausentes reconhecidos:</strong> ${missing.length ? missing.join("; ") : "nenhum (os códigos ainda parecem dados)"}`),
          flags.length ? note(`<strong>Violações:</strong> ${flags.map(f => `matrícula ${f.matricula}, ${f.message}`).join("; ")}. A regra aponta o problema, mas não diz qual valor está certo.`) : "",
          enabled.has("duplicates") && report.repeatedIds ? note(`<strong>Ainda há ${report.repeatedIds} matrícula(s) repetida(s):</strong> linhas escritas de formas diferentes são, para o computador, linhas diferentes.`) : "",
          enabled.size === CLEANING_STEPS.length ? note("A mensalidade de 999,00 continua lá. Ela tem formato válido e não viola nenhuma das regras: é um valor fora do padrão, assunto das próximas estações.") : ""
        ].join("");
      }

      onChips(root, "data-kdd-clean", id => {
        if (!id) return;
        if (enabled.has(id)) enabled.delete(id);
        else enabled.add(id);
        lastStep = enabled.has(id) ? id : null;
        render();
      });
      $("#kdd-clean-first").addEventListener("change", e => {
        dedupeFirst = e.target.checked;
        render();
      });
      return render;
    }
  };
}
