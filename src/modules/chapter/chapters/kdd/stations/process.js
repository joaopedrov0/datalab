// Estação interativa: as etapas do KDD e outras três visões do mesmo caminho.

import { intro, stage, chipGroup, onChips, pressChips, note } from "../ui.js";

const step = (name, input, action, output, extra = {}) => ({ name, input, action, output, ...extra });

// Caso-guia fictício: uma rede de academias quer reduzir cancelamentos.
export const PROCESS_VIEWS = [
  {
    id: "kdd",
    label: "KDD em 7 etapas",
    loop: "O caminho não é de mão única: há repetições dentro de cada etapa e voltas entre elas, até o resultado ser útil.",
    steps: [
      step("Limpeza", "Cadastro com campos vazios, erros e linhas repetidas", "Tratar valores incompletos, fora do padrão e inconsistentes", "Uma linha confiável por aluno", { back: "Um padrão estranho adiante costuma revelar um erro que passou." }),
      step("Integração", "Cadastro, pagamentos e catraca em sistemas separados", "Unir as fontes, alinhar esquemas, resolver redundâncias e conflitos", "Uma visão única do aluno", { back: "Chaves que não casam mandam o trabalho de volta à limpeza." }),
      step("Seleção", "Muitas tabelas, colunas e arquivos", "Recuperar só o que é relevante para a pergunta", "Alunos e atributos ligados ao cancelamento", { back: "Se nada explica o cancelamento, talvez falte um dado que ficou de fora." }),
      step("Transformação", "Uma linha por visita e por pagamento", "Agregar, generalizar, normalizar e criar atributos", "Uma linha por aluno, com visitas por mês e faixa etária", { back: "Trocar a faixa ou a janela de tempo pode mudar o que se descobre." }),
      step("Mineração", "A tabela preparada", "Aplicar métodos que extraem padrões (classificação, associação, agrupamento…)", "Regras e modelos candidatos", { back: "Um resultado fraco pede outro método, outros atributos ou outros dados." }),
      step("Avaliação de padrões", "Muitos padrões candidatos", "Manter o que é válido, novo, útil e interpretável", "Poucos padrões que valem como conhecimento", { back: "Se nada passa, a pergunta ou a preparação precisa ser revista." }),
      step("Apresentação", "Os padrões aprovados", "Mostrar com tabelas, gráficos, relatórios ou mapas, no vocabulário de quem decide", "“Procurar quem veio menos de 4 vezes no primeiro mês”", { back: "As perguntas de quem decide abrem um novo ciclo." })
    ]
  },
  {
    id: "ml",
    label: "Visão de ML e estatística",
    loop: "É uma visão comum em aprendizado de máquina e estatística: a mineração fica no meio, entre preparar e interpretar.",
    steps: [
      step("Dados de entrada", "Bases e arquivos disponíveis", "Reunir o que será analisado", "Matéria-prima do processo"),
      step("Pré-processamento", "Dados brutos", "Integração, normalização, seleção de atributos e redução de dimensionalidade", "Dados prontos para o algoritmo"),
      step("Mineração", "Dados preparados", "Descoberta de padrões, associação e correlação, classificação, agrupamento, análise de valores atípicos", "Padrões e modelos"),
      step("Pós-processamento", "Padrões e modelos", "Avaliar, selecionar, interpretar e visualizar", "Padrões, informação e conhecimento")
    ]
  },
  {
    id: "bi",
    label: "Visão de BI (pirâmide)",
    loop: "Em Business Intelligence, cada camada sustenta a de cima, e o potencial de apoiar decisões cresce em direção ao topo.",
    pyramid: true,
    steps: [
      step("Fontes de dados", "Arquivos, documentos, páginas da web, experimentos, bancos de dados", "Registrar e guardar", "Dados disponíveis", { who: "Administrador de banco de dados" }),
      step("Preparação e armazém", "Fontes dispersas", "Pré-processar, integrar e guardar em um data warehouse", "Base consolidada", { who: "Administrador de banco de dados" }),
      step("Exploração", "Base consolidada", "Resumos estatísticos, consultas e relatórios", "Entendimento do que há nos dados", { who: "Analista de dados" }),
      step("Mineração", "Dados já explorados", "Descobrir informação que ninguém consultou diretamente", "Padrões", { who: "Analista de dados" }),
      step("Apresentação", "Padrões", "Aplicar técnicas de visualização", "Material para discussão", { who: "Analista de negócios" }),
      step("Tomada de decisão", "Resultados apresentados", "Decidir e agir", "Mudança no negócio", { who: "Usuário final" })
    ]
  },
  {
    id: "web",
    label: "Exemplo: mineração na web",
    loop: "Um exemplo de arcabouço para a web. Ao final, os padrões são usados ou guardados em uma base de conhecimento.",
    steps: [
      step("Limpeza", "Registros de acesso a um site", "Retirar acessos de robôs, erros e repetições", "Acessos de pessoas"),
      step("Integração", "Acessos, cadastro e catálogo", "Unir várias fontes", "Navegação ligada a páginas e perfis"),
      step("Armazenamento", "Dados integrados", "Guardar em um repositório analítico", "Histórico consultável"),
      step("Cubo de dados", "Histórico", "Organizar totais por tempo, página e região", "Visões em várias dimensões"),
      step("Seleção", "Cubo e tabelas", "Escolher o recorte da pergunta", "Dados para minerar"),
      step("Mineração", "Recorte escolhido", "Buscar sequências e grupos de navegação", "Padrões de uso"),
      step("Apresentação", "Padrões de uso", "Mostrar os resultados", "Relatórios e gráficos"),
      step("Uso do conhecimento", "Padrões aceitos", "Aplicar no site ou guardar na base de conhecimento", "Conhecimento reutilizável")
    ]
  }
];

