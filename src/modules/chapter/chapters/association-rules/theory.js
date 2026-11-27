// Aba "Texto & Teoria" do capítulo de Regras de Associação.

const heading = title => `<h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">${title}</h3>`;
const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline">${text}</a>`;
const formula = tex => `<div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm overflow-x-auto">$$${tex}$$</div>`;
const decoding = items => `
  <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
    <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Decodificação de Notação e Termos</div>
    <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">${items.map(i => `<li>${i}</li>`).join("")}</ul>
  </blockquote>
`;
const list = items => `<ul class="space-y-2 list-disc pl-5">${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
const section = (id, title, body) => `<section id="${id}" class="space-y-4 scroll-mt-10">${heading(title)}${body}</section>`;

const FP_PAPER = "https://hanj.cs.illinois.edu/pdf/sigmod00.pdf";
const TAN_CHAPTER = "https://www-users.cse.umn.edu/~kumar001/dmbook/ch5_association_analysis.pdf";
const TAN_BOOK = "https://www-users.cse.umn.edu/~kumar001/dmbook/index.php";
const MMDS = "http://www.mmds.org/";
const MLX_APRIORI = "https://rasbt.github.io/mlxtend/user_guide/frequent_patterns/apriori/";
const MLX_RULES = "https://rasbt.github.io/mlxtend/user_guide/frequent_patterns/association_rules/";
const MLX_FP = "https://rasbt.github.io/mlxtend/user_guide/frequent_patterns/fpgrowth/";

export const THEORY_HTML = [
  section("sec-assoc-origem", "1. Origem e Contexto Histórico", `
    <p>Com a leitura de códigos de barras, o varejo passou a poder guardar cada compra item a item. Um total de vendas diz quanto saiu de cada produto, mas não diz o que saiu <em>junto</em>. Essa segunda pergunta interessa à disposição das prateleiras, à montagem de ofertas e à recomendação.</p>
    <p>Em 1993, <strong>Rakesh Agrawal</strong>, <strong>Tomasz Imieliński</strong> e <strong>Arun Swami</strong> apresentaram o problema em <em>Mining Association Rules between Sets of Items in Large Databases</em> (conferência ACM SIGMOD). Em 1994, Agrawal e <strong>Ramakrishnan Srikant</strong> publicaram <em>Fast Algorithms for Mining Association Rules</em> (conferência VLDB), com o algoritmo <strong>Apriori</strong>. Em 1997, Brin, Motwani e Silverstein discutiram, em <em>Beyond Market Baskets</em>, os limites de julgar regras só por suporte e confiança e propuseram examinar correlações. Em 2000, <strong>Jiawei Han</strong>, <strong>Jian Pei</strong> e <strong>Yiwen Yin</strong> propuseram o ${link(FP_PAPER, "FP-growth")}, que evita a geração de candidatos.</p>
    <p>A tarefa costuma ser classificada como <strong>não supervisionada</strong>: não há uma coluna de resposta marcada de antemão. Em princípio, qualquer item pode aparecer no lado esquerdo ou no direito de uma regra. Isso não dispensa decisões humanas, como definir o que é uma transação, escolher os limiares e julgar o que presta.</p>
  `),
  section("sec-assoc-transacoes", "2. Transações e Itemsets", `
    <p>Pense nos recibos de um mercadinho. Para esta análise, cada recibo vira apenas a lista dos produtos presentes. Duas caixas de leite contam como uma presença, e preço e ordem de passagem no caixa ficam de fora. Cada recibo é uma <strong>transação</strong>, e qualquer grupo de produtos é um <strong>itemset</strong>. Um grupo com três produtos é um 3-itemset.</p>
    <p>A mesma estrutura aparece fora do varejo: páginas visitadas em uma sessão, matérias cursadas por um estudante, termos presentes em um documento ou sintomas registrados em um atendimento. O que conta como transação (uma compra, um dia, um cliente) muda o significado de tudo o que vem depois.</p>
    <p>Os dados podem ser vistos como uma tabela com uma linha por transação e uma coluna por item, preenchida com presença ou ausência. Em catálogos grandes, quase tudo é ausência, e os sistemas guardam só o que está presente. Variáveis numéricas ou categóricas, como faixa de renda, precisam ser transformadas em itens do tipo presente ou ausente, e a escolha das faixas influencia o resultado.</p>
    ${formula("I = \\{i_1, \\dots, i_d\\} \\qquad T = \\{t_1, \\dots, t_n\\},\\; t_j \\subseteq I \\qquad \\sigma(X) = |\\{ t_j \\in T : X \\subseteq t_j \\}|")}
    ${decoding([
      "<strong>$I$:</strong> conjunto dos $d$ itens que existem.",
      "<strong>$T$:</strong> as $n$ transações. Cada $t_j$ é um subconjunto de $I$.",
      "<strong>$X \\subseteq t_j$:</strong> todos os itens de $X$ estão na transação $t_j$, que pode ter outros além deles.",
      "<strong>$\\sigma(X)$:</strong> contagem de suporte, o número de transações que contêm $X$. As barras verticais indicam o tamanho de um conjunto."
    ])}
  `),
  section("sec-assoc-medidas", "3. Suporte, Confiança e Lift", `
    <p>Uma <strong>regra de associação</strong> $A \\rightarrow B$ tem um antecedente $A$ e um consequente $B$, sem itens em comum. A frase “quem compra pão compra leite” é um jeito curto de falar. A regra não afirma que isso vale para todo mundo, nem que uma compra provoca a outra: ela vem acompanhada de números.</p>
    <p>No mercadinho das demonstrações há 12 recibos. Manteiga aparece em 6, pão em 9, e os dois juntos em 5. O <strong>suporte</strong> responde quão frequente é o conjunto no total: 5 em 12. A <strong>confiança</strong> responde, só entre os 6 recibos com manteiga, quantos têm pão: 5 em 6. O <strong>lift</strong> compara essa proporção com a do pão em todos os recibos, 9 em 12. Como $5/6$ dividido por $9/12$ dá cerca de 1,11, o pão é um pouco mais comum onde há manteiga.</p>
    ${formula("\\operatorname{sup}(X) = \\frac{\\sigma(X)}{n} \\qquad \\operatorname{sup}(A \\rightarrow B) = \\operatorname{sup}(A \\cup B)")}
    ${formula("\\operatorname{conf}(A \\rightarrow B) = \\frac{\\sigma(A \\cup B)}{\\sigma(A)} \\qquad \\operatorname{lift}(A \\rightarrow B) = \\frac{\\operatorname{conf}(A \\rightarrow B)}{\\operatorname{sup}(B)} = \\frac{n\\,\\sigma(A \\cup B)}{\\sigma(A)\\,\\sigma(B)}")}
    ${decoding([
      "<strong>$A \\cup B$:</strong> união dos itens. Um recibo contém $A \\cup B$ quando tem todos os itens de $A$ <em>e</em> todos os de $B$. A união é de itens; nos recibos, ela corresponde a exigir os dois ao mesmo tempo.",
      "<strong>$\\operatorname{conf}$:</strong> estimativa, nos dados, da probabilidade de $B$ aparecer dado que $A$ apareceu. Fica indefinida se $A$ nunca aparece.",
      "<strong>$\\operatorname{lift}$:</strong> 1 corresponde ao que se esperaria se a presença de $A$ não mudasse a proporção de $B$. Acima de 1, os dois aparecem juntos mais que isso; abaixo de 1, menos. O menor valor possível é 0."
    ])}
    <p>O capítulo de introdução chamou de “razão” a comparação entre o observado e o esperado sob independência, para pares de produtos. É o lift. A novidade aqui é que ele vale para conjuntos de qualquer tamanho e se liga à confiança: é a confiança dividida pela frequência do consequente. Há também a diferença $\\operatorname{sup}(A \\cup B) - \\operatorname{sup}(A)\\operatorname{sup}(B)$, chamada <em>leverage</em>, que mede o excesso em proporção do total. Ela é zero quando o lift é 1 e ajuda a lembrar que um lift enorme sobre pouquíssimos recibos pode representar um excesso pequeno.</p>
  `),
  section("sec-assoc-armadilhas", "4. Confiança Alta Pode Enganar; Direção da Regra", `
    <p>Em outra loja da demonstração, 800 de 1.000 recibos têm pão. Entre os 200 com suco, 150 têm pão: confiança de 75%. Parece forte, mas fica <em>abaixo</em> dos 80% do conjunto todo. O lift é $0{,}75 / 0{,}80 \\approx 0{,}94$. Quem oferecesse pão “porque 75% dos que levam suco também levam pão” estaria olhando para um grupo em que o pão é menos comum que no geral. A confiança, sozinha, não tem essa base de comparação.</p>
    <p>A confiança é <strong>assimétrica</strong>. No mercadinho, manteiga → pão tem confiança $5/6$, cerca de 83%, e pão → manteiga tem $5/9$, cerca de 56%. O numerador é o mesmo e o grupo de referência muda. Já suporte e lift são <strong>simétricos</strong>, porque trocar $A$ por $B$ não altera as fórmulas:</p>
    ${formula("\\operatorname{lift}(A \\rightarrow B) = \\frac{\\operatorname{sup}(A \\cup B)}{\\operatorname{sup}(A)\\,\\operatorname{sup}(B)} = \\operatorname{lift}(B \\rightarrow A)")}
    ${decoding([
      "<strong>Numerador:</strong> proporção observada de transações com os dois lados.",
      "<strong>Denominador:</strong> proporção esperada se as presenças fossem independentes. Multiplicação não depende de ordem.",
      "<strong>Consequência:</strong> o lift não indica qual lado deve ficar à esquerda e, muito menos, quem influencia quem."
    ])}
    <p>Confiança e lift se complementam. O lift diz o quanto o consequente fica mais ou menos comum no grupo; a confiança diz qual é o tamanho dessa fração. Uma regra com lift alto e confiança de 5% pode ser interessante e, ainda assim, errar em 95 de cada 100 casos em que o antecedente aparece. Há outras medidas, como convicção e coeficientes de correlação; o ${link(TAN_CHAPTER, "capítulo de associação de Tan e colegas")} compara várias e mostra que elas podem ordenar as mesmas regras de formas diferentes.</p>
  `),
  section("sec-assoc-explosao", "5. A Quantidade de Combinações", `
    <p>Com três produtos, dá para listar tudo à mão. Cada produto novo, porém, pode entrar ou não em cada conjunto que já existia, e a quantidade mais que dobra. Numa regra, cada produto tem três destinos: antecedente, consequente ou fora. Tiram-se os casos em que um dos lados fica vazio.</p>
    ${formula("\\text{itemsets} = 2^d - 1 \\qquad\\qquad \\text{regras} = 3^d - 2^{d+1} + 1")}
    ${decoding([
      "<strong>$d$:</strong> número de itens diferentes.",
      "<strong>$2^d - 1$:</strong> subconjuntos não vazios.",
      "<strong>$3^d - 2^{d+1} + 1$:</strong> regras com antecedente e consequente não vazios e sem item em comum."
    ])}
    <p>São 63 itemsets e 602 regras com 6 itens; 1.023 e 57.002 com 10. Com 100 itens, há cerca de $1{,}27 \\times 10^{30}$ itemsets. Calcular todas as regras e filtrar depois não é um caminho. A solução clássica divide o problema em duas fases: primeiro, achar os <strong>conjuntos frequentes</strong> (suporte pelo menos igual ao mínimo); depois, gerar regras só a partir deles. A primeira fase costuma ser a mais cara.</p>
    <p>A contagem acima é o pior caso do espaço de busca. Mesmo com poda, um suporte mínimo baixo ou transações longas podem produzir um número enorme de conjuntos frequentes: um único conjunto frequente com 30 itens traz consigo mais de um bilhão de subconjuntos, todos frequentes.</p>
  `),
  section("sec-assoc-antimonotonia", "6. A Propriedade Anti-monotônica", `
    <p>Todo recibo com café, pão e manteiga também é um recibo com café e pão. O contrário não vale. Logo, ao crescer, um conjunto só pode manter ou perder recibos. Se café e leite juntos já são raros demais, nenhum conjunto que contenha os dois pode ser frequente, e não é preciso conferir.</p>
    ${formula("X \\subseteq Y \\implies \\operatorname{sup}(X) \\ge \\operatorname{sup}(Y)")}
    ${decoding([
      "<strong>$X \\subseteq Y$:</strong> todo item de $X$ está em $Y$.",
      "<strong>$\\implies$:</strong> “então”.",
      "<strong>Leitura útil:</strong> todo subconjunto de um conjunto frequente é frequente. Pela contrapositiva, todo superconjunto de um conjunto não frequente é não frequente."
    ])}
    <p>Também se chama <strong>propriedade Apriori</strong> ou fechamento para baixo. Ela vale para o suporte. Não vale para o lift, que pode subir ou descer quando se acrescentam itens, e por isso o lift não serve para podar do mesmo jeito. Ela também não garante o inverso: um conjunto cujos subconjuntos são todos frequentes pode não ser frequente. No mercadinho, com mínimo de 3 recibos, os três pares de café, leite e pão são frequentes, mas o trio aparece em apenas 1.</p>
  `),
  section("sec-assoc-apriori", "7. O Algoritmo Apriori", `
    <p>O Apriori percorre os tamanhos em ordem. Em cada nível, usa o que sobreviveu no anterior para montar uma lista curta do que ainda pode ser frequente, e só então volta aos dados.</p>
    <ol class="space-y-2 list-decimal pl-5">
      <li>Contar cada item e guardar os frequentes em $L_1$.</li>
      <li><strong>Juntar:</strong> para formar candidatos de tamanho $k$, unir dois conjuntos de $L_{k-1}$ que, ordenados, têm os mesmos $k-2$ primeiros itens.</li>
      <li><strong>Podar:</strong> retirar o candidato que tenha algum subconjunto de tamanho $k-1$ fora de $L_{k-1}$.</li>
      <li><strong>Contar:</strong> percorrer as transações e contar os candidatos que restaram.</li>
      <li><strong>Filtrar:</strong> guardar em $L_k$ os que atingem o mínimo. Repetir até não haver mais o que gerar.</li>
    </ol>
    ${formula("L_k = \\{ c \\in C_k : \\sigma(c) \\ge m \\} \\qquad m = \\lceil \\text{minsup} \\times n \\rceil")}
    ${decoding([
      "<strong>$C_k$:</strong> candidatos de tamanho $k$ que passaram pela poda.",
      "<strong>$L_k$:</strong> conjuntos frequentes de tamanho $k$.",
      "<strong>$m$:</strong> contagem mínima. $\\lceil x \\rceil$ é o menor inteiro maior ou igual a $x$. Vale para um mínimo maior que zero.",
      "<strong>$\\text{minsup}$:</strong> suporte mínimo escolhido, entre 0 e 1."
    ])}
    <p>No mercadinho, com mínimo de 3 recibos (25%): suco aparece em 2 e sai em $L_1$. Os quatro itens restantes formam 6 pares, e leite com manteiga (2 recibos) fica de fora. A junção gera três trios. Café, leite e manteiga é <em>podado</em> sem contagem, porque contém leite e manteiga. Café, leite e pão é contado e rejeitado (1 recibo). Café, manteiga e pão é frequente (3 recibos). No total, o algoritmo conta 13 dos 31 conjuntos possíveis e encontra 10 frequentes.</p>
    <p>O resultado é exato: com os mesmos dados e o mesmo mínimo, o Apriori encontra os mesmos conjuntos que uma busca exaustiva. O que muda é o trabalho. Seus custos principais são o número de candidatos (os pares costumam ser um ponto pesado, pois todos os pares de itens frequentes são candidatos) e a leitura repetida da base, em geral uma passagem por nível. O ${link(MMDS, "Mining of Massive Datasets")} trata, no capítulo sobre itemsets frequentes, de técnicas para quando as contagens não cabem na memória.</p>
  `),
  section("sec-assoc-regras", "8. Geração de Regras", `
    <p>De um conjunto frequente com $k$ itens saem $2^k - 2$ regras: cada parte não vazia, menos o conjunto inteiro, pode ser o antecedente, e o resto vira consequente. Todas têm o mesmo suporte. Como todo subconjunto de um frequente também é frequente, as contagens necessárias para confiança e lift já foram guardadas na primeira fase.</p>
    <p>Dentro de um <em>mesmo</em> conjunto há mais uma poda. Café e manteiga → pão tem confiança de 100% (3 de 3). Se a manteiga passa para o consequente, o antecedente vira só café, que aparece em 6 recibos, e a confiança cai para 50% (3 de 6). Em geral:</p>
    ${formula("A' \\subset A \\subset Z \\implies \\operatorname{conf}(A' \\rightarrow Z \\setminus A') \\le \\operatorname{conf}(A \\rightarrow Z \\setminus A)")}
    ${decoding([
      "<strong>$Z$:</strong> o conjunto frequente de origem.",
      "<strong>$A$ e $A'$:</strong> dois antecedentes, com $A'$ contido em $A$ e não vazio.",
      "<strong>$Z \\setminus A$:</strong> os itens de $Z$ que não estão em $A$.",
      "<strong>Motivo:</strong> os dois numeradores são $\\sigma(Z)$, e $\\sigma(A') \\ge \\sigma(A)$."
    ])}
    <p>Assim, se uma regra de $Z$ não alcança a confiança mínima, as que têm antecedente menor, tirado do mesmo $Z$, também não alcançam. Isso não permite comparar regras vindas de conjuntos diferentes: acrescentar um item ao antecedente de uma regra qualquer pode aumentar ou diminuir a confiança.</p>
    <p>A lista final costuma ter redundâncias, como várias regras que descrevem os mesmos recibos com lados trocados. Conjuntos frequentes <em>maximais</em> (sem superconjunto frequente) e <em>fechados</em> (sem superconjunto com o mesmo suporte) são formas de resumir o resultado. Dos maximais se deduz quais conjuntos são frequentes, mas não as suas contagens; os fechados preservam também as contagens.</p>
  `),
  section("sec-assoc-limiares", "9. Como Escolher os Limiares", `
    <p>Não existe valor universal de suporte ou confiança mínimos. Um limiar alto devolve pouco e, muitas vezes, o óbvio. Um limiar baixo traz relações raras junto com muito ruído, e aumenta o tempo de execução.</p>
    <p>Na base sintética de 2.000 recibos das demonstrações, com confiança mínima de 50%: a 10% de suporte, são 6 regras, nenhuma com lift de 1,2 ou mais. A 5%, são 21 regras, 6 delas com lift de 1,2 ou mais. A 1%, são 112, e em 64 o consequente é só o pão, um produto popular. Os conjuntos contados passam de 57 para 70 e depois para 239, de 4.095 possíveis. Esses números dependem do sorteio. Em 40 sorteios com a mesma receita, os pares programados café–filtro e macarrão–molho foram frequentes em todos a 5%. O par raro queijo curado–geleia não apareceu a 5% em nenhum, apareceu a 2% em 9 e a 1% em todos. Na base mostrada no slide, ele está em cerca de 2% dos recibos.</p>
    <p>Esse é o <strong>problema do item raro</strong>: o suporte elimina o conjunto antes que o lift possa ser calculado. Saídas conhecidas são analisar separadamente uma categoria ou um segmento, usar mínimos diferentes por item (Liu, Hsu e Ma propuseram essa ideia em 1999) ou usar métodos voltados a padrões raros. Na prática, vale:</p>
    ${list([
      "traduzir o suporte em contagem: quantas transações são necessárias para a decisão não depender de um punhado de casos?",
      "começar alto e descer, observando quantidade de regras, tempo e memória;",
      "usar a confiança como filtro de utilidade e o lift (com a contagem ao lado) para comparar com a popularidade do consequente;",
      "registrar os limiares usados, porque eles fazem parte do resultado."
    ])}
  `),
  section("sec-assoc-causa", "10. Coincidência, Correlação e Causa", `
    <p>Quem examina muitas combinações e fica com as de maior lift está, em parte, escolhendo os sorteios mais favoráveis. A última demonstração mede os escolhidos em recibos novos. Em 200 repetições do experimento, considerando apenas os pares sem ligação programada entre os seis escolhidos, o lift médio foi de 2,18 na descoberta e 0,93 na amostra nova com 80 recibos; de 1,48 e 1,00 com 400; e de 1,15 e 1,00 com 4.000. O par programado ficou entre os seis escolhidos em quase todas as repetições com 80 recibos, mas em primeiro lugar em cerca de três quartos delas; com 400 e 4.000, liderou em todas. São resultados desta receita sintética, não limites gerais sobre quantos dados bastam.</p>
    <p>Para reduzir enganos: exigir contagens razoáveis, confirmar as regras em dados que não participaram da busca (de preferência de outro período), aplicar testes estatísticos com correção para muitas comparações e conferir se a relação se mantém dentro de segmentos. Uma associação no total pode enfraquecer, sumir ou até inverter quando os grupos são separados (paradoxo de Simpson).</p>
    <p>E, mesmo confirmada, uma regra continua descrevendo <strong>coocorrência</strong>. Ela não mostra que $A$ causa $B$. Pode haver uma causa comum (frio, feriado, perfil do cliente), uma ação anterior da própria loja (os dois itens estavam na mesma promoção) ou causa no sentido contrário ao da seta. A transação também não registra, nesta formulação, qual item foi escolhido primeiro. Para saber o efeito de uma ação, como mudar produtos de lugar, o caminho usual é um experimento controlado.</p>
  `),
  section("sec-assoc-fpgrowth", "11. FP-Growth e Outras Alternativas", `
    <p>O gargalo do Apriori é gerar e testar candidatos. O ${link(FP_PAPER, "FP-growth")} (<em>frequent pattern growth</em>) lê a base para contar os itens, descarta os não frequentes, ordena os que restam por frequência e, numa segunda leitura, insere cada transação numa árvore de prefixos, a <strong>FP-tree</strong>. Transações que começam igual compartilham o mesmo ramo, com contadores. A busca então extrai os padrões da própria árvore, construindo árvores condicionais menores, sem gerar candidatos como o Apriori.</p>
    <p>Com a mesma base e o mesmo mínimo, os conjuntos frequentes são os mesmos. O ganho de velocidade depende dos dados: quando há muitos prefixos em comum, a árvore comprime bem; em bases esparsas, comprime menos, e a árvore também consome memória. Outra família, como o algoritmo Eclat, guarda para cada item a lista das transações em que aparece e obtém o suporte de um conjunto pela interseção dessas listas. As medidas e os cuidados de interpretação continuam os mesmos.</p>
  `),
  section("sec-assoc-aplicacoes", "12. Aplicações e Limitações", `
    <p>O exemplo clássico é a <strong>análise de cesta de compras</strong>, usada para estudar disposição de produtos, montagem de combos, cupons e sugestões. A ideia também serve para analisar páginas acessadas na mesma sessão, serviços contratados juntos, termos que coocorrem em textos e combinações de eventos em registros de sistemas. A decisão não sai da regra: retirar um produto, por exemplo, exige pensar em margem, estoque e no efeito que a mudança terá, que os recibos antigos não mostram.</p>
    ${list([
      "<strong>Quantidade e valor</strong> são ignorados na formulação básica.",
      "<strong>Ordem e tempo</strong> não entram. Para padrões como “primeiro A, semanas depois B”, existe a mineração de padrões sequenciais.",
      "<strong>Ausência</strong> normalmente não é item: a regra não diz nada direto sobre “quem não levou”.",
      "<strong>Contexto:</strong> loja, estação do ano e campanhas mudam as regras, que podem envelhecer.",
      "<strong>Excesso:</strong> a técnica pode devolver mais regras do que alguém consegue avaliar.",
      "<strong>Privacidade:</strong> um histórico de compras pode revelar informações delicadas sobre uma pessoa. Dados pessoais exigem base legal e proteção, e uma inferência correta ainda pode ser inadequada de usar."
    ])}
  `),
  section("sec-assoc-python", "13. Da Teoria ao Python: pandas e mlxtend", `
    <p>As funções abaixo são da biblioteca <strong>mlxtend</strong>, instalada à parte (<code>pip install mlxtend</code>). Elas <strong>não fazem parte do scikit-learn</strong>. O trecho usa os 12 recibos do mercadinho. Primeiro, o <code>TransactionEncoder</code> monta a tabela de presença; depois, ${link(MLX_APRIORI, "<code>apriori</code>")} acha os conjuntos frequentes, e ${link(MLX_RULES, "<code>association_rules</code>")} gera as regras.</p>
    <pre class="chapter-code"><code>import pandas as pd
