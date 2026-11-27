// Aba "Texto & Teoria" de Agrupamento com K-Means.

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

const SKLEARN_CODE = `from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

# clientes: um DataFrame do pandas, uma linha por cliente
colunas = ["visitas_mes", "gasto_por_visita", "dias_sem_voltar"]
X = clientes[colunas]

for k in range(2, 7):
    modelo = make_pipeline(
        StandardScaler(),
        KMeans(n_clusters=k, init="k-means++", n_init=10, random_state=42),
    )
    grupos = modelo.fit_predict(X)
    X_padronizado = modelo[:-1].transform(X)
    inercia = modelo[-1].inertia_
    print(k, inercia, silhouette_score(X_padronizado, grupos))

# Depois de escolher k, descreva os grupos nas unidades originais
modelo = make_pipeline(StandardScaler(), KMeans(n_clusters=3, n_init=10, random_state=42))
clientes["grupo"] = modelo.fit_predict(X)
print(clientes.groupby("grupo")[colunas].mean())
print(clientes["grupo"].value_counts())`;

export const THEORY_HTML = [
  section("sec-clu-origem", "1. Origem e Contexto Histórico", `
    <p>Dividir muitas observações em grupos parecidos é um problema antigo em estatística e em engenharia. Uma de suas formas aparece ao digitalizar um sinal: é preciso escolher poucos valores representativos de modo que a troca de cada medida pelo representante mais próximo gere o menor erro. <strong>Stuart Lloyd</strong> estudou esse problema nos Bell Labs em um trabalho de 1957, publicado em 1982 como <em>Least Squares Quantization in PCM</em> (IEEE Transactions on Information Theory, v. 28, n. 2). A alternância entre atribuir e recalcular médias leva o nome de <strong>algoritmo de Lloyd</strong>.</p>
    <p>O nome <em>k-means</em> foi usado por <strong>James MacQueen</strong> em ${link("https://projecteuclid.org/euclid.bsmsp/1200512992", "<em>Some Methods for Classification and Analysis of Multivariate Observations</em>")} (1967). O procedimento descrito por ele atualiza a média a cada observação incorporada, uma variação em relação à versão em lotes usada nas demonstrações.</p>
    <p>Em 2007, <strong>David Arthur</strong> e <strong>Sergei Vassilvitskii</strong> propuseram o ${link("http://ilpubs.stanford.edu:8090/778/", "<em>k-means++</em>")}, uma forma de sortear os centros iniciais com garantia teórica.</p>
  `),
  section("sec-clu-conceito", "2. Aprendizagem Não Supervisionada e Similaridade", `
    <p>Na aprendizagem supervisionada, cada exemplo de treino traz a resposta esperada. Na <strong>não supervisionada</strong>, não há essa resposta: o algoritmo recebe só as variáveis e procura estrutura. Agrupamento, regras de associação e algumas formas de detecção de anomalias são tarefas comuns nesse contexto.</p>
    <p>Pense em organizar uma caixa de parafusos sem etiquetas. Você junta os de comprimento e espessura parecidos. Antes de começar, já decidiu o que significa "parecido": olhou o tamanho e ignorou a cor. O <strong>agrupamento</strong> (<em>clustering</em>) faz o mesmo. Ele busca grupos em que os registros sejam parecidos entre si e diferentes dos registros dos outros grupos, segundo uma <strong>medida de similaridade</strong> escolhida por quem analisa.</p>
    <p>Com colunas numéricas, uma medida usual é a distância euclidiana, em que distância menor significa maior similaridade:</p>
    ${formula("d(x, y) = \\sqrt{\\sum_{j=1}^{p} (x_j - y_j)^2}")}
    ${decoding([
      "<strong>$x$ e $y$:</strong> dois registros, por exemplo dois clientes.",
      "<strong>$p$:</strong> número de colunas usadas na comparação.",
      "<strong>$x_j$ e $y_j$:</strong> valor de cada registro na coluna $j$."
    ])}
    <p>Como não existe resposta de referência, não há uma "acurácia" do agrupamento em uma base real. Nas demonstrações, contamos discordâncias apenas porque os dados são sintéticos e sabemos qual grupo gerou cada ponto.</p>
  `),
  section("sec-clu-objetivo", "3. O que o K-Means Minimiza", `
    <p>Imagine escolher onde instalar $k$ pontos de coleta em um mapa, de modo que cada casa fique perto do seu. O K-means resolve uma versão numérica disso. Cada grupo é representado por um <strong>centroide</strong>, a média, coluna a coluna, dos seus membros. A qualidade de uma solução é a <strong>inércia</strong>, também chamada de soma dos quadrados dentro dos grupos:</p>
    ${formula("J = \\sum_{i=1}^{n} \\lVert x_i - \\mu_{c(i)} \\rVert^2 \\qquad \\mu_g = \\frac{1}{|C_g|} \\sum_{x_i \\in C_g} x_i")}
    ${decoding([
      "<strong>$n$:</strong> número de registros; <strong>$x_i$:</strong> o registro $i$.",
      "<strong>$c(i)$:</strong> grupo ao qual o registro $i$ foi atribuído, de 1 a $k$.",
      "<strong>$C_g$ e $|C_g|$:</strong> conjunto de membros do grupo $g$ e sua quantidade.",
      "<strong>$\\mu_g$:</strong> centroide do grupo $g$. Ele não precisa coincidir com nenhum registro real.",
      "<strong>$\\lVert \\cdot \\rVert^2$:</strong> distância euclidiana ao quadrado. $J$ é a inércia."
    ])}
    <p>A média não é uma escolha arbitrária. Para um grupo fixo, ela é o ponto que torna mínima a soma das distâncias ao quadrado até os membros. Em uma coluna com os valores 1, 2 e 9, a média é 4 e a soma é 9 + 4 + 25 = 38. Usar a mediana, 2, daria 1 + 0 + 49 = 50.</p>
  `),
  section("sec-clu-algoritmo", "4. Passo a Passo e Convergência", `
    <ol class="space-y-2 list-decimal pl-5">
      <li><strong>Escolher $k$</strong> e posicionar $k$ centroides iniciais.</li>
      <li><strong>Atribuir:</strong> cada registro vai para o centroide mais próximo. É preciso uma regra para empates; aqui vence o grupo de menor número.</li>
      <li><strong>Atualizar:</strong> cada centroide passa a ser a média dos registros atribuídos a ele.</li>
      <li><strong>Repetir</strong> os passos 2 e 3 até que a atribuição não mude.</li>
    </ol>
    <p>Com os centroides parados, escolher o mais próximo não pode aumentar $J$. Com os grupos parados, trocar cada centroide pela média também não pode. Logo, a inércia nunca sobe de um meio passo para o outro. Como há um número finito de formas de dividir $n$ registros em até $k$ grupos, e com uma regra consistente para empates o algoritmo não volta a uma divisão já abandonada, ele para depois de um número finito de iterações.</p>
    <p>Parar não é o mesmo que achar a melhor solução. O resultado é um ponto em que nenhum dos dois movimentos melhora, muitas vezes um <strong>mínimo local</strong>. Encontrar a divisão de menor inércia entre todas é computacionalmente difícil em geral; por isso o algoritmo é tratado como uma heurística.</p>
    <p>Um grupo pode ficar <strong>vazio</strong> em alguma iteração, e a média deixa de existir. O motor deste capítulo mantém o centroide onde estava; o scikit-learn o realoca. Implementações também costumam encerrar quando os centroides se movem menos que uma tolerância ou quando atingem um número máximo de iterações.</p>
  `),
  section("sec-clu-partida", "5. Inicialização e k-means++", `
    <p>Se dois centros iniciais caem na mesma nuvem, eles podem dividi-la entre si, enquanto um único centro fica responsável por duas nuvens. As atualizações locais nem sempre desfazem isso. Duas proteções são comuns: executar <strong>várias partidas</strong> e ficar com a de menor inércia, e escolher melhor os pontos de partida.</p>
    <p>O <strong>k-means++</strong> sorteia o primeiro centro entre os registros, ao acaso. Para cada centro seguinte, um registro distante dos centros já escolhidos tem mais chance:</p>
    ${formula("P(x_i) = \\frac{D(x_i)^2}{\\sum_{m=1}^{n} D(x_m)^2}")}
    ${decoding([
      "<strong>$D(x_i)$:</strong> distância do registro $i$ ao centro já escolhido mais próximo.",
      "<strong>$P(x_i)$:</strong> probabilidade de o registro $i$ ser o próximo centro. Quem já é centro tem $D = 0$ e não é sorteado de novo."
    ])}
    <p>Arthur e Vassilvitskii provaram que, <em>em média</em> sobre os sorteios, a inércia dessa semeadura é no máximo $8(\\ln k + 2)$ vezes a menor possível, em que $\\ln$ é o logaritmo natural. É uma garantia sobre a média, não sobre cada execução. Também é um sorteio: um ponto próximo ainda pode ser escolhido.</p>
    <p>Na base de cinco nuvens da demonstração, em 200 partidas com as sementes de 1 a 200, a menor inércia encontrada foi alcançada em 85 partidas aleatórias e em 186 com k-means++. As contagens mudam com o bloco de sementes: em quatro blocos de 200, ficaram entre 66 e 91 na partida aleatória e entre 173 e 186 no k-means++. São resultados desta base, não uma taxa geral.</p>
  `),
  section("sec-clu-escolha-k", "6. Como Escolher k", `
    <p>O K-means não descobre quantos grupos existem: ele entrega a quantidade pedida. A inércia mínima possível não aumenta quando $k$ cresce, e chega a zero quando há um grupo para cada registro distinto. Escolher o menor valor, portanto, não serve. Com poucas partidas, a curva calculada pode até subir em algum ponto, sinal de uma solução local ruim.</p>
    <p><strong>Cotovelo:</strong> desenhe a inércia contra $k$ e procure onde o ganho deixa de ser grande. É uma leitura visual. A curva pode não ter dobra clara, ter mais de uma ou sugerir uma onde não há grupos.</p>
    <p><strong>Silhueta</strong> (Rousseeuw, 1987): para cada registro, compara a distância média aos colegas de grupo com a distância média aos membros do grupo vizinho mais próximo.</p>
    ${formula("s(i) = \\frac{b(i) - a(i)}{\\max\\{a(i),\\, b(i)\\}}")}
    ${decoding([
      "<strong>$a(i)$:</strong> distância média do registro $i$ aos outros membros do próprio grupo.",
      "<strong>$b(i)$:</strong> menor, entre os demais grupos, das distâncias médias de $i$ aos seus membros.",
      "<strong>$s(i)$:</strong> perto de 1, o registro está bem mais próximo do próprio grupo; perto de 0, está entre dois grupos; negativo, está em média mais perto de outro. Um registro sozinho no grupo recebe 0, por convenção.",
      "<strong>Silhueta média:</strong> média de $s(i)$ sobre todos os registros. Exige pelo menos 2 grupos, portanto não compara com $k = 1$."
    ])}
    <p>Ressalvas, observadas nas bases da demonstração:</p>
    ${list([
      "Nas quatro nuvens separadas, a silhueta teve o maior valor em $k = 4$ nos 30 sorteios testados.",
      "Nos dois pares de nuvens, o maior valor ficou em $k = 2$ nos 30 sorteios, embora quatro nuvens tenham gerado os dados. Estrutura em níveis admite mais de uma resposta.",
      "Nos pontos uniformes, a silhueta não ficou perto de zero: nos 30 sorteios, chegou no máximo a cerca de 0,47, e o $k$ de maior valor variou de um sorteio para outro. Esses números não são limiares universais.",
      "A silhueta, calculada com distâncias médias, tende a favorecer grupos compactos e separados. Ela pode avaliar mal grupos alongados ou em anel."
    ])}
    <p>Além das curvas, verifique o tamanho dos grupos, se eles se repetem em outras amostras ou sementes, se podem ser descritos e se ajudam a decidir algo. Uma restrição do negócio, como a quantidade de campanhas que a equipe consegue manter, também é um critério legítimo, desde que declarado.</p>
  `),
  section("sec-clu-escala", "7. Escala e Escolha das Colunas", `
    <p>Se uma coluna está em reais, com diferenças de centenas, e outra em número de compras, com diferenças de poucas unidades, a primeira domina a soma dos quadrados. Trocar reais por milhares de reais mudaria quem é considerado parecido, sem mudar nada nos clientes. A <strong>padronização</strong> coloca cada coluna com média 0 e desvio-padrão 1:</p>
    ${formula("z_{ij} = \\frac{x_{ij} - \\bar{x}_j}{\\sigma_j}")}
    ${decoding([
      "<strong>$x_{ij}$:</strong> valor do registro $i$ na coluna $j$.",
      "<strong>$\\bar{x}_j$ e $\\sigma_j$:</strong> média e desvio-padrão da coluna $j$.",
      "<strong>$z_{ij}$:</strong> distância até a média, medida em desvios-padrão."
    ])}
    <p>Outra opção é a normalização para um intervalo, como de 0 a 1, que é sensível aos valores extremos. Nenhuma transformação é neutra. Padronizar dá a todas as colunas a mesma variância, e isso inclui colunas irrelevantes. Na segunda base da demonstração, uma nota com dois patamares, sem relação com os perfis procurados, passa a comandar o corte. A decisão sobre quais colunas entram, em que escala e com que peso é parte da definição de similaridade.</p>
    <p>Colunas redundantes contam a mesma informação mais de uma vez. Com muitas colunas, as distâncias podem perder contraste, e a redução de dimensionalidade pode ajudar. Categorias sem ordem, como cidade, não têm uma média com sentido. Codificá-las como 1, 2 e 3 inventa distâncias; a codificação em colunas 0 e 1 evita essa ordem, mas a distância resultante ainda precisa fazer sentido. Há métodos próprios para dados categóricos, como o k-modes. Valores ausentes precisam ser tratados antes.</p>
    <p>Se o agrupamento for aplicado depois a clientes novos, use a média, o desvio e os centroides ajustados na base original: padronize o registro novo com os mesmos números e atribua-o ao centroide mais próximo.</p>
  `),
  section("sec-clu-limites", "8. Quando o K-Means Falha", `
    <p>Cada registro vai para o centro mais próximo. Entre dois centros, a fronteira é a reta (em mais dimensões, o plano) formada pelos pontos igualmente distantes. Por isso o método funciona melhor com grupos compactos, de forma aproximadamente arredondada e espalhamento parecido.</p>
    ${list([
      "<strong>Anéis e curvas:</strong> uma fronteira reta não contorna um grupo que envolve outro.",
      "<strong>Faixas alongadas:</strong> cortar através delas pode dar inércia menor que separá-las.",
      "<strong>Tamanhos e densidades diferentes:</strong> parte da nuvem espalhada pode ser entregue ao centro da nuvem pequena e densa.",
      "<strong>Todo ponto recebe um grupo:</strong> o método não tem uma categoria de ruído nem avisa que não há grupos."
    ])}
    <p>A inércia pressupõe, na prática, grupos convexos e isotrópicos, como observa o ${link("https://scikit-learn.org/stable/modules/clustering.html", "guia de agrupamento do scikit-learn")}. Há também um ${link("https://scikit-learn.org/stable/auto_examples/cluster/plot_kmeans_assumptions.html", "exemplo oficial sobre essas premissas")}.</p>
    <p><strong>Valores extremos:</strong> a média é puxada por valores distantes, e o quadrado da distância amplia o peso deles. Um registro extremo pode deslocar um centroide ou ocupar um sozinho, forçando grupos distintos a se juntarem. Variantes como o <em>k-medoids</em> representam cada grupo por um registro real e costumam usar uma soma de dissimilaridades menos sensível a extremos.</p>
    <p>No preparo dos dados, o agrupamento também serve para <strong>localizar valores fora do padrão</strong>: registros em grupos minúsculos ou muito distantes do próprio centroide merecem inspeção. Como a demonstração mostra, o extremo que captura um centroide fica a distância zero dele, então convém olhar também o tamanho dos grupos. Estar longe não prova erro: pode ser um caso raro e verdadeiro. Outras ações usadas nessa etapa são a ordenação em faixas (<em>binning</em>), a inspeção humana e os ajustes por regressão.</p>
  `),
  section("sec-clu-interpretacao", "9. Interpretação e Aplicações", `
    <p>A saída é uma partição e um centroide por grupo. Para entendê-la:</p>
    ${list([
      "veja o <strong>tamanho</strong> de cada grupo;",
      "leia as médias nas <strong>unidades originais</strong> e compare com a base inteira;",
      "observe também a dispersão, pois uma média pode esconder membros muito diferentes;",
      "examine colunas que <strong>não entraram</strong> no agrupamento, para ver se os grupos diferem também nelas;",
      "dê nomes provisórios e confira-os com quem conhece o problema."
    ])}
    <p>Os números dos grupos são arbitrários. Outra semente pode produzir a mesma divisão com a numeração trocada, e o grupo 1 não é maior, melhor nem mais importante que o grupo 3. Descrever que um grupo gasta mais também não explica <em>por que</em> isso ocorre.</p>
    <p>Um uso conhecido é a <strong>segmentação de clientes</strong>, para estudar perfis de compra e planejar comunicações diferentes. O agrupamento também aparece na organização de documentos, na redução do número de cores de uma imagem e como etapa exploratória antes de outras análises. Quando afeta pessoas, é preciso cuidar da privacidade e verificar se as colunas usadas, mesmo indiretamente, não produzem tratamento discriminatório.</p>
    <p><strong>KNN não é K-means.</strong> As siglas se parecem e ambos podem usar distâncias, mas são coisas diferentes:</p>
    <div class="overflow-x-auto">
      <table class="w-full text-sm text-left">
        <thead><tr class="border-b border-slate-300 dark:border-slate-700"><th class="py-2 pr-3">Aspecto</th><th class="py-2 pr-3">KNN</th><th class="py-2">K-means</th></tr></thead>
        <tbody>
          <tr class="border-b border-slate-200 dark:border-slate-800"><td class="py-2 pr-3">Aprendizagem</td><td class="py-2 pr-3">Supervisionada</td><td class="py-2">Não supervisionada</td></tr>
          <tr class="border-b border-slate-200 dark:border-slate-800"><td class="py-2 pr-3">O que é k</td><td class="py-2 pr-3">Vizinhos consultados</td><td class="py-2">Grupos formados</td></tr>
          <tr class="border-b border-slate-200 dark:border-slate-800"><td class="py-2 pr-3">Saída</td><td class="py-2 pr-3">Classe ou número previsto</td><td class="py-2">Grupo de cada registro e centroides</td></tr>
          <tr><td class="py-2 pr-3">Ajuste</td><td class="py-2 pr-3">Armazena os exemplos de treino</td><td class="py-2">Calcula centroides iterativamente</td></tr>
        </tbody>
      </table>
    </div>
  `),
  section("sec-clu-outros", "10. Outros Métodos, como Complemento", `
    <p>O <strong>agrupamento hierárquico aglomerativo</strong> começa com um grupo por registro e une, a cada passo, os dois mais próximos. O histórico das uniões forma uma árvore, o <em>dendrograma</em>, que pode ser cortada em diferentes alturas. O resultado depende de como se mede a distância entre grupos: a <em>ligação simples</em> usa o par de pontos mais próximos, a <em>completa</em>, o par mais distante, a <em>média</em>, a média dos pares, e o método de <em>Ward</em> considera o aumento da variância interna. A ligação simples acompanha formas curvas, mas pode encadear grupos por poucos pontos intermediários.</p>
    <p>O <strong>DBSCAN</strong> (${link("https://cdn.aaai.org/KDD/1996/KDD96-037.pdf", "Ester, Kriegel, Sander e Xu, 1996")}) define regiões densas por um raio e um número mínimo de pontos na vizinhança. Ele expande os grupos a partir dessas regiões e marca como ruído o que não é alcançado. Não pede o número de grupos, mas depende dos dois parâmetros e tem dificuldade quando os grupos têm densidades muito diferentes.</p>
    <p>Na demonstração, a ligação simples e o DBSCAN separam os anéis, sem discordâncias também em outros 40 sorteios testados. Nas meias-luas, o resultado é menos estável: em 40 sorteios, a ligação simples não teve discordâncias em 35 e o DBSCAN, com raio 7, em 24. Nos outros 16, o DBSCAN discordou em mais de 20 dos 200 pontos. Na base exibida, aumentar o raio de 7 para 9 já une as duas luas. Nenhum método é melhor em todos os cenários.</p>
  `),
  section("sec-clu-ferramentas", "11. Do Conceito ao scikit-learn e ao pandas", `
    <p>No exemplo, <code>clientes</code> é uma tabela hipotética. A padronização fica no mesmo pipeline do modelo, e o perfil dos grupos é calculado com os valores originais.</p>
    <pre class="chapter-code"><code>${SKLEARN_CODE}</code></pre>
    <p>Na ${link("https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html", "documentação de KMeans")} consultada, o padrão é <code>init="k-means++"</code> e <code>n_init="auto"</code>, que faz <strong>uma</strong> partida com k-means++ e 10 com partida aleatória. Por isso o código informa <code>n_init=10</code>. A versão do k-means++ da biblioteca testa vários candidatos a cada sorteio, diferente da forma original usada nas demonstrações. Padrões podem mudar entre versões. O atributo <code>inertia_</code> é a inércia, <code>cluster_centers_</code> traz os centroides na escala que o K-means recebeu (aqui, a padronizada) e <code>labels_</code>, o grupo de cada linha, numerado a partir de 0. Para os outros métodos, há <code>AgglomerativeClustering</code> e <code>DBSCAN</code>.</p>
  `),
  section("sec-clu-referencias", "12. Referências Bibliográficas", `
    <ul class="space-y-3 text-sm list-disc pl-5">
      <li><strong>MACQUEEN, J.</strong> (1967). <em>Some Methods for Classification and Analysis of Multivariate Observations</em>. Proceedings of the Fifth Berkeley Symposium on Mathematical Statistics and Probability, v. 1. ${link("https://projecteuclid.org/euclid.bsmsp/1200512992", "Project Euclid")}</li>
      <li><strong>LLOYD, S. P.</strong> (1982). <em>Least Squares Quantization in PCM</em>. IEEE Transactions on Information Theory, v. 28, n. 2.</li>
      <li><strong>ARTHUR, D.; VASSILVITSKII, S.</strong> (2007). <em>k-means++: The Advantages of Careful Seeding</em>. SODA. ${link("https://theory.stanford.edu/~sergei/papers/kMeansPP-soda.pdf", "Texto dos autores")}</li>
      <li><strong>ROUSSEEUW, P. J.</strong> (1987). <em>Silhouettes: A Graphical Aid to the Interpretation and Validation of Cluster Analysis</em>. Journal of Computational and Applied Mathematics, v. 20. ${link("https://doi.org/10.1016/0377-0427(87)90125-7", "DOI")}</li>
      <li><strong>ESTER, M.; KRIEGEL, H.-P.; SANDER, J.; XU, X.</strong> (1996). <em>A Density-Based Algorithm for Discovering Clusters in Large Spatial Databases with Noise</em>. KDD-96. ${link("https://cdn.aaai.org/KDD/1996/KDD96-037.pdf", "AAAI")}</li>
      <li><strong>LESKOVEC, J.; RAJARAMAN, A.; ULLMAN, J.</strong> <em>Mining of Massive Datasets</em>, cap. 7, <em>Clustering</em>. ${link("http://www.mmds.org/mmds/v2.1/ch07-clustering.pdf", "Capítulo aberto")}</li>
      <li><strong>SCIKIT-LEARN.</strong> <em>User Guide: Clustering</em>. ${link("https://scikit-learn.org/stable/modules/clustering.html", "Documentação")}</li>
      <li><strong>SCIKIT-LEARN.</strong> <em>Importance of Feature Scaling</em>. ${link("https://scikit-learn.org/stable/auto_examples/preprocessing/plot_scaling_importance.html", "Exemplo oficial")}</li>
    </ul>
  `)
].join("\n");
