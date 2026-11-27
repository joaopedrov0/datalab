// Aba "Texto & Teoria" da Introdução à Mineração de Dados.

const heading = title => `<h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">${title}</h3>`;
const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline">${text}</a>`;
const formula = tex => `<div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">$$${tex}$$</div>`;
const decoding = items => `
  <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
    <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Decodificação de Notação e Termos</div>
    <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">${items.map(i => `<li>${i}</li>`).join("")}</ul>
  </blockquote>
`;
const section = (id, title, body) => `<section id="${id}" class="space-y-4 scroll-mt-10">${heading(title)}${body}</section>`;

export const THEORY_HTML = [
  section("sec-intro-origem", "1. Origem e Contexto Histórico", `
    <p>A partir dos anos 1960 e 1970, os bancos de dados tornaram possível guardar e consultar registros em grande escala. Consultas e relatórios respondiam bem a perguntas já formuladas. Com bases cada vez maiores, surgiu outra necessidade: encontrar regularidades que ninguém tinha pensado em procurar.</p>
    <p>A área reúne ideias que já existiam em <strong>estatística</strong>, <strong>bancos de dados</strong> e <strong>aprendizado de máquina</strong>. A expressão <em>Knowledge Discovery in Databases</em> (KDD) ganhou um workshop próprio em 1989, organizado por <strong>Gregory Piatetsky-Shapiro</strong>. Em 1996, <strong>Usama Fayyad</strong>, Piatetsky-Shapiro e <strong>Padhraic Smyth</strong> publicaram ${link("https://ojs.aaai.org/aimagazine/index.php/aimagazine/article/view/1230", "<em>From Data Mining to Knowledge Discovery in Databases</em>")}, que organizou o vocabulário usado até hoje.</p>
    <p>Depois, o crescimento do volume de dados trouxe modelos de processamento distribuído, como o ${link("https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/", "MapReduce")}, descrito pelo Google em 2004. Bibliotecas abertas, como o ${link("https://jmlr.org/papers/v12/pedregosa11a.html", "scikit-learn")}, apresentado em artigo de 2011, tornaram muitos algoritmos acessíveis a quem programa em Python.</p>
  `),
  section("sec-intro-conceito", "2. O que é Mineração de Dados", `
    <p>Imagine o caixa de um mercado. Perguntar quantas vezes o café foi vendido ontem é uma consulta: você sabe o que quer. Perguntar <em>o que costuma sair junto com o quê</em> é diferente, porque há muitos pares possíveis e você não sabe em qual olhar. Mineração de dados é a busca sistemática por padrões úteis nesse tipo de situação.</p>
    <p>Na definição de Fayyad e colegas, o KDD é o processo não trivial de identificar padrões <strong>válidos</strong>, <strong>novos</strong>, <strong>potencialmente úteis</strong> e <strong>compreensíveis</strong>. A mineração é a etapa desse processo em que os algoritmos extraem os padrões. No uso cotidiano, os dois termos às vezes são tratados como sinônimos.</p>
    <p>Para decidir se dois itens aparecem juntos mais do que o esperado, a primeira demonstração compara o que foi observado com o que ocorreria se um item não dependesse do outro:</p>
    ${formula("\\text{razão}(A, B) = \\frac{P(A \\cap B)}{P(A)\\,P(B)}")}
    ${decoding([
      "<strong>$P(A)$ e $P(B)$:</strong> fração dos pedidos que contêm o item $A$ e o item $B$.",
      "<strong>$P(A \\cap B)$:</strong> fração dos pedidos que contêm os dois.",
      "<strong>Razão igual a 1:</strong> os itens aparecem juntos tanto quanto se fossem independentes. Acima de 1, aparecem juntos mais vezes. Essa medida se chama <em>lift</em> e volta no capítulo de regras de associação."
    ])}
    <p>Minerar interessa por três motivos principais: extrair conhecimento útil, prever comportamentos e apoiar decisões e a melhoria de processos. A área combina estatística, aprendizado de máquina, inteligência artificial e bancos de dados, de forma automática ou com acompanhamento de pessoas.</p>
    <p>As fronteiras entre áreas vizinhas não são rígidas, mas uma distinção prática ajuda:</p>
    <ul class="space-y-2 list-disc pl-5">
      <li><strong>Análise de dados:</strong> descreve e visualiza o que está nos dados para responder perguntas.</li>
      <li><strong>Mineração de dados:</strong> busca padrões em grandes volumes, inclusive os que ninguém formulou antes.</li>
      <li><strong>Ciência de dados:</strong> termo mais amplo, que inclui análise, modelagem preditiva e o ciclo de colocar resultados em uso.</li>
    </ul>
    <p>Uma razão alta não prova que existe um padrão. Quando se testam muitos pares com poucos registros, alguns se destacam por acaso. Ela também não diz que comprar um item <em>causa</em> a compra do outro.</p>
  `),
  section("sec-intro-tarefas", "3. Tarefas de Mineração", `
    <p>As tarefas se distinguem pelo que recebem e pelo que devolvem. Nas <strong>supervisionadas</strong>, os dados de treino trazem a resposta: a <strong>classificação</strong> prevê uma categoria e a <strong>regressão</strong>, um número. Nas <strong>não supervisionadas</strong>, não há resposta pronta: o <strong>agrupamento</strong> reúne registros parecidos e as <strong>regras de associação</strong> descrevem itens que aparecem juntos.</p>
    <p>A <strong>detecção de anomalias</strong> procura registros que fogem do padrão e pode ou não usar exemplos rotulados. A <strong>redução de dimensionalidade</strong> representa os dados com menos variáveis, seja para visualizá-los, seja como preparação para outra técnica.</p>
  `),
  section("sec-intro-processo", "4. Onde a Mineração Entra no Processo", `
    <p>Uma forma de enumerar as etapas de um projeto de mineração é: (1) <strong>coletar e integrar</strong> dados de várias fontes; (2) <strong>pré-processar</strong>, removendo ruídos e inconsistências; (3) <strong>selecionar</strong> os atributos relevantes; (4) <strong>minerar</strong>, aplicando os algoritmos; (5) <strong>avaliar e interpretar</strong> os padrões; e (6) <strong>apresentar e usar</strong> os resultados.</p>
    <p>Um algoritmo só trabalha com o que recebe. Antes dele vêm a <strong>seleção</strong> dos dados relevantes, o <strong>pré-processamento</strong> (valores ausentes, duplicados e inconsistências) e a <strong>transformação</strong> para um formato adequado. Depois vêm a <strong>interpretação</strong> e a <strong>avaliação</strong> dos padrões. O processo não é uma linha reta: um resultado ruim costuma mandar o trabalho de volta a uma etapa anterior. O próximo capítulo percorre essas etapas.</p>
  `),
  section("sec-intro-desafios", "5. Desafios", `
    <ul class="space-y-2 list-disc pl-5">
      <li><strong>Qualidade dos dados:</strong> ausências, erros, duplicidades e inconsistências podem produzir padrões que não existem.</li>
      <li><strong>Privacidade:</strong> dados pessoais exigem base legal e proteção. No Brasil, vale a ${link("https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-publicacaooriginal-156212-pl.html", "Lei Geral de Proteção de Dados (Lei nº 13.709/2018)")}, que trata dados de saúde como sensíveis; na União Europeia, o ${link("https://eur-lex.europa.eu/eli/reg/2016/679/oj", "GDPR")}.</li>
      <li><strong>Interpretação:</strong> correlação não é causa, e modelos complexos podem ser difíceis de explicar.</li>
      <li><strong>Alta dimensionalidade:</strong> com muitas variáveis, os dados ficam esparsos e as distâncias podem perder contraste.</li>
      <li><strong>Escala:</strong> volumes grandes pressionam tempo e memória, e podem exigir processamento distribuído.</li>
      <li><strong>Escolha do algoritmo:</strong> depende da pergunta, dos dados e de como o resultado será avaliado.</li>
    </ul>
    <p>O efeito das dimensões pode ser medido comparando a menor e a maior distância até um ponto de consulta:</p>
    ${formula("c(d) = \\frac{D_{\\min}}{D_{\\max}} \\qquad D = \\sqrt{\\sum_{j=1}^{d} (x_j - q_j)^2}")}
    ${decoding([
      "<strong>$d$:</strong> número de variáveis.",
      "<strong>$x_j$ e $q_j$:</strong> valor da variável $j$ em um ponto da base e no ponto de consulta.",
      "<strong>$D_{\\min}$ e $D_{\\max}$:</strong> menor e maior distância encontradas. Quando $c(d)$ se aproxima de 1, o vizinho mais próximo quase não se distingue do mais distante."
    ])}
    <p>Esse comportamento foi analisado por Beyer e colegas em ${link("https://link.springer.com/chapter/10.1007/3-540-49257-7_15", "<em>When Is \"Nearest Neighbor\" Meaningful?</em>")} (1999), sob condições específicas sobre os dados. A demonstração usa pontos uniformes e independentes, um caso desfavorável. Dados reais com estrutura podem manter vizinhanças úteis mesmo com muitas colunas.</p>
  `),
  section("sec-intro-aplicacoes", "6. Aplicações e Ferramentas", `
    <ul class="space-y-2 list-disc pl-5">
      <li><strong>Marketing:</strong> segmentar clientes por comportamento de compra, direcionar campanhas, recomendar produtos e analisar a cesta de compras.</li>
      <li><strong>Finanças:</strong> sinalizar transações suspeitas, estimar o risco de inadimplência na concessão de crédito e modelar séries de preços, com a ressalva de que prever mercados é difícil e incerto.</li>
      <li><strong>Saúde:</strong> apoiar o diagnóstico a partir de exames, buscar padrões em prontuários e prever a demanda por leitos e medicamentos.</li>
      <li><strong>Educação:</strong> identificar risco de evasão, perceber cedo dificuldades de aprendizagem e sugerir atividades de reforço.</li>
      <li><strong>Indústria:</strong> controlar a qualidade e prever falhas.</li>
    </ul>
    <p>Em todos os casos, o padrão encontrado apoia uma decisão e precisa ser avaliado no contexto em que será usado.</p>
    <p>Entre as ferramentas há:</p>
    <ul class="space-y-2 list-disc pl-5">
      <li><strong>Ambientes visuais:</strong> Orange, em que se ligam blocos arrastáveis, bom para aprender e prototipar; KNIME, com fluxos visuais que se integram a Python e R; RapidMiner, que cobre da preparação à avaliação sem exigir código; e ${link("https://ml.cms.waikato.ac.nz/weka/", "Weka")}, criado na Nova Zelândia e muito usado no ensino.</li>
      <li><strong>Programação:</strong> Python com pandas, Matplotlib e scikit-learn, além de bibliotecas de aprendizado profundo.</li>
      <li><strong>Serviços em nuvem:</strong> como Google BigQuery, Azure Machine Learning e Amazon SageMaker, para volumes grandes com capacidade ajustável.</li>
      <li><strong>Visualização de negócios:</strong> como Power BI e Tableau.</li>
    </ul>
    <p>Planos e recursos dessas ferramentas mudam com o tempo; consulte a documentação antes de escolher. As perguntas sobre dados, tarefa e avaliação continuam as mesmas.</p>
  `),
  section("sec-intro-referencias", "7. Referências Bibliográficas", `
    <ul class="space-y-3 text-sm list-disc pl-5">
      <li><strong>CASTRO, L. N. de; FERRARI, D. G.</strong> (2016). <em>Introdução à Mineração de Dados</em>. Saraiva.</li>
      <li><strong>FAYYAD, U.; PIATETSKY-SHAPIRO, G.; SMYTH, P.</strong> (1996). <em>From Data Mining to Knowledge Discovery in Databases</em>. AI Magazine, v. 17, n. 3. ${link("https://ojs.aaai.org/aimagazine/index.php/aimagazine/article/view/1230", "AAAI")}</li>
      <li><strong>LESKOVEC, J.; RAJARAMAN, A.; ULLMAN, J.</strong> <em>Mining of Massive Datasets</em>. ${link("http://www.mmds.org/", "Livro aberto")}</li>
      <li><strong>BEYER, K.; GOLDSTEIN, J.; RAMAKRISHNAN, R.; SHAFT, U.</strong> (1999). <em>When Is "Nearest Neighbor" Meaningful?</em> ICDT. ${link("https://link.springer.com/chapter/10.1007/3-540-49257-7_15", "Springer")}</li>
      <li><strong>PEDREGOSA, F. et al.</strong> (2011). <em>Scikit-learn: Machine Learning in Python</em>. JMLR, v. 12. ${link("https://jmlr.org/papers/v12/pedregosa11a.html", "JMLR")}</li>
    </ul>
  `)
].join("\n");