from mlxtend.preprocessing import TransactionEncoder
from mlxtend.frequent_patterns import apriori, association_rules

recibos = [
    ["Café", "Manteiga", "Pão"], ["Café", "Manteiga", "Pão"],
    ["Leite", "Pão"], ["Café", "Leite"],
    ["Café", "Manteiga", "Pão"], ["Café", "Leite", "Pão"],
    ["Manteiga", "Pão"], ["Leite", "Manteiga", "Suco"],
    ["Leite", "Manteiga", "Pão"], ["Leite", "Pão"],
    ["Café", "Leite"], ["Pão", "Suco"],
]

codificador = TransactionEncoder()
matriz = codificador.fit(recibos).transform(recibos)
tabela = pd.DataFrame(matriz, columns=codificador.columns_)

# min_support é uma proporção: 3 de 12 recibos = 0.25
frequentes = apriori(tabela, min_support=0.25, use_colnames=True)

regras = association_rules(
    frequentes,
    num_itemsets=len(tabela),
    metric="confidence",
    min_threshold=0.7,
)
colunas = ["antecedents", "consequents", "support", "confidence", "lift"]
print(regras[colunas].sort_values("lift", ascending=False))</code></pre>
    <p>Pelas contas deste capítulo, o resultado esperado são 10 conjuntos frequentes e 3 regras com confiança de pelo menos 70%. Informe sempre o <code>min_support</code>, porque o valor padrão pode ser alto demais para a sua base. A assinatura de <code>association_rules</code> mudou entre versões, inclusive quanto a <code>num_itemsets</code>: confira a documentação da versão instalada. A biblioteca também oferece ${link(MLX_FP, "<code>fpgrowth</code>")}, usado de forma parecida com <code>apriori</code>.</p>
  `),
  section("sec-assoc-referencias", "14. Referências Bibliográficas", `
    <ul class="space-y-3 text-sm list-disc pl-5">
      <li><strong>AGRAWAL, R.; IMIELIŃSKI, T.; SWAMI, A.</strong> (1993). <em>Mining Association Rules between Sets of Items in Large Databases</em>. Proceedings of ACM SIGMOD.</li>
      <li><strong>AGRAWAL, R.; SRIKANT, R.</strong> (1994). <em>Fast Algorithms for Mining Association Rules</em>. Proceedings of the 20th VLDB Conference.</li>
      <li><strong>BRIN, S.; MOTWANI, R.; SILVERSTEIN, C.</strong> (1997). <em>Beyond Market Baskets: Generalizing Association Rules to Correlations</em>. Proceedings of ACM SIGMOD.</li>
      <li><strong>LIU, B.; HSU, W.; MA, Y.</strong> (1999). <em>Mining Association Rules with Multiple Minimum Supports</em>. Proceedings of ACM SIGKDD.</li>
      <li><strong>HAN, J.; PEI, J.; YIN, Y.</strong> (2000). <em>Mining Frequent Patterns without Candidate Generation</em>. Proceedings of ACM SIGMOD. ${link(FP_PAPER, "Texto dos autores")}</li>
      <li><strong>HAN, J.; KAMBER, M.; PEI, J.</strong> (2012). <em>Data Mining: Concepts and Techniques</em>. 3. ed. Morgan Kaufmann. ${link("https://openlibrary.org/isbn/9780123814791", "Open Library")}</li>
      <li><strong>TAN, P.-N.; STEINBACH, M.; KARPATNE, A.; KUMAR, V.</strong> <em>Introduction to Data Mining</em>. 2. ed. Pearson. ${link(TAN_BOOK, "Página do livro")} e ${link(TAN_CHAPTER, "capítulo aberto sobre análise de associação")}</li>
      <li><strong>LESKOVEC, J.; RAJARAMAN, A.; ULLMAN, J.</strong> <em>Mining of Massive Datasets</em>, capítulo 6 (<em>Frequent Itemsets</em>). ${link(MMDS, "Livro aberto")}</li>
      <li><strong>mlxtend.</strong> Guia do usuário: ${link(MLX_APRIORI, "apriori")}, ${link(MLX_RULES, "association_rules")} e ${link(MLX_FP, "fpgrowth")}.</li>
    </ul>
  `)
].join("\n");
