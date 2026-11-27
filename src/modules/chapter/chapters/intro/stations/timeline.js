// Estação interativa: linha do tempo da mineração de dados e tendências.

export const ERAS = [
  {
    id: "1960", label: "1960", title: "Armazenar e consultar",
    text: "Os bancos de dados eletrônicos se espalham. O foco é guardar registros e recuperá-los.",
    question: "Quantas unidades há no estoque?",
    brought: ["Bancos de dados eletrônicos", "Processamento de registros"]
  },
  {
    id: "1970", label: "1970", title: "Modelo relacional e SQL",
    text: "Codd propõe o modelo relacional em 1970. Linguagens de consulta como o SQL permitem perguntas estruturadas e se tornam a base dos relatórios.",
    question: "Quantos produtos foram vendidos neste mês?",
    brought: ["Sistemas gerenciadores de banco de dados", "Consultas declarativas"]
  },
  {
    id: "1980", label: "1980", title: "Relatórios e apoio à decisão",
    text: "Relatórios gerenciais e a ideia de inteligência de negócios ganham espaço, com análise sobretudo descritiva.",
    question: "Como as vendas variaram em relação ao mês anterior?",
    brought: ["Relatórios gerenciais", "Análise descritiva"]
  },
  {
    id: "1990", label: "1990", title: "KDD e mineração de dados",
    text: "Depois do primeiro workshop de KDD, em 1989, o processo de descoberta de conhecimento é organizado e surgem ferramentas dedicadas, como Weka e Clementine.",
    question: "Que padrões de consumo existem no histórico de compras?",
    brought: ["Vocabulário do processo de KDD", "Ferramentas de mineração"]
  },
  {
    id: "2000", label: "2000", title: "Web e grandes volumes",
    text: "Web, redes sociais e sensores multiplicam os dados. Processamento distribuído, como MapReduce e depois Hadoop, responde à escala.",
    question: "O que milhões de registros dizem sobre o comportamento de compra?",
    brought: ["Armazenamento e processamento distribuídos", "Volume, variedade e velocidade"]
  },
  {
    id: "2010", label: "2010", title: "Aprendizado de máquina acessível",
    text: "Bibliotecas abertas como scikit-learn, TensorFlow e PyTorch se difundem, e o aprendizado profundo avança em imagens e texto. Ferramentas visuais popularizam a análise.",
    question: "Dá para classificar automaticamente uma imagem médica?",
    brought: ["Bibliotecas abertas", "Aprendizado profundo"]
  },
  {
    id: "2020", label: "2020", title: "Fluxos, sensores e automação",
    text: "Cresce a análise de dados em fluxo, vindos de dispositivos conectados, com parte do processamento perto de onde o dado nasce. Ferramentas de AutoML e de pouco código automatizam etapas.",
    question: "A leitura que acabou de chegar do sensor pede alguma ação agora?",
    brought: ["Análise em tempo real", "Internet das Coisas e computação de borda", "AutoML e low-code"]
  },
  {
    id: "futuro", label: "Tendências", title: "Para onde a área aponta",
    text: "São expectativas, e não fatos consumados: integração mais forte com inteligência artificial, inclusive generativa; decisões em tempo real; processamento distribuído; e mais cobrança por explicação, auditoria, privacidade e combate a vieses.",
    question: "Conseguimos explicar e auditar a decisão que o sistema tomou?",
    brought: ["Sistemas explicáveis e auditáveis", "Ética, privacidade e viés"]
  }
];

export function timelineStation() {
  return {
    id: "demo-linha-do-tempo",
    title: "Linha do tempo",
    intro: `
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
        Cada período mudou o tipo de pergunta que se conseguia fazer aos dados. Percorra a linha do tempo. As datas indicam a época em que cada ideia ganhou força, não o dia em que surgiu.
      </p>
    `,
    stage: `
      <div id="timeline-stage" class="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div class="flex flex-wrap gap-1.5 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs" role="group" aria-label="Períodos">
          ${ERAS.map((era, i) => `<button type="button" data-era="${i}" class="chip">${era.label}</button>`).join("")}
        </div>
        <div id="timeline-detail" class="fit-col fit-scroll space-y-4" aria-live="polite"></div>
      </div>
    `,
    setup(container) {
      let current = 0;

      function render() {
        const era = ERAS[current];
        container.querySelectorAll("[data-era]").forEach(button => {
          button.setAttribute("aria-pressed", String(Number(button.getAttribute("data-era")) === current));
        });
        container.querySelector("#timeline-detail").innerHTML = `
          <div class="flex gap-1" aria-hidden="true">
            ${ERAS.map((_, i) => `<span class="h-1.5 flex-1 rounded ${i <= current ? "bg-indigo-600" : "bg-slate-200 dark:bg-slate-700"}"></span>`).join("")}
          </div>
          <h4 class="text-lg font-bold text-slate-900 dark:text-white">${era.title}</h4>
          <p class="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">${era.text}</p>
          <div class="p-4 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900">
            <span class="block text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Uma pergunta típica</span>
            <p class="text-base font-semibold text-slate-900 dark:text-white">${era.question}</p>
          </div>
          <ul class="flex flex-wrap gap-2 text-xs">
            ${era.brought.map(item => `<li class="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700">${item}</li>`).join("")}
          </ul>
        `;
      }

      container.querySelectorAll("[data-era]").forEach(button => {
        button.addEventListener("click", () => {
          current = Number(button.getAttribute("data-era"));
          render();
        });
      });

      return render;
    }
  };
}
