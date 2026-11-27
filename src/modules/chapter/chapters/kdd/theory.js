// Aba "Texto & Teoria" de KDD e Preparação de Dados.

const heading = title => `<h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">${title}</h3>`;
const sub = title => `<h4 class="text-base font-bold text-slate-900 dark:text-white font-sans pt-2">${title}</h4>`;
const link = (href, label) => `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline">${label}</a>`;
const formula = tex => `<div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">$$${tex}$$</div>`;
const decoding = items => `
  <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
    <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Decodificação de Notação e Termos</div>
    <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">${items.map(i => `<li>${i}</li>`).join("")}</ul>
  </blockquote>
`;
const list = items => `<ul class="space-y-2 list-disc pl-5">${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
const code = content => `<pre class="chapter-code"><code>${content}</code></pre>`;
const section = (id, title, body) => `<section id="${id}" class="space-y-4 scroll-mt-10">${heading(title)}${body}</section>`;

export const THEORY_HTML = [
  section("sec-kdd-origem", "1. Origem e Motivação", `
    <p>A informatização de empresas, laboratórios e serviços passou a registrar quase tudo: transações eletrônicas, leituras de sensores e instrumentos, textos, fotos e a atividade em redes sociais e aplicativos. Armazenar ficou barato, e as bases cresceram para volumes que ninguém consegue ler linha por linha. Negócios, ciência e a própria sociedade são grandes fontes. Daí a imagem, muito repetida na área, de organizações <em>ricas em dados e pobres em informação</em>: há registros de sobra e falta saber o que eles querem dizer.</p>
    <p>Consultas, relatórios e planilhas respondem a perguntas já formuladas. Eles não dão conta, sozinhos, de procurar regularidades que ninguém pensou em perguntar. O interesse prático é direto: análise de mercado, detecção de fraudes, retenção de clientes, controle de produção e exploração científica são exemplos em que usar melhor os dados pode trazer vantagem.</p>
    <p>A expressão <em>Knowledge Discovery in Databases</em> (KDD) deu nome a um workshop em 1989, organizado por <strong>Gregory Piatetsky-Shapiro</strong>. Em 1996, <strong>Usama Fayyad</strong>, Piatetsky-Shapiro e <strong>Padhraic Smyth</strong> publicaram ${link("https://ojs.aaai.org/aimagazine/index.php/aimagazine/article/view/1230", "<em>From Data Mining to Knowledge Discovery in Databases</em>")}, que descreve o processo e situa a mineração dentro dele.</p>
  `),

  section("sec-kdd-conceitos", "2. Dado, Informação, Conhecimento e Mineração", `
    <p>Pense no registro de uma catraca de academia. Cada passagem, com matrícula e horário, é um <strong>dado</strong>: algo registrado e que pode ser processado. Quando os registros são organizados para descrever uma situação, como “a matrícula 105 veio duas vezes em março”, temos <strong>informação</strong>. Quando alguém compreende uma regularidade e sabe agir com ela, como “quem quase não aparece no primeiro mês tende a cancelar, e vale um contato”, fala-se em <strong>conhecimento</strong>. Costuma-se desenhar uma pirâmide: na base, muitos dados; no topo, pouco conhecimento, de maior valor para decidir. É um modelo didático, com definições que variam entre autores.</p>
    <p><strong>Mineração de dados</strong> é a extração, em grandes volumes, de padrões interessantes: não triviais, implícitos, antes desconhecidos e potencialmente úteis. A literatura e o mercado usam nomes próximos, como extração de conhecimento, análise de padrões, arqueologia de dados e, em um sentido mais amplo, apoio por <em>business intelligence</em>. Eles não são sinônimos exatos em todos os contextos.</p>
    <p>Nem toda operação com dados é mineração. Buscar o cadastro de um aluno ou somar as vendas de um mês é uma <strong>consulta</strong>: a pergunta define o resultado. Um <strong>sistema especialista</strong> que deduz conclusões a partir de regras escritas por pessoas aplica conhecimento existente, sem extraí-lo dos dados.</p>
    ${sub("KDD e mineração de dados")}
    <p>Em Fayyad e colegas, o <strong>KDD</strong> é o processo completo de descobrir conhecimento útil a partir de dados. A <strong>mineração</strong> é o passo que aplica algoritmos para produzir um conjunto de padrões, dentro de limites computacionais aceitáveis. O processo inclui ainda entender o problema, escolher, preparar e amostrar dados, escolher a técnica e interpretar os resultados. Na conversa do dia a dia, e em parte da literatura, “mineração de dados” nomeia o processo inteiro. Ao ler, vale conferir em qual sentido o termo está sendo usado.</p>
  `),

  section("sec-kdd-processo", "3. O Processo e Outras Formas de Desenhá-lo", `
    <p>Uma organização comum, usada nas demonstrações, tem sete etapas: <strong>limpeza</strong>, <strong>integração</strong>, <strong>seleção</strong>, <strong>transformação</strong>, <strong>mineração</strong>, <strong>avaliação de padrões</strong> e <strong>apresentação do conhecimento</strong>. A ordem não é rígida: muitas vezes é preciso integrar antes de perceber o que limpar. O processo é <strong>iterativo</strong>, com repetições dentro de uma etapa e voltas entre etapas, até chegar a um resultado útil. Fayyad e colegas agrupam as etapas de outra maneira (seleção, pré-processamento, transformação, mineração e interpretação ou avaliação).</p>
    <p>O KDD é <strong>interdisciplinar</strong>: reúne bancos de dados, estatística e aprendizado de máquina, e pode pedir outras áreas conforme o tipo de dado, como processamento de texto, de imagens ou de dados geográficos. As tecnologias precisam ser escolhidas de acordo com o problema.</p>
    ${list([
      "<strong>Visão de bancos de dados e data warehouse:</strong> destaca limpeza e integração em um repositório, depois seleção e transformação, com a mineração como peça central da descoberta.",
      "<strong>Visão de aprendizado de máquina e estatística:</strong> entrada, pré-processamento (integração, normalização, seleção de atributos, redução de dimensionalidade), mineração (padrões, associação e correlação, classificação, agrupamento, valores atípicos) e pós-processamento (avaliação, seleção, interpretação e visualização).",
      "<strong>Visão de Business Intelligence:</strong> uma pirâmide que vai das fontes de dados à preparação e ao data warehouse, à exploração (resumos, consultas, relatórios), à mineração, à apresentação e à decisão. Em linhas gerais, o administrador de banco de dados atua na base, o analista de dados no meio, o analista de negócios na apresentação e o usuário final na decisão.",
      "<strong>Exemplo na web:</strong> limpeza, integração de várias fontes, armazenamento, construção de um cubo de dados (totais organizados em várias dimensões, como tempo, página e região), seleção, mineração, apresentação e uso ou registro dos padrões em uma base de conhecimento."
    ])}
  `),

  section("sec-kdd-limpeza", "4. Limpeza de Dados", `
    <p>Dados do mundo real tendem a chegar <strong>incompletos</strong>, com valores <strong>fora do padrão</strong> e <strong>inconsistentes</strong>. Antes de tratar, é preciso reconhecer. No cadastro da demonstração, a idade vazia, o texto <code>N/A</code> e o código <code>999</code> significam a mesma coisa: não sabemos. Enquanto o 999 for lido como idade, a média das idades fica perto de 210 anos.</p>
    ${sub("4.1 Valores incompletos")}
    <p>São registros em que algum valor falta. Há várias ações possíveis, e nenhuma recupera o que não foi coletado, a não ser consultando uma fonte:</p>
    ${list([
      "<strong>Ignorar o registro:</strong> simples, mas perde as outras colunas. Se há ausências espalhadas por muitas colunas, pode sobrar pouco.",
      "<strong>Preencher manualmente:</strong> consultar a fonte original. É caro em escala e depende de a fonte existir e estar certa.",
      "<strong>Usar uma constante global:</strong> como o rótulo “não informado”. Um número como 0 ou −1 em coluna numérica entra nas contas como se fosse medida.",
      "<strong>Usar a média</strong> (ou a mediana, mais resistente a extremos; em categorias, o valor mais frequente), geral ou do grupo a que o registro pertence.",
      "<strong>Usar o valor mais provável:</strong> estimado a partir das outras colunas, por regressão, árvore de decisão ou um modelo de probabilidade."
    ])}
    <p>O motivo da ausência importa. Se qualquer pessoa pode deixar o campo em branco com a mesma chance, quem respondeu ainda representa o todo. Se a chance depende de uma coluna registrada (a experiência) ou do próprio valor ausente (a renda), quem respondeu é diferente de quem não respondeu. Repetimos a simulação 200 vezes com 150 pessoas:</p>
    ${list([
      "Preencher tudo com a média ou a mediana <strong>reduziu o desvio padrão e a correlação</strong> com a experiência em todas as repetições, nos três motivos.",
      "Com ausência ao acaso, ignorar ou preencher com a média não puxou a renda média para um lado: somando as 200 repetições, o desvio médio, com sinal, ficou abaixo de 10 reais (cada repetição isolada pode errar mais). Quando a ausência dependia da experiência ou da renda, as duas ações <strong>subestimaram a renda média</strong> em todas as repetições, em cerca de 370 a 430 reais.",
      "A regressão na experiência removeu quase todo o desvio quando a ausência dependia da experiência. Quando dependia da própria renda, ainda ficou, em média, cerca de 100 reais abaixo.",
      "A regressão <strong>aumentou a correlação</strong> em relação à verdadeira em todas as repetições, porque os preenchidos caem exatamente sobre a reta."
    ])}
    <p>Esses números descrevem este simulador. Com dados reais, o motivo da ausência não vem escrito e precisa ser investigado. Também ajuda criar uma coluna que indique quais valores foram preenchidos.</p>

    ${sub("4.2 Valores fora do padrão")}
    <p>São registros com medida muito diferente das demais, como um preço dez vezes maior que os vizinhos. Podem ser erros ou casos reais e raros. Três regras comuns para apontá-los usam estas medidas:</p>
    ${formula("z_i = \\frac{x_i - \\bar{x}}{s} \\qquad [\\,Q_1 - 1{,}5\\,\\text{IQR},\\; Q_3 + 1{,}5\\,\\text{IQR}\\,] \\qquad M_i = \\frac{0{,}6745\\,(x_i - \\tilde{x})}{\\text{MAD}}")}
    ${decoding([
      "<strong>$x_i$:</strong> o valor observado. <strong>$\\bar{x}$ e $s$:</strong> média e desvio padrão amostral. $z_i$ é o escore z; um limite usual é $|z_i| > 3$.",
      "<strong>$Q_1$ e $Q_3$:</strong> primeiro e terceiro quartis. <strong>IQR</strong> é $Q_3 - Q_1$. Fora do intervalo, o ponto aparece isolado no boxplot.",
      "<strong>$\\tilde{x}$:</strong> mediana. <strong>MAD</strong>: mediana de $|x_i - \\tilde{x}|$. $M_i$ é o escore z modificado; um limite usual é $|M_i| > 3{,}5$."
    ])}
    <p>Nas 24 diárias da demonstração, o escore z aponta apenas o 2.100: o próprio extremo infla o desvio padrão e esconde os outros (<em>mascaramento</em>). A regra dos quartis aponta 19, 75, 960 e 2.100; o escore robusto, 19, 960 e 2.100. Dois desses são erros de digitação e dois são preços corretos. Nenhuma regra sabe disso.</p>
    <p>As ações incluem:</p>
    ${list([
      "<strong>Ordenar e dividir em faixas (binning):</strong> ordenar os valores, formar faixas de mesma quantidade ou de mesma largura e trocar cada valor pela média, pela mediana ou pelo limite mais próximo da faixa. É uma suavização local: reduz a oscilação e também apaga detalhes. Com mesma largura e 4 faixas, 22 das 24 diárias caem na primeira, e uma faixa fica vazia.",
      "<strong>Agrupar (clustering):</strong> reunir valores parecidos e examinar o que fica isolado ou em grupos muito pequenos. A demonstração separa grupos quando há um salto maior que 50; é uma forma elementar de agrupamento em uma dimensão. O resultado depende desse limite.",
      "<strong>Inspeção humana:</strong> os métodos listam suspeitos e uma pessoa confere a origem para corrigir, manter ou remover.",
      "<strong>Ajuste por regressão:</strong> usar a relação entre colunas para indicar o valor esperado. Nos aluguéis da demonstração, dois lançamentos errados fazem a reta de todos os pontos subir 15,9 reais por m²; refeita sem eles, sobe 28,3 por m²."
    ])}
    <p>Um extremo pode ser exatamente o que se procura, como em fraude ou falha de equipamento. Registre o que foi alterado e preserve o dado original.</p>

    ${sub("4.3 Valores inconsistentes, duplicatas e ordem dos passos")}
    <p>Inconsistências nascem na digitação manual, em sistemas com regras diferentes ou na integração de fontes. Há problemas de <strong>nomenclatura</strong> (a mesma cidade escrita de várias formas, atributos iguais com nomes diferentes), de <strong>formato</strong> (número como texto, vírgula ou ponto) e de <strong>integridade</strong> (idade que não combina com o nascimento, cancelamento anterior à matrícula, chave repetida). As ações são padronizar com uma tabela de equivalências, converter tipos, declarar regras e verificá-las, e voltar à fonte quando a regra não indica qual valor está certo.</p>
    <p>A ordem muda o resultado. No cadastro de 12 linhas, remover apenas linhas idênticas logo no começo apaga <strong>1</strong> duplicata. Depois de reconhecer ausentes, converter números e padronizar categorias, a mesma regra apaga <strong>3</strong>. Em dados reais, duplicatas quase iguais podem exigir comparar chaves ou medir semelhança, com revisão para não fundir pessoas diferentes.</p>
  `),

  section("sec-kdd-integracao", "5. Integração e Seleção", `
    <p><strong>Integrar</strong> é unir, consolidar ou fundir bases, arquivos e outras fontes. Três problemas aparecem sempre:</p>
    ${list([
      "<strong>Definição de esquema:</strong> descobrir que <code>matricula</code> e <code>cod_aluno</code> são a mesma coisa, com tipos compatíveis, e que colunas de mesmo nome podem significar coisas diferentes.",
      "<strong>Redundância:</strong> a mesma informação repetida ou derivável, como um total anual que é 12 vezes o valor mensal. Uma correlação muito alta é uma pista, não uma prova.",
      "<strong>Detecção e solução de conflitos:</strong> valores diferentes para a mesma entidade, por unidade (centavos e reais), por data de atualização ou por definição."
    ])}
    <p>O tipo de junção também decide o resultado. A <strong>interna</strong> mantém quem está nos dois lados; a <strong>à esquerda</strong> mantém todos da primeira fonte; a <strong>completa</strong> mantém todos das duas. Quando um lado tem várias linhas por chave, as linhas do outro se repetem. Na demonstração, somar a mensalidade depois de unir com os pagamentos dá 1.030 reais, quando o correto é 500; agregando os pagamentos por aluno antes, a soma volta a 500.</p>
    <p><strong>Selecionar</strong> é recuperar apenas os dados relevantes para a análise. Ficam de fora tabelas, atributos e arquivos que não ajudam a responder à pergunta, como arquivos de configuração, tabelas auxiliares sem relação com o problema e parte dos registros de log. O que é irrelevante depende da pergunta: um log inútil para prever vendas pode ser central para investigar fraude.</p>
  `),

  section("sec-kdd-exploracao", "6. Análise Exploratória", `
    <p>Explorar é conhecer os dados antes de modelar: quantas linhas e colunas há, de que tipo, quantos ausentes, quais valores fazem sentido. Imagine as idades de uma turma. A média diz o centro; a mediana diz o valor do meio e se abala menos com um aluno muito mais velho; o desvio padrão e os quartis dizem quanto os valores se espalham. O <code>describe()</code> do pandas reúne contagem de preenchidos, média, desvio padrão, mínimo, quartis e máximo de colunas numéricas.</p>
    <p>Isso serve para quatro coisas: um primeiro diagnóstico (valores impossíveis ou muito distantes), entender o comportamento geral, preparar análises mais profundas (que gráfico usar, que colunas quase não variam) e comunicar. Para ver distribuições, use histograma e <strong>boxplot</strong>; para categorias, barras com contagens (um gráfico de pizza mostra proporções, mas dificulta comparar fatias parecidas). Para comparar grupos, como nível, turno ou idade, <code>groupby</code> calcula um resumo por grupo. Um gráfico de linha por idade sugere tendência apenas se houver gente suficiente em cada ponto e a variação for maior que o ruído. Diferença entre grupos não explica a sua causa. Em respostas de escala, como de 1 a 5, a média é um resumo prático, mas supõe distâncias iguais entre as categorias; olhe também a distribuição.</p>
    ${formula("r_{xy} = \\frac{\\sum_{i=1}^{n} (x_i - \\bar{x})(y_i - \\bar{y})}{\\sqrt{\\sum_{i=1}^{n} (x_i - \\bar{x})^2}\\,\\sqrt{\\sum_{i=1}^{n} (y_i - \\bar{y})^2}}")}
    ${decoding([
      "<strong>$r_{xy}$:</strong> correlação de Pearson, de −1 a +1.",
      "<strong>$x_i$ e $y_i$:</strong> os dois valores da linha $i$; $\\bar{x}$ e $\\bar{y}$, as médias; $n$, o número de linhas com os dois preenchidos.",
      "<strong>Sinal e força:</strong> o sinal indica a direção; o valor absoluto $|r_{xy}|$ indica a força da relação <em>linear</em>."
    ])}
    <p>Daí vem uma armadilha. Ordenar as correlações do maior para o menor, com sinal, e ficar com as primeiras <strong>deixa para o fim as relações negativas fortes</strong>. Na base sintética, autoestima (−0,80) e qualidade do sono (−0,73) são as relações mais fortes com o nível de estresse e não entram nas 5 primeiras. Para escolher pela força, ordene pelo valor absoluto. Além disso, correlação não mostra relações não lineares, é sensível a extremos e não prova causa. Tratar o alvo ordinal (baixo, médio, alto) como 0, 1 e 2 é outra simplificação.</p>
    <p>A segunda armadilha é a <strong>média de um grupo de colunas</strong>. Misturar escalas de 0 a 30 com escalas de 0 a 5 faz a coluna de números maiores dominar, e misturar itens em que “alto” é bom com itens em que “alto” é ruim faz um cancelar o outro. A mesma ressalva vale para somar todos os fatores em uma coluna de total. Um caminho é inverter os itens protetores e levar todos à mesma escala, usando os limites do questionário. Na base sintética, o grupo psicológico lidera com escalas originais e deixa de liderar depois do ajuste, quando o acadêmico fica em primeiro. Pesos iguais continuam sendo uma escolha, e um grupo com média alta não é necessariamente o mais ligado ao estresse. As duas bases foram construídas para mostrar o fenômeno; elas não dizem nada sobre estudantes reais.</p>
  `),

  section("sec-kdd-transformacao", "7. Transformação", `
    <p>Transformar é consolidar os dados em formatos apropriados à mineração.</p>
    ${list([
      "<strong>Agregação:</strong> várias linhas viram uma, como vendas diárias em totais mensais. É preciso escolher a função: soma, média, contagem, máximo. Nas vendas simuladas, fevereiro tem total menor que janeiro e média diária maior.",
      "<strong>Generalização:</strong> um valor detalhado vira um conceito mais amplo, como idade em faixa etária ou bairro em cidade e estado (uma hierarquia de conceitos). Reduz detalhe, e a escolha dos cortes pode revelar ou esconder um padrão.",
      "<strong>Normalização:</strong> os valores passam a uma nova escala, como [0, 1] ou [−1, 1]."
    ])}
    <p>Pense em comparar pessoas pela idade (dezenas) e pela renda (milhares). Em uma distância em linha reta sem escala, uma diferença de 200 reais pesa mais que uma de 32 anos. Colocar as duas em escalas comparáveis devolve voz à idade. As transformações mais usadas são:</p>
    ${formula("x' = a + \\frac{(x - x_{\\min})(b - a)}{x_{\\max} - x_{\\min}} \\qquad z = \\frac{x - \\mu}{\\sigma} \\qquad x_r = \\frac{x - \\tilde{x}}{\\text{IQR}}")}
    ${decoding([
      "<strong>$x$:</strong> valor original; $x_{\\min}$ e $x_{\\max}$: menor e maior valores usados no ajuste.",
      "<strong>$[a, b]$:</strong> intervalo de destino da normalização min-max, como $[0, 1]$ ou $[-1, 1]$. Valores novos fora de $[x_{\\min}, x_{\\max}]$ caem fora do intervalo.",
      "<strong>$\\mu$ e $\\sigma$:</strong> média e desvio padrão no ajuste. $z$ é a padronização: centraliza em 0 com desvio 1, sem limitar o intervalo.",
      "<strong>$\\tilde{x}$ e IQR:</strong> mediana e distância entre quartis, na escala robusta."
    ])}
    <p>No uso corrente, “normalizar” às vezes inclui “padronizar”; diga sempre qual fórmula foi usada. Na demonstração, sem escala o cliente mais parecido com uma pessoa de 26 anos tem 58; com qualquer das escalas, passa a ser o cliente A. Ao incluir uma renda de 90.000, o vizinho muda com min-max e com escore z e não muda com a escala robusta. É um exemplo, não uma garantia de que a escala robusta seja sempre melhor. Alguns métodos, como árvores de decisão, não dependem dessas escalas; métodos baseados em distância costumam depender.</p>
    <p><strong>One-hot:</strong> uma categoria com várias opções vira uma coluna 0/1 por opção. Evita inventar uma ordem entre categorias. Muitas categorias geram muitas colunas. As categorias devem ser definidas no treino, com uma decisão para valores novos.</p>
  `),

  section("sec-kdd-atributos", "8. Instâncias, Atributos e Pré-processamento", `
    <p>Em uma tabela para aprendizado de máquina, cada linha é uma <strong>instância</strong> (ou observação). A coluna que se quer prever é o <strong>alvo</strong> (<em>target</em>, variável resposta ou dependente; quando é categoria, classe ou rótulo). As colunas usadas para prevê-lo são os <strong>atributos</strong> (<em>features</em>, dimensões, variáveis explicativas ou independentes). Em análises sem alvo, só há atributos.</p>
    ${list([
      "<strong>Seleção de atributos:</strong> manter os mais relevantes. Pode usar medidas calculadas antes do modelo, o próprio desempenho do modelo ou a seleção feita durante o treino.",
      "<strong>Engenharia de atributos:</strong> criar colunas a partir das existentes, como mês e alta temporada a partir da data, ou parcela ÷ renda. No exemplo, a correlação com o atraso é quase nula para a renda, 0,45 para a parcela e 0,71 para a razão.",
      "<strong>Normalização:</strong> colocar atributos em escalas comparáveis (seção 7).",
      "<strong>Redução de dimensionalidade:</strong> representar muitas colunas com poucas. Muitas dimensões podem prejudicar a generalização de alguns algoritmos. A análise de componentes principais (PCA) cria eixos que são combinações das colunas, ordenados pela variância que preservam."
    ])}
    <p>Com duas variáveis padronizadas, há uma conta simples para o primeiro componente:</p>
    ${formula("\\text{fração explicada} = \\frac{1 + |r|}{2}")}
    ${decoding([
      "<strong>$r$:</strong> correlação entre as duas variáveis. As variâncias ao longo dos dois eixos principais são $1 + |r|$ e $1 - |r|$, e a soma é 2.",
      "Com $r \\approx 0{,}93$, como na demonstração, um eixo guarda cerca de 96,5% da variância. Com $r = 0$, guarda só metade: não há redundância a aproveitar."
    ])}
    <p>Uma coluna <strong>que só existe depois do resultado</strong>, como os dias em cobrança de um atraso, pode parecer o melhor atributo e não serve para prever. A pergunta de controle é: esse valor estará disponível no momento da previsão?</p>
  `),

  section("sec-kdd-vazamento", "9. Divisão Treino/Teste e Vazamento de Dados", `
    <p>Para saber se o que foi aprendido vale para casos novos, separa-se o conjunto de <strong>teste</strong> antes do aprendizado. O modelo é construído com o <strong>treino</strong>; suas previsões no teste são comparadas com as respostas conhecidas; se o resultado for adequado, ele passa a ser usado em dados novos. A divisão costuma ser aleatória (e estratificada, quando se quer manter a proporção das classes), mas há exceções: em previsões no tempo, teste com dados posteriores ao treino; quando a mesma pessoa tem várias linhas, mantenha todas no mesmo lado. Duplicatas espalhadas entre treino e teste também vazam. Validação cruzada, ajuste de hiperparâmetros, métricas e os algoritmos de aprendizado têm capítulos próprios.</p>
    <p><strong>Vazamento de dados</strong> é usar na construção do modelo algo que não estaria disponível na hora de prever, como informação do teste ou do futuro. O sinal típico é um desempenho ótimo na avaliação e muito pior no uso. O efeito depende do que vaza. Fizemos três demonstrações:</p>
    ${list([
      "<strong>Seleção de atributos com o teste:</strong> 60 linhas, 1.000 colunas de ruído e rótulos sorteados. Escolhendo as 10 colunas mais correlacionadas usando todas as linhas, a acurácia média no teste, em 100 sorteios, foi de <strong>86,0%</strong>, e a dos mesmos modelos em casos novos, 49,8%. Escolhendo só no treino, o teste deu <strong>50,5%</strong>. Em todos os 100 sorteios o caminho com vazamento mostrou acurácia de teste maior. O tamanho do efeito depende do cenário: com 100 colunas em vez de 1.000, em 40 sorteios, foi de cerca de 75% contra 48%.",
      "<strong>Mediana e escala com o teste:</strong> em um cenário com sinal verdadeiro e 5 vizinhos, a média em 100 sorteios foi 71,2% com vazamento e 70,8% sem; o vazamento deu acurácia maior em 24, menor em 21 e igual em 55. Em outros 1.000 sorteios, as médias foram 71,9% e 72,2%. Ou seja, <strong>aqui não houve vantagem consistente</strong>, embora em um sorteio isolado a diferença tenha chegado a 20 pontos (4 previsões em 20).",
      "<strong>Coluna do futuro:</strong> os dias em cobrança correlacionam 0,83 com o atraso porque são consequência dele."
    ])}
    <p>Mesmo quando o efeito é pequeno, a regra é a mesma: tudo o que se <em>aprende</em> dos dados (mediana de preenchimento, média e desvio, mínimo e máximo, lista de categorias, colunas escolhidas, componentes) é ajustado no treino e apenas aplicado ao teste e aos casos novos. Correções que não aprendem nada de outras linhas, como converter “99,90” em número, podem ser feitas antes. Ambroise e McLachlan discutiram o viés de selecionar atributos fora da validação em dados de expressão gênica (2002).</p>
  `),

  section("sec-kdd-viagens", "10. Estudo de Caso: Viagens a Serviço", `
    <p>O ${link("https://portaldatransparencia.gov.br/download-de-dados/viagens", "Portal da Transparência")} do governo federal publica arquivos de viagens a serviço. Um roteiro de análise começa pela <strong>definição do problema</strong> (entender os gastos para decidir como reduzi-los) e por perguntas: quanto se gasta por órgão, por cidade e quantas viagens há por mês? A demonstração usa linhas inventadas; confira no dicionário de dados do portal os nomes, os tipos e o significado das colunas do arquivo que você baixar.</p>
    ${list([
      "<strong>Leitura:</strong> informar separador, vírgula decimal e codificação; tratar linhas malformadas com aviso, e contar quantas foram.",
      "<strong>Diagnóstico:</strong> dimensões, primeiras linhas, tipos, ausentes e presença das colunas esperadas.",
      "<strong>Padronização:</strong> nomes de colunas sem acentos e espaços; valores em texto convertidos para número; datas no formato dia/mês/ano, com falhas marcadas como ausentes.",
      "<strong>Criação de colunas:</strong> ano, mês, ano-mês e, como hipótese, alta temporada.",
      "<strong>Seleção e filtro:</strong> remover linhas sem valor ou sem data quando a pergunta exige esses campos; olhar a situação da viagem (contagens e percentuais); escolher as colunas usadas.",
      "<strong>Exploração:</strong> estatísticas descritivas, desvio padrão, histograma e boxplot, com e sem um recorte de valores.",
      "<strong>Codificação:</strong> one-hot para órgão e destino, quando for treinar um modelo que exija números."
    ])}
    <p>No diagnóstico das 240 linhas fictícias, só a data tem ausentes (2 linhas), e a coluna Situação tem 221 viagens realizadas (92,1%) e 19 não realizadas (7,9%). O valor das passagens tem média de cerca de 1.052 reais, mediana de 753, desvio padrão de 1.234 e primeiro quartil igual a zero: há muitas linhas sem passagem e uma cauda longa de valores altos, que o histograma e o boxplot mostram. Quanto às respostas, sobram 219 viagens realizadas e com data. Restringir as passagens a valores de 200 a 5.000 deixa 166: a mediana sobe de cerca de 806 para 1.081 reais e o total cai de cerca de 251 mil para 229 mil. O recorte é útil para enxergar a distribuição, mas muda as respostas. Além disso, o valor de passagens não é o custo total de uma viagem.</p>
  `),

  section("sec-kdd-mineracao", "11. Mineração, Avaliação e Apresentação", `
    <p>Na <strong>mineração</strong>, métodos são aplicados para extrair padrões. As funções mais citadas são:</p>
    ${list([
      "<strong>Descrição de classes ou conceitos:</strong> a <em>caracterização</em> resume um grupo (como são os alunos que cancelam) e a <em>discriminação</em> compara grupos (o que os diferencia dos que ficam).",
      "<strong>Associação e correlação:</strong> itens ou valores que aparecem ou variam juntos.",
      "<strong>Classificação e predição:</strong> prever uma categoria ou um valor.",
      "<strong>Agrupamento (clusterização):</strong> reunir registros parecidos sem rótulos.",
      "<strong>Análise de desvios ou de valores atípicos:</strong> procurar o que foge do comportamento esperado.",
      "<strong>Análise de tendências:</strong> estudar como algo evolui no tempo.",
      "<strong>Análise de similaridade:</strong> encontrar objetos, sequências ou séries parecidas."
    ])}
    <p>A <strong>avaliação</strong> separa os padrões interessantes usando medidas de interesse e julgamento. Um padrão interessante é <strong>válido</strong> (continua valendo em dados novos com certo grau de certeza), <strong>novo</strong>, <strong>útil</strong> e <strong>interpretável</strong>. Medidas como suporte, confiança e lift são objetivas; novidade e utilidade dependem de quem usa. Na demonstração, a regra do “armário” tem razão 1,61 na descoberta e 0,94 na confirmação. A confirmação reduz coincidências, mas não as elimina: em 100 bases simuladas, a melhor regra de ruído passou pelo critério em 16, enquanto a regra plantada das poucas visitas passou nas 100.</p>
    <p>A <strong>apresentação</strong> usa visualização e representação do conhecimento: tabelas, gráficos, relatórios, mapas quando há informação geográfica e, em alguns casos, figuras tridimensionais. A escolha depende do que a pessoa precisa decidir. Inclua tamanho dos grupos, base de comparação e limitações, e não apresente associação como causa.</p>
  `),

  section("sec-kdd-sistemas", "12. Classificação dos Sistemas e Aplicações", `
    <p>Sistemas de mineração podem ser classificados por quatro critérios, que se combinam:</p>
    ${list([
      "<strong>Aplicação a que se destinam:</strong> marketing, vendas, finanças, manufatura, energia, saúde e outras.",
      "<strong>Tipo de base de dados:</strong> relacional, data warehouse, transacional, temporal, espacial e outras.",
      "<strong>Tipo de padrão minerado:</strong> descrições de classes e conceitos, padrões frequentes, modelos, grupos e outros.",
      "<strong>Técnica usada:</strong> classificação, predição, agrupamento, redes neurais e outras. Essa lista mistura tarefas e famílias de algoritmos, uma divisão útil como índice, mas não rigorosa."
    ])}
    <p>Exemplos de aplicação, sempre como hipóteses a verificar em cada caso:</p>
    ${list([
      "<strong>Marketing:</strong> identificar público-alvo e direcionar campanhas, com a expectativa de reduzir custos e aumentar a receita.",
      "<strong>Vendas:</strong> entender necessidades e associar produtos para orientar ofertas.",
      "<strong>Finanças:</strong> análise de crédito, avaliação de risco de investimentos e previsões sobre ações e câmbio, estas com grande incerteza.",
      "<strong>Manufatura:</strong> controle de produção e de qualidade.",
      "<strong>Energia:</strong> previsão de consumo e de falhas, inclusive em transmissão e distribuição.",
      "<strong>Saúde:</strong> apoio ao diagnóstico, bioinformática e análise de dados de sequenciamento genético."
    ])}
    <p>Mineração não garante lucro, redução de custo ou sucesso: o ganho depende da decisão tomada e precisa ser medido. Com dados pessoais, há ainda deveres legais, como os da ${link("https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-publicacaooriginal-156212-pl.html", "Lei nº 13.709/2018 (LGPD)")}, além do risco de reproduzir vieses presentes nos dados.</p>
  `),

  section("sec-kdd-codigo", "13. Do Conceito ao pandas e ao scikit-learn", `
    <p>O trecho abaixo prepara um arquivo hipotético de viagens. Os nomes das colunas são ilustrativos.</p>
    ${code(`import pandas as pd

df = pd.read_csv("viagens.csv", sep=";", decimal=",", thousands=".",
                 encoding="latin-1")
df.info()                      # tipos e quantidade de preenchidos
print(df.describe())           # contagem, média, desvio, quartis
print(df.isna().sum())         # ausentes por coluna
print(df["situacao"].value_counts())                  # contagem por categoria
print(df["situacao"].value_counts(normalize=True) * 100)  # percentual
df = df.drop_duplicates()      # só linhas idênticas

df["inicio"] = pd.to_datetime(df["inicio"], format="%d/%m/%Y",
                              errors="coerce")        # falha vira NaT
df["mes"] = df["inicio"].dt.month
df["ano_mes"] = df["inicio"].dt.strftime("%Y-%m")     # NaT continua ausente

print(df.groupby("orgao")["passagens"].agg(["count", "sum", "median"]))
dados = pd.get_dummies(df, columns=["orgao"])         # one-hot`)}
    <p>Nomes de colunas podem ser padronizados logo após a leitura. Em seguida, um histograma e um boxplot, com e sem recorte, mostram a distribuição dos valores:</p>
    ${code(`import unicodedata, re
import matplotlib.pyplot as plt

def padronizar(nome):
    nome = unicodedata.normalize("NFKD", nome)
    nome = nome.encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", nome.lower()).strip("_")

df.columns = [padronizar(c) for c in df.columns]

faixa = df.loc[df["passagens"].between(200, 5000), "passagens"]
for serie in (df["passagens"].dropna(), faixa):
    plt.figure(); plt.hist(serie, bins=30)
    plt.figure(); plt.boxplot(serie)
plt.show()`)}
    <p>No pandas 2.2, <code>dt.to_period("M").astype(str)</code> transforma uma data ausente no texto <code>"NaT"</code>, que <code>isna()</code> não reconhece. Para unir fontes, <code>merge</code> aceita <code>how="inner"</code>, <code>"left"</code> ou <code>"outer"</code>, e o parâmetro <code>validate</code> acusa quando a chave se repete de um jeito inesperado. Para correlações com o alvo, ordene pelo valor absoluto:</p>
    ${code(`r = df.corr(numeric_only=True)["alvo"].drop("alvo")
print(r.sort_values(key=abs, ascending=False).head(5))`)}
    <p>No scikit-learn, um <code>Pipeline</code> ajuda a evitar vazamento: <code>fit</code> aprende cada passo no treino, e <code>predict</code> ou <code>score</code> apenas aplicam.</p>
    ${code(`from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.neighbors import NearestCentroid
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

# X: matriz numérica de atributos; y: classes
X_treino, X_teste, y_treino, y_teste = train_test_split(
    X, y, test_size=1/3, stratify=y, random_state=0)

modelo = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                       SelectKBest(f_classif, k=10), NearestCentroid())
modelo.fit(X_treino, y_treino)
print(modelo.score(X_teste, y_teste))`)}
    <p>Os resultados desse código não precisam coincidir com os das demonstrações, que têm cálculo e sorteios próprios.</p>
  `),

  section("sec-kdd-referencias", "14. Referências Bibliográficas", `
    <ul class="space-y-3 text-sm list-disc pl-5">
      <li><strong>FAYYAD, U.; PIATETSKY-SHAPIRO, G.; SMYTH, P.</strong> (1996). <em>From Data Mining to Knowledge Discovery in Databases</em>. AI Magazine, v. 17, n. 3. ${link("https://ojs.aaai.org/aimagazine/index.php/aimagazine/article/view/1230", "AAAI")}</li>
      <li><strong>HAN, J.; KAMBER, M.; PEI, J.</strong> <em>Data Mining: Concepts and Techniques</em>. Morgan Kaufmann.</li>
      <li><strong>CASTRO, L. N. de; FERRARI, D. G.</strong> (2016). <em>Introdução à Mineração de Dados</em>. Saraiva.</li>
      <li><strong>TUKEY, J. W.</strong> (1977). <em>Exploratory Data Analysis</em>. Addison-Wesley. ${link("https://archive.org/details/exploratorydataa00tuke_0", "Internet Archive")}</li>
      <li><strong>WICKHAM, H.</strong> (2014). <em>Tidy Data</em>. Journal of Statistical Software, v. 59, n. 10. ${link("https://www.jstatsoft.org/article/view/v059i10", "JSS")}</li>
      <li><strong>AMBROISE, C.; McLACHLAN, G. J.</strong> (2002). <em>Selection bias in gene extraction on the basis of microarray gene-expression data</em>. PNAS. ${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC124442/", "PubMed Central")}</li>
      <li><strong>HASTIE, T.; TIBSHIRANI, R.; FRIEDMAN, J.</strong> <em>The Elements of Statistical Learning</em>. ${link("https://hastie.su.domains/ElemStatLearn/", "Livro aberto")}</li>
      <li><strong>NIST/SEMATECH.</strong> <em>e-Handbook of Statistical Methods</em>: ${link("https://www.itl.nist.gov/div898/handbook/prc/section1/prc16.htm", "valores atípicos e boxplot")} e ${link("https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm", "detecção com escore z modificado")}.</li>
      <li><strong>scikit-learn.</strong> ${link("https://scikit-learn.org/stable/common_pitfalls.html", "Armadilhas comuns e vazamento")}, ${link("https://scikit-learn.org/stable/modules/impute.html", "imputação")}, ${link("https://scikit-learn.org/stable/modules/preprocessing.html", "pré-processamento")} e ${link("https://scikit-learn.org/stable/modules/decomposition.html", "decomposição (PCA)")}.</li>
      <li><strong>pandas.</strong> ${link("https://pandas.pydata.org/docs/user_guide/missing_data.html", "Dados ausentes")}, ${link("https://pandas.pydata.org/docs/user_guide/merging.html", "junções")} e ${link("https://pandas.pydata.org/docs/user_guide/groupby.html", "agrupamentos")}.</li>
    </ul>
  `)
].join("\n");
