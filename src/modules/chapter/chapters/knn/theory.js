// Aba "Texto & Teoria" de KNN.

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
const list = items => `<ul class="space-y-2 list-disc pl-5">${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
const code = text => `<pre class="chapter-code"><code>${text}</code></pre>`;

const DOCS = "https://scikit-learn.org/stable";

export const THEORY_HTML = [
  section("sec-knn-origem", "1. Origem e Contexto Histórico", `
    <p>Muitos métodos de classificação partem de uma hipótese sobre a forma dos dados, por exemplo, que cada classe segue uma distribuição conhecida. Em 1951, em um relatório técnico para a escola de medicina de aviação da Força Aérea dos Estados Unidos, <strong>Evelyn Fix</strong> e <strong>Joseph Hodges</strong> estudaram como discriminar grupos sem assumir essa forma: olhando o que há na vizinhança do caso novo.</p>
    <p>Em 1967, <strong>Thomas Cover</strong> e <strong>Peter Hart</strong> publicaram <em>Nearest Neighbor Pattern Classification</em>. Um dos resultados: sob condições gerais e com uma quantidade ilimitada de exemplos, a taxa de erro da regra do vizinho mais próximo ($K = 1$) é no máximo o dobro da menor taxa de erro que qualquer classificador poderia alcançar. É uma garantia sobre o limite; ela não diz como o método se sairá em uma base pequena.</p>
  `),
  section("sec-knn-ideia", "2. A Ideia: Responder a partir de Exemplos", `
    <p>Imagine que você quer saber se uma trilha desconhecida será puxada. Uma forma razoável é procurar as trilhas já percorridas que mais se parecem com ela e ver como foram avaliadas. O <em>K-Nearest Neighbors</em> (KNN), ou K vizinhos mais próximos, faz isso: um registro novo tende a receber uma resposta parecida com a dos exemplos mais próximos.</p>
    <p>É um método <strong>supervisionado</strong>: os exemplos precisam ter a resposta conhecida. Quando ela é uma categoria, a tarefa é <strong>classificação</strong>; quando é um número, <strong>regressão</strong>. É também um método <strong>baseado em exemplos</strong>. Uma árvore de decisão resume o treino em regras; o KNN não aprende regras nem coeficientes. No <code>fit</code>, ele guarda a base de treino e, conforme a configuração, organiza uma estrutura de busca. Na hora de prever, consulta os exemplos próximos.</p>
    <p>O nome lembra o de outro algoritmo, o <strong>K-means</strong>, mas os dois resolvem problemas diferentes:</p>
    <div class="overflow-x-auto">
      <table class="w-full text-sm border-collapse">
        <thead><tr class="text-left border-b border-slate-300 dark:border-slate-700"><th class="py-1 pr-3"></th><th class="py-1 pr-3">KNN</th><th class="py-1">K-means</th></tr></thead>
        <tbody>
          <tr><td class="py-1 pr-3 font-semibold">Aprendizado</td><td class="py-1 pr-3">supervisionado</td><td class="py-1">não supervisionado</td></tr>
          <tr><td class="py-1 pr-3 font-semibold">O que é K</td><td class="py-1 pr-3">quantos vizinhos são consultados</td><td class="py-1">quantos grupos são formados</td></tr>
          <tr><td class="py-1 pr-3 font-semibold">Saída</td><td class="py-1 pr-3">categoria ou número</td><td class="py-1">grupo de cada registro</td></tr>
        </tbody>
      </table>
    </div>
    <p>Uma previsão segue sempre os mesmos passos: medir a distância do registro novo a cada exemplo de treino, ordenar, ficar com os $K$ primeiros e combinar as respostas deles.</p>
  `),
  section("sec-knn-distancia", "3. Distâncias", `
    <p>Em uma cidade em quadrículas, dá para falar de duas distâncias entre esquinas: a linha reta, que atravessa os quarteirões, e o caminho que anda somente pelas ruas. A primeira é a distância <strong>euclidiana</strong>; a segunda, a de <strong>Manhattan</strong>. As duas são casos da distância de <strong>Minkowski</strong>.</p>
    ${formula("d_E(\\mathbf{x}, \\mathbf{z}) = \\sqrt{\\sum_{j=1}^{m} (x_j - z_j)^2} \\qquad d_M(\\mathbf{x}, \\mathbf{z}) = \\sum_{j=1}^{m} \\lvert x_j - z_j \\rvert")}
    ${formula("d_p(\\mathbf{x}, \\mathbf{z}) = \\left( \\sum_{j=1}^{m} \\lvert x_j - z_j \\rvert^{p} \\right)^{1/p}")}
    ${decoding([
      "<strong>$\\mathbf{x}$ e $\\mathbf{z}$:</strong> os dois registros comparados.",
      "<strong>$m$:</strong> número de atributos. Usamos $m$ para não confundir com o $p$ abaixo.",
      "<strong>$x_j$ e $z_j$:</strong> valor do atributo $j$ em cada registro.",
      "<strong>$p$:</strong> ordem da distância de Minkowski, com $p \\ge 1$. $p = 1$ dá a Manhattan e $p = 2$, a euclidiana. Quando $p$ cresce, o resultado se aproxima da maior diferença entre os atributos."
    ])}
    <p>Um cálculo à mão, com os dados da primeira demonstração: a trilha nova tem notas (5; 5) e a trilha T3, (4,6; 3,8).</p>
    ${formula("d_E = \\sqrt{(5 - 4{,}6)^2 + (5 - 3{,}8)^2} = \\sqrt{0{,}16 + 1{,}44} = \\sqrt{1{,}60} \\approx 1{,}265")}
    <p>Na Manhattan, o mesmo par dá $0{,}4 + 1{,}2 = 1{,}6$. A troca de métrica pode mudar a ordem dos vizinhos. Na segunda demonstração, com $p = 1$ o ponto B é o mais próximo; com $p = 1{,}5$ ou mais, é A. Nas trilhas, a Manhattan faz T3 e T4 empatarem na borda de $K = 3$.</p>
    <p>Essas fórmulas supõem atributos numéricos em que subtrair faz sentido. Categorias sem ordem pedem outra codificação ou outra medida. Um atributo 0/1 ou uma categoria ordinal tratada como número é uma simplificação que precisa ser declarada.</p>
  `),
  section("sec-knn-k", "4. K, Votos, Pesos e Empates", `
    <p>$K$ é quantos vizinhos participam. Na classificação com votos iguais, vence a categoria mais frequente entre eles. Nas trilhas, com distância euclidiana, a trilha mais próxima é Puxada ($K = 1$); com três vizinhos, vence Leve por 2 a 1; com cinco, Puxada por 3 a 2; com nove, volta a ser Leve. O registro é o mesmo: mudou quem foi consultado.</p>
    <p>Também se pode dar mais peso a quem está perto. Com <code>weights="distance"</code>, o scikit-learn usa o inverso da distância:</p>
    ${formula("\\hat{y} = \\arg\\max_{c} \\sum_{i \\in N_K(\\mathbf{x})} w_i \\, \\mathbb{1}[y_i = c] \\qquad w_i = 1 \\text{ (uniform)} \\quad w_i = \\frac{1}{d_i} \\text{ (distance)}")}
    ${decoding([
      "<strong>$\\hat{y}$:</strong> resposta prevista. <strong>$c$:</strong> cada classe possível.",
      "<strong>$N_K(\\mathbf{x})$:</strong> conjunto dos $K$ exemplos de treino mais próximos de $\\mathbf{x}$.",
      "<strong>$\\mathbb{1}[y_i = c]$:</strong> vale 1 quando o vizinho $i$ é da classe $c$ e 0 quando não é.",
      "<strong>$d_i$ e $w_i$:</strong> distância e peso do vizinho $i$. Se algum vizinho estiver a distância zero, só os coincidentes contam."
    ])}
    <p>Os pesos podem mudar a resposta: nas trilhas com $K = 9$, o voto igual dá Leve e o voto por 1/distância dá Puxada. Quando não mudam nada em um conjunto, isso não quer dizer que o parâmetro seja inútil em outros.</p>
    <p>Há dois tipos de empate. No <strong>empate de votos</strong>, o scikit-learn escolhe a classe que aparece primeiro em <code>classes_</code>; as demonstrações imitam isso com a ordem alfabética. Usar $K$ ímpar evita o empate de votos iguais com duas classes, mas não com três ou mais. No <strong>empate na borda</strong>, o exemplo de posição $K + 1$ está tão perto quanto o de posição $K$: a documentação avisa que, se os rótulos forem diferentes, o resultado depende da ordem das linhas de treino. $K$ ímpar não resolve esse caso.</p>
    <p>$K$ pequeno segue cada detalhe e é sensível a um exemplo atípico. $K$ grande suaviza a fronteira e pode apagar diferenças reais. No extremo em que $K$ é o treino inteiro e os votos são iguais, a previsão ignora a posição do registro. Nos dados da quinta demonstração, com classes de 45 exemplos cada, isso dá 50% no teste, que também é equilibrado. Em 30 sorteios desses dados, a acurácia média de teste com voto igual foi de 88,2% com $K = 1$, 91,0% com $K = 5$, 86,2% com $K = 31$ e 82,8% com $K = 61$. O melhor $K$ de um sorteio isolado varia, e esses valores não se transferem para outros problemas.</p>
    <p>A nota de <strong>treino</strong> engana. Com $K = 1$, cada exemplo encontra a si mesmo; sem registros idênticos com respostas diferentes, o acerto é de 100%. Com pesos por distância, isso acontece para qualquer $K$.</p>
  `),
  section("sec-knn-regressao", "5. Regressão com KNN", `
    <p>Para estimar quanto tempo leva montar um móvel, podemos olhar os móveis com número de peças parecido e tirar a média dos tempos. Com pesos iguais ou diferentes, a conta é uma média ponderada:</p>
    ${formula("\\hat{y} = \\frac{\\sum_{i \\in N_K(\\mathbf{x})} w_i \\, y_i}{\\sum_{i \\in N_K(\\mathbf{x})} w_i}")}
    ${decoding([
      "<strong>$y_i$:</strong> valor numérico conhecido do vizinho $i$.",
      "<strong>$w_i$:</strong> peso do vizinho. Com todos iguais a 1, o resultado é a média simples."
    ])}
    <p>Para 23,5 peças e $K = 3$, os vizinhos têm 21, 26 e 30 peças, com 38, 52 e 55 minutos. A média simples é $145 / 3 \\approx 48{,}3$ minutos; a ponderada, cerca de 46,6. Se o móvel de 26 peças passar a registrar 140 minutos, um valor atípico, as previsões vão a 77,7 e 83,5. Aqui a ponderação <strong>aumentou</strong> o efeito, porque o atípico é um dos vizinhos mais próximos. Já em um ponto cuja vizinhança não o inclui, ele não tem efeito.</p>
    <p>Com $K = 1$ e 23,5 peças, os móveis de 21 e 26 estão à mesma distância: é um empate na borda, e a resposta (38 ou 52) depende da ordem das linhas. A média simples também produz uma curva em degraus, e fora do intervalo observado o KNN não prolonga tendências: ele continua usando os exemplos da ponta.</p>
  `),
  section("sec-knn-escala", "6. Escala dos Atributos", `
    <p>A distância soma diferenças de colunas distintas. Se uma varia em centenas e outra em dezenas, a primeira tende a decidir a ordem, mesmo sem ser mais importante. Trocar a unidade (quilômetros por metros) pode mudar os vizinhos sem que nada tenha mudado no mundo. As duas transformações mais usadas são:</p>
    ${formula("x' = \\frac{x - x_{\\min}}{x_{\\max} - x_{\\min}} \\qquad z = \\frac{x - \\mu}{\\sigma}")}
    ${decoding([
      "<strong>$x_{\\min}$ e $x_{\\max}$:</strong> menor e maior valor da coluna <em>no treino</em> (min-max). No treino, o resultado fica entre 0 e 1; um registro novo pode cair fora desse intervalo.",
      "<strong>$\\mu$ e $\\sigma$:</strong> média e desvio-padrão da coluna <em>no treino</em> (padronização, ou z-score). O <code>StandardScaler</code> usa o desvio populacional."
    ])}
    <p>Na academia da quarta demonstração, sem transformar, o vizinho mais próximo do aluno de 27 anos é o de 52, que gasta quase o mesmo. Com min-max ou z-score, passa a ser o aluno de 31 anos, e a resposta de $K = 1$ muda de plano. Com $K = 3$, a resposta não muda nesse exemplo.</p>
    <p>Em dados sintéticos de duas colunas, em 30 sorteios com $K = 5$, multiplicar a segunda por 1000 derrubou a acurácia média sem transformação de 91,0% para 78,2%; com padronização, ela ficou em 91,0%. Sem a multiplicação, as colunas já tinham escalas próximas e padronizar não trouxe ganho. Na amostra da Iris deste capítulo, toda em centímetros, a média de 30 divisões foi até um pouco maior sem padronizar (97,6% contra 95,6%). Padronizar é um bom ponto de partida quando as unidades diferem, não uma garantia. Também não resolve colunas irrelevantes: depois da transformação, elas passam a pesar como as outras.</p>
    <p><strong>A regra:</strong> primeiro separe treino e teste. Ajuste a transformação somente no treino e aplique a mesma, sem reajustar, ao teste e a cada registro novo. Calcular média, desvio, mínimo ou máximo com a base inteira é <strong>vazamento de dados</strong>: informação do teste entra no modelo. Um <code>Pipeline</code> com o escalonador e o KNN cumpre essa sequência no <code>fit</code> e no <code>predict</code>, inclusive dentro de cada rodada de validação cruzada.</p>
  `),
  section("sec-knn-avaliacao", "7. Avaliação e Escolha de K", `
    <p>Uma prova com as mesmas questões da lista de exercícios não mostra o que o aluno sabe fazer com uma questão nova. Com modelos é igual: o <strong>treino</strong> fornece os exemplos e o <strong>teste</strong> fica reservado para a avaliação final.</p>
    <p>A <strong>acurácia</strong> é a proporção de acertos. A <strong>matriz de confusão</strong> mostra, para cada classe real, o que foi previsto. A partir dela, olhando uma classe contra as demais:</p>
    ${formula("\\text{precisão} = \\frac{VP}{VP + FP} \\qquad \\text{recall} = \\frac{VP}{VP + FN} \\qquad F_1 = \\frac{2 \\cdot \\text{precisão} \\cdot \\text{recall}}{\\text{precisão} + \\text{recall}}")}
    ${decoding([
      "<strong>$VP$:</strong> registros da classe que foram previstos como dela.",
      "<strong>$FP$:</strong> registros de outras classes previstos como dela. <strong>$FN$:</strong> registros dela previstos como outra.",
      "<strong>$VN$:</strong> os demais, que não eram da classe e não foram previstos como ela.",
      "<strong>Acurácia e precisão</strong> não são sinônimos: a primeira olha todos os acertos; a segunda, só o que foi previsto como a classe. O capítulo de avaliação aprofunda essas medidas."
    ])}
    <p>Testar vários valores de $K$ e ficar com o de melhor nota no <em>teste</em> faz o teste participar da escolha, e a nota tende a ficar otimista. A curva de treino e teste da quinta demonstração serve para entender o comportamento. Para escolher, use um conjunto de validação ou a <strong>validação cruzada dentro do treino</strong>: o treino é dividido em <code>n_splits</code> partes; em cada rodada, uma valida e as outras ajustam escala e KNN; a média das rodadas compara as opções.</p>
    <p><code>n_neighbors</code> é o número de vizinhos; <code>n_splits</code> é o número de partes. São independentes, mas a escolha das partes influi no resultado. Na sexta demonstração, com os mesmos 90 exemplos, 3 partes escolhem $K = 9$ com voto igual; 5 ou 10 partes escolhem $K = 13$ com peso por distância. Ampliar a lista até 21 não mudou a escolha nesses dados. Pode haver empates na média, e então a busca fica com a primeira opção da grade. Depois de escolher, o modelo é reajustado no treino inteiro e avaliado no teste.</p>
    <p>No exemplo de três espécies, com 45 flores de treino (15 de cada), $K = 31$ obriga a consultar mais vizinhos do que uma espécie sozinha pode oferecer, e o desempenho cai muito nas divisões mostradas.</p>
  `),
  section("sec-knn-comparacao", "8. Comparando Algoritmos", `
    <p>Dois corredores comparados em uma única prova, em um dia só, não deixam claro quem é melhor. Para comparar algoritmos com justiça, eles precisam receber o <strong>mesmo particionamento</strong> e as <strong>mesmas variáveis</strong>. O pré-processamento pode diferir: o KNN costuma precisar de escala, e uma floresta de árvores, que compara cada atributo com um corte, não depende dela.</p>
    <p>A oitava demonstração usa a amostra Titanic do laboratório, de 29 linhas, com classe da passagem, sexo codificado em 0/1, idade e tarifa. Ela não é a base completa, e os resultados não descrevem o naufrágio. Em 40 divisões com 7 linhas de teste, o KNN ($K = 5$) ficou à frente em 15, a floresta de 100 árvores em 13 e houve 12 empates; as médias foram 67,5% e 64,6%. Na divisão 1 o KNN acerta bem mais; na 2, a floresta. Vencer em uma divisão não garante superioridade em outras, e uma base tão pequena não sustenta uma conclusão geral. A floresta usada aqui é uma implementação compacta do laboratório, com amostragem com reposição e sorteio de atributos em cada nó; os números não são os do scikit-learn.</p>
  `),
  section("sec-knn-limitacoes", "9. Aplicações e Limitações", `
    <p>O KNN é usado como ponto de partida em classificação e regressão, em recomendação por itens parecidos, no preenchimento de valores ausentes a partir de registros semelhantes e na detecção de registros isolados. É fácil de explicar: dá para mostrar quais exemplos levaram a cada resposta.</p>
    ${list([
      "<strong>Custo de prever:</strong> na busca direta, cada consulta calcula a distância a todos os exemplos. O tempo cresce com o número de exemplos e de atributos.",
      "<strong>Memória:</strong> a base de treino precisa ser mantida.",
      "<strong>Métrica e escala:</strong> o resultado depende de uma definição de proximidade que faça sentido.",
      "<strong>Ruído:</strong> rótulos errados e valores atípicos afetam principalmente $K$ pequeno.",
      "<strong>Atributos irrelevantes:</strong> entram na distância como os demais. No experimento da nona demonstração, com $K = 5$ e média de 10 sorteios, a acurácia caiu de 96,4% sem ruído para 72,8% com 32 colunas aleatórias. Com $K = 15$, caiu para 79,0%; a intensidade depende de $K$, do número de exemplos e dos dados.",
      "<strong>Alta dimensionalidade:</strong> sob certas condições, as distâncias ao ponto mais próximo e ao mais distante ficam proporcionalmente parecidas.",
      "<strong>Classes desbalanceadas:</strong> a classe muito frequente pode dominar os votos quando $K$ cresce.",
      "<strong>Valores ausentes:</strong> a distância usual não está definida com lacunas; trate-as antes, com estatísticas do treino."
    ])}
  `),
  section("sec-knn-sklearn", "10. Do Conceito ao scikit-learn", `
    <p>Os principais parâmetros de <code>KNeighborsClassifier</code> e <code>KNeighborsRegressor</code>:</p>
    <div class="overflow-x-auto">
      <table class="w-full text-sm border-collapse">
        <thead><tr class="text-left border-b border-slate-300 dark:border-slate-700"><th class="py-1 pr-3">Parâmetro</th><th class="py-1 pr-3">Controla</th><th class="py-1">Padrão e opções</th></tr></thead>
        <tbody>
          <tr><td class="py-1 pr-3"><code>n_neighbors</code></td><td class="py-1 pr-3">quantos vizinhos</td><td class="py-1">5</td></tr>
          <tr><td class="py-1 pr-3"><code>weights</code></td><td class="py-1 pr-3">influência de cada vizinho</td><td class="py-1">'uniform', 'distance' ou uma função</td></tr>
          <tr><td class="py-1 pr-3"><code>metric</code></td><td class="py-1 pr-3">medida de distância</td><td class="py-1">'minkowski'; também 'euclidean', 'manhattan' e outras</td></tr>
          <tr><td class="py-1 pr-3"><code>p</code></td><td class="py-1 pr-3">ordem da Minkowski</td><td class="py-1">2; use 1 para Manhattan</td></tr>
          <tr><td class="py-1 pr-3"><code>algorithm</code></td><td class="py-1 pr-3">como procurar os vizinhos</td><td class="py-1">'auto', 'brute', 'kd_tree', 'ball_tree'</td></tr>
          <tr><td class="py-1 pr-3"><code>leaf_size</code></td><td class="py-1 pr-3">tamanho das folhas das árvores KD e Ball</td><td class="py-1">30; afeta tempo e memória</td></tr>
          <tr><td class="py-1 pr-3"><code>n_jobs</code></td><td class="py-1 pr-3">paralelismo nas buscas que o aceitam</td><td class="py-1">None; -1 usa todos os processadores</td></tr>
        </tbody>
      </table>
    </div>
    <p><code>algorithm</code>, <code>leaf_size</code> e <code>n_jobs</code> dizem respeito à execução da busca. As árvores KD e Ball organizam os exemplos para descartar regiões sem comparar um a um; a vantagem tende a diminuir com muitos atributos. A previsão pretendida é a mesma, com a ressalva dos empates.</p>
    <p>O exemplo abaixo usa a base de vinhos incluída na biblioteca. Ele segue a sequência completa: separar, montar o pipeline, escolher no treino e abrir o teste uma vez.</p>
    ${code(`from sklearn.datasets import load_wine
from sklearn.model_selection import train_test_split, StratifiedKFold, GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import classification_report, confusion_matrix

X, y = load_wine(return_X_y=True, as_frame=True)
X_treino, X_teste, y_treino, y_teste = train_test_split(
    X, y, test_size=0.2, random_state=7, stratify=y
)

pipe = Pipeline([("escala", StandardScaler()), ("knn", KNeighborsClassifier())])
grade = {
    "knn__n_neighbors": [3, 5, 9, 15, 21],
    "knn__weights": ["uniform", "distance"],
    "knn__p": [1, 2],
}
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=7)
busca = GridSearchCV(pipe, grade, cv=cv, scoring="accuracy")
busca.fit(X_treino, y_treino)            # o teste não participa

print(busca.best_params_, busca.best_score_)
previsto = busca.predict(X_teste)        # modelo reajustado no treino inteiro
print(confusion_matrix(y_teste, previsto))
print(classification_report(y_teste, previsto))

# Quais exemplos de treino responderam pelo primeiro registro do teste?
modelo = busca.best_estimator_
registro = modelo.named_steps["escala"].transform(X_teste.iloc[[0]])
distancias, posicoes = modelo.named_steps["knn"].kneighbors(registro)
print(y_treino.iloc[posicoes[0]], distancias[0])`)}
    <p><code>predict</code> aceita várias linhas de uma vez; use um DataFrame com os mesmos nomes de colunas do treino. <code>score</code> devolve a acurácia no classificador e o $R^2$ no regressor. Para regressão, troque o último passo:</p>
    ${code(`from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

regressor = Pipeline([
    ("escala", StandardScaler()),
    ("knn", KNeighborsRegressor(n_neighbors=3, weights="distance")),
])
pecas = [[8], [12], [15], [21], [26], [30], [37], [44]]
minutos = [18, 24, 31, 38, 52, 55, 71, 80]
regressor.fit(pecas, minutos)
print(regressor.predict([[23.5]]))`)}
    <p>Para repetir a comparação com a base completa do Titanic, ela pode ser carregada com <code>seaborn.load_dataset("titanic")</code>, que na primeira vez pode precisar de internet. Remova ou trate as linhas com ausências nos atributos escolhidos e entregue exatamente a mesma divisão ao pipeline com KNN e ao <code>RandomForestClassifier</code>.</p>
  `),
  section("sec-knn-referencias", "11. Referências Bibliográficas", `
    <ul class="space-y-3 text-sm list-disc pl-5">
      <li><strong>FIX, E.; HODGES, J. L.</strong> (1951). <em>Discriminatory Analysis. Nonparametric Discrimination: Consistency Properties</em>. USAF School of Aviation Medicine.</li>
      <li><strong>COVER, T.; HART, P.</strong> (1967). <em>Nearest Neighbor Pattern Classification</em>. IEEE Transactions on Information Theory, v. 13, n. 1.</li>
      <li><strong>CASTRO, L. N. de; FERRARI, D. G.</strong> (2016). <em>Introdução à Mineração de Dados</em>. Saraiva.</li>
      <li><strong>HASTIE, T.; TIBSHIRANI, R.; FRIEDMAN, J.</strong> <em>The Elements of Statistical Learning</em>. ${link("https://hastie.su.domains/ElemStatLearn/", "Página dos autores")}</li>
      <li><strong>JAMES, G. et al.</strong> <em>An Introduction to Statistical Learning</em>. ${link("https://www.statlearning.com/", "Página do livro")}</li>
      <li><strong>BEYER, K.; GOLDSTEIN, J.; RAMAKRISHNAN, R.; SHAFT, U.</strong> (1999). <em>When Is "Nearest Neighbor" Meaningful?</em> ${link("https://link.springer.com/chapter/10.1007/3-540-49257-7_15", "Springer")}</li>
      <li><strong>PEDREGOSA, F. et al.</strong> (2011). <em>Scikit-learn: Machine Learning in Python</em>. JMLR, v. 12. ${link("https://jmlr.org/papers/v12/pedregosa11a.html", "JMLR")}</li>
      <li><strong>scikit-learn.</strong> ${link(`${DOCS}/modules/neighbors.html`, "Nearest Neighbors")}, ${link(`${DOCS}/modules/generated/sklearn.neighbors.KNeighborsClassifier.html`, "KNeighborsClassifier")}, ${link(`${DOCS}/modules/generated/sklearn.neighbors.KNeighborsRegressor.html`, "KNeighborsRegressor")}, ${link(`${DOCS}/modules/preprocessing.html`, "Pré-processamento")}, ${link(`${DOCS}/modules/generated/sklearn.pipeline.Pipeline.html`, "Pipeline")}, ${link(`${DOCS}/modules/grid_search.html`, "Busca de hiperparâmetros")} e ${link(`${DOCS}/common_pitfalls.html`, "Armadilhas comuns")}.</li>
      <li><strong>UCI Machine Learning Repository.</strong> ${link("https://archive.ics.uci.edu/dataset/53/iris", "Iris")}</li>
    </ul>
  `)
].join("\n");
