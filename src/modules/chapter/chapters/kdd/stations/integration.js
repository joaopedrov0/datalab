// Estação interativa: unir duas fontes com esquemas diferentes.

import { REGISTRY, PAYMENTS, integrate, redundancyCheck } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, card, note, table, num } from "../ui.js";

const JOINS = [{ id: "inner", label: "Interna" }, { id: "left", label: "À esquerda (cadastro)" }, { id: "outer", label: "Completa" }];
const FIXES = [
  { id: "matchKeys", label: "Alinhar o tipo da chave" },
  { id: "convertUnit", label: "Centavos em reais" },
  { id: "aggregate", label: "Antes, somar pagamentos por aluno" }
];

export function integrationStation() {
  return {
    id: "kdd-integracao",
    title: "Integrar fontes",
    intro: intro("O cadastro chama a chave de matricula e a guarda como número; o financeiro usa cod_aluno, em texto com zeros à esquerda. A mensalidade contratada dos cinco alunos soma 500 reais: ligue as correções e confira quando o resultado bate."),
    stage: stage("kdd-integracao-stage",
      chipGroup("data-kdd-fix", FIXES, "Correções") + chipGroup("data-kdd-join", JOINS, "Junção"),
      `<div id="kdd-join-cards" class="grid grid-cols-2 lg:grid-cols-4 gap-2" aria-live="polite"></div>
      <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-join-sources" class="fit-col fit-scroll lg:col-span-5 space-y-3"></div>
        <div id="kdd-join-result" class="fit-col fit-scroll lg:col-span-7 space-y-2"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const options = { matchKeys: false, convertUnit: false, aggregate: false, join: "left" };

      function render() {
        pressChips(root, "data-kdd-fix", id => options[id] === true);
        pressChips(root, "data-kdd-join", id => id === options.join);
        const result = integrate(options);

        $("#kdd-join-cards").innerHTML = [
          card("Linhas no resultado", String(result.rows.length), `${result.members} aluno(s) distinto(s)`),
          card("Linhas com os dois lados", String(result.matched), "cadastro e financeiro"),
          card("Soma da mensalidade contratada", num(result.contracted), "o correto é 500"),
          card("Soma do que foi pago", num(result.paid), options.convertUnit ? "reais" : "atenção: ainda em centavos")
        ].join("");

        $("#kdd-join-sources").innerHTML = table(["matricula", "nome", "cidade", "mensalidade", "total_anual"],
          REGISTRY.map(r => [r.matricula, r.nome, r.cidade, r.mensalidade, num(r.total_anual)]), { title: "Fonte A: cadastro" })
          + table(["cod_aluno", "municipio", "mes", "valor_centavos"],
            PAYMENTS.map(p => [`"${p.cod_aluno}"`, p.municipio, p.mes, num(p.valor_centavos)]), { title: "Fonte B: financeiro (uma linha por pagamento)" });

        const empty = `<span class="text-amber-700 dark:text-amber-400">∅</span>`;
        const warnings = [];
        if (!options.matchKeys) warnings.push("Nenhuma chave casa: o número 7 e o texto \"0007\" são valores diferentes. Há ferramentas que recusam essa união, como o pandas; outras devolvem o resultado vazio sem avisar.");
        if (options.matchKeys && !options.aggregate) warnings.push("Um aluno com três pagamentos aparece três vezes, e a mensalidade dele é somada três vezes.");
        if (options.join === "inner") warnings.push("A junção interna descarta, sem avisar, quem não aparece nos dois lados.");
        if (options.join === "outer") warnings.push("A junção completa mantém tudo. Com a chave alinhada, sobra um pagamento de alguém fora do cadastro, que pede investigação.");
        if (result.conflicts.length) warnings.push(`Conflito de valor na matrícula ${result.conflicts.join(", ")}: as fontes discordam sobre a cidade. É preciso decidir qual vale, ou verificar se são coisas diferentes (moradia e cobrança, por exemplo).`);
        warnings.push(`Redundância: total_anual é sempre 12 × mensalidade (correlação ${num(redundancyCheck(), 2)}). Uma das duas colunas basta.`);
        warnings.push("Definição de esquema: matricula e cod_aluno são a mesma coisa; cidade e municipio parecem ser, e isso precisa ser confirmado.");

        $("#kdd-join-result").innerHTML = table(["matricula", "nome", "cidade", "municipio", "mensalidade", "pagtos.", "pago"],
          result.rows.map(r => [r.matricula, r.nome ?? empty, r.cidade ?? empty, r.municipio ?? empty, r.mensalidade ?? empty, r.pagamentos, r.pago === null ? empty : num(r.pago)]),
          { title: "Resultado da integração" }) + warnings.map(note).join("");
      }

      onChips(root, "data-kdd-fix", id => {
        if (!(id in options)) return;
        options[id] = !options[id];
        render();
      });
      onChips(root, "data-kdd-join", id => { options.join = id || options.join; render(); });
      return render;
    }
  };
}