export function processStation() {
  return {
    id: "kdd-processo",
    title: "O processo de KDD de ponta a ponta",
    intro: intro("KDD é o processo de tirar conhecimento útil de dados; a mineração é uma de suas etapas. Clique nas etapas para acompanhar uma rede de academias fictícia que quer reduzir cancelamentos, e compare outras formas de desenhar o caminho."),
    stage: stage("kdd-processo-stage",
      chipGroup("data-kdd-view", PROCESS_VIEWS, "Visão"),
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="fit-col fit-scroll lg:col-span-5 space-y-1.5" id="kdd-process-steps"></div>
        <div class="fit-col fit-scroll lg:col-span-7 space-y-3" id="kdd-process-detail" aria-live="polite"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let viewId = "kdd";
      let index = 0;

      function render() {
        const view = PROCESS_VIEWS.find(v => v.id === viewId);
        const current = view.steps[index] ?? view.steps[0];
        pressChips(root, "data-kdd-view", id => id === viewId);

        const order = view.steps.map((_, i) => i);
        if (view.pyramid) order.reverse();
        $("#kdd-process-steps").innerHTML = order.map(i => `
          <button type="button" data-kdd-step="${i}" class="chip block text-left mx-auto" style="width:${view.pyramid ? 100 - i * 9 : 100}%" aria-pressed="${i === index}">
            <span class="font-mono mr-1">${i + 1}.</span> ${view.steps[i].name}
          </button>`).join("") + (view.pyramid ? `<p class="text-[11px] text-slate-500 text-center">Topo: decisão. Base: dados.</p>` : "");

        const field = (title, value) => `<div><span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">${title}</span><p class="text-sm text-slate-700 dark:text-slate-200">${value}</p></div>`;
        $("#kdd-process-detail").innerHTML = `
          <p class="text-base font-bold text-slate-900 dark:text-white">${current.name}</p>
          ${field("Entra", current.input)}
          ${field("O que se faz", current.action)}
          ${field("Sai", current.output)}
          ${current.who ? field("Quem costuma atuar", current.who) : ""}
          ${current.back ? field("Por que se volta atrás", current.back) : ""}
          ${note(view.loop)}
        `;

        root.querySelectorAll("[data-kdd-step]").forEach(button => {
          button.addEventListener("click", () => {
            index = Number(button.getAttribute("data-kdd-step"));
            render();
          });
        });
      }

      onChips(root, "data-kdd-view", id => {
        viewId = id || viewId;
        index = 0;
        render();
      });
      return render;
    }
  };
}
