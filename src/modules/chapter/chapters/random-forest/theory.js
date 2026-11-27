// Aba "Texto & Teoria" do capítulo de Floresta Aleatória.

const title = text => `<h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">${text}</h3>`;

const formula = tex => `<div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm overflow-x-auto">${tex}</div>`;

const decode = items => `
  <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
    <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Decodificação de Notação e Termos:</div>
    <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">
      ${items.map(item => `<li>${item}</li>`).join("")}
    </ul>
  </blockquote>
`;

const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline">${text}</a>`;

export const THEORY_HTML = `
<section id="sec-rf-origem" class="space-y-4 scroll-mt-10">
  ${title("1. Origem e Contexto")}
  <p>
    Uma árvore de decisão é fácil de ler, mas instável: trocar algumas linhas do treino pode mudar o primeiro corte e, com ele, tudo o que vem depois. Quando cresce sem limites, ela também tende a registrar o ruído junto com o padrão. Uma saída é não depender de uma única árvore. Métodos que combinam vários modelos são chamados de <strong>ensembles</strong>.
  </p>
  <p>
    Leo Breiman propôs em 1996 o <strong>bagging</strong> (de <em>bootstrap aggregating</em>): treinar o mesmo tipo de modelo em amostras sorteadas com reposição e combinar as respostas. Outros pesquisadores exploraram o acaso na escolha dos atributos, como Tin Kam Ho, com o método dos subespaços aleatórios, e Yali Amit e Donald Geman, com a busca em um subconjunto sorteado em cada nó. No artigo <em>Random Forests</em>, de 2001, Breiman reuniu essas ideias, deu ao método uma análise em termos da força das árvores e da correlação entre elas e estudou a combinação de bagging com sorteio de atributos em cada nó.
  </p>
  <p>
    A expressão <strong>sabedoria das multidões</strong> costuma ilustrar o princípio. Um exemplo histórico é o texto <em>Vox Populi</em>, publicado por Francis Galton em 1907, que analisou palpites de um concurso de estimativa de peso de um boi e encontrou o palpite central muito próximo do peso medido. A expressão ficou popular com o livro <em>The Wisdom of Crowds</em> (2004), de James Surowiecki. É uma analogia útil, com condições que a próxima seção torna explícitas.
  </p>
</section>

<section id="sec-rf-multidao" class="space-y-5 scroll-mt-10">
  ${title("2. Quando a Média Ajuda, e Quando Não")}
  <p>
    Pense em várias pessoas estimando quantas sementes há num frasco. Uma chuta alto, outra baixo, e na média parte desses desvios se anula. Mas imagine que o vidro engrosse a imagem e leve todos a ver mais sementes do que existem: nenhuma quantidade de pessoas desfaz um erro que todas compartilham. O mesmo vale quando alguém diz um número em voz alta e os demais se ancoram nele.
  </p>
  <p>
    Na demonstração, o frasco tem 730 sementes e os palpites são sintéticos. Com 50 pessoas errando de forma independente, repetimos o sorteio 2000 vezes: na grande maioria delas a média ficou a menos de 100 sementes do valor certo, enquanto era comum mais da metade das pessoas ficar fora dessa faixa. Isso <strong>não</strong> significa que a média vença todo mundo. Ela ficou mais perto do que todos os 50 palpites em apenas 260 das 2000 repetições (13%). Quase sempre alguém acerta mais que ela, só não sabemos de antemão quem. Com um viés comum de +150, a média caiu dentro da faixa de 100 sementes em somente 99 das 2000 repetições.
  </p>
  <p>
    Há uma garantia mais modesta e sempre válida: o erro quadrático da média nunca é maior que a média dos erros quadráticos individuais. Para um modelo em que todos têm o mesmo viés, a mesma dispersão e a mesma correlação entre pares, o erro esperado da média é:
  </p>
  ${formula("$$\\mathbb{E}\\left[(\\bar{G}_n - \\theta)^2\\right] = b^2 + \\sigma^2\\left(\\rho + \\frac{1-\\rho}{n}\\right)$$")}
  ${decode([
    "<strong>$\\theta$:</strong> o valor verdadeiro (as 730 sementes).",
    "<strong>$\\bar{G}_n$:</strong> a média dos $n$ palpites.",
    "<strong>$b$:</strong> o viés comum, quanto o grupo erra sistematicamente.",
    "<strong>$\\sigma^2$:</strong> a variância do erro de cada palpite em torno de $\\theta + b$.",
    "<strong>$\\rho$:</strong> a correlação entre os erros de duas pessoas quaisquer, aqui entre 0 e 1.",
    "<strong>$\\mathbb{E}$:</strong> a média sobre muitas repetições do experimento, não o resultado de um sorteio."
  ])}
  <p>
    Aumentar $n$ só reduz a parcela $\\sigma^2 (1-\\rho)/n$. Os termos $b^2$ e $\\rho\\sigma^2$ ficam. A raiz dessa expressão é a curva do primeiro slide.
  </p>
</section>

<section id="sec-rf-algoritmo" class="space-y-5 scroll-mt-10">
  ${title("3. Como a Floresta é Construída")}
  <p>
    Imagine pedir a opinião de vários técnicos sobre uma máquina. Se todos estudaram os mesmos casos e olham os mesmos instrumentos na mesma ordem, repetirão a mesma opinião. Para que a consulta valha, cada um estuda um conjunto um pouco diferente de casos e, a cada pergunta, é obrigado a escolher entre alguns instrumentos sorteados. A floresta faz isso em quatro etapas.
  </p>
  <ol class="space-y-2 list-decimal pl-5">
    <li><strong>Bootstrap:</strong> para cada árvore, sorteiam-se linhas do treino com reposição, por padrão tantas quantas o treino tem. O treino não é repartido em blocos: uma linha pode aparecer várias vezes numa amostra, estar em muitas amostras e faltar em outras.</li>
    <li><strong>Sorteio de atributos:</strong> em <em>cada nó</em>, e não uma vez por árvore, sorteia-se um subconjunto dos atributos, e o melhor corte é procurado nele.</li>
    <li><strong>Crescimento:</strong> na formulação clássica, e nos padrões do scikit-learn, a árvore cresce sem poda, até as folhas ficarem puras ou não haver mais como dividir. Limites como <code>max_depth</code> são opcionais e mudam isso.</li>
    <li><strong>Combinação:</strong> na classificação, votação; na regressão, média.</li>
  </ol>
  <p>
    As árvores não dependem umas das outras durante o treino, o que permite construí-las em paralelo. Em termos estatísticos, os sorteios são independentes <em>dada a base de treino</em>. Como todas partem das mesmas linhas, suas previsões continuam correlacionadas.
  </p>
  <p>Para uma base com $n$ linhas, a chance de uma linha específica entrar ao menos uma vez numa amostra de tamanho $n$ é:</p>
  ${formula("$$P(\\text{entrar}) = 1 - \\left(1 - \\frac{1}{n}\\right)^{n} \\;\\xrightarrow{n \\to \\infty}\\; 1 - e^{-1} \\approx 0{,}632$$")}
  ${decode([
    "<strong>$n$:</strong> número de linhas do treino e de sorteios de cada amostra.",
    "<strong>$(1 - 1/n)^n$:</strong> chance de a linha escapar de todos os sorteios; essas são as linhas <em>out-of-bag</em> da árvore.",
    "<strong>$e$:</strong> base do logaritmo natural, cerca de 2,718."
  ])}
  <p>Cada árvore $T_m$ produz uma resposta, e a floresta as combina. No texto de 2001, cada árvore de classificação dá um voto:</p>
  ${formula("$$\\hat{y}(x) = \\arg\\max_{k} \\sum_{m=1}^{M} \\mathbf{1}\\{T_m(x) = k\\}$$")}
  <p>O <code>RandomForestClassifier</code> do scikit-learn usa uma variante: calcula a média das proporções de classes das folhas e escolhe a maior.</p>
  ${formula("$$\\hat{y}(x) = \\arg\\max_{k} \\frac{1}{M}\\sum_{m=1}^{M} \\hat{p}_{m,k}(x) \\qquad \\text{e, na regressão,} \\qquad \\hat{f}(x) = \\frac{1}{M}\\sum_{m=1}^{M} T_m(x)$$")}
  ${decode([
    "<strong>$M$:</strong> número de árvores (<code>n_estimators</code>).",
    "<strong>$T_m(x)$:</strong> resposta da árvore $m$ para a entrada $x$: uma classe ou um número.",
    "<strong>$\\mathbf{1}\\{\\cdot\\}$:</strong> vale 1 quando a condição é verdadeira e 0 quando é falsa.",
    "<strong>$\\hat{p}_{m,k}(x)$:</strong> proporção da classe $k$ na folha da árvore $m$ em que $x$ caiu.",
    "<strong>$\\arg\\max_k$:</strong> a classe $k$ com o maior valor."
  ])}
  <p>
    Se todas as folhas são puras, cada $\\hat{p}_{m,k}$ vale 0 ou 1 e as duas regras coincidem. Com folhas misturadas elas podem divergir. Em 30 bases simuladas do capítulo, cada uma com 400 casos de teste e 50 árvores, não houve nenhuma divergência com <code>min_samples_leaf=1</code>, e houve 274 em 12000 previsões com <code>min_samples_leaf=10</code>. O motor do capítulo e o scikit-learn usam a média; em empate, vence a classe de menor código.
  </p>
</section>

<section id="sec-rf-variancia" class="space-y-5 scroll-mt-10">
  ${title("4. Por que Descorrelacionar as Árvores")}
  <p>
    Voltando aos técnicos: dez cópias da mesma pessoa valem uma opinião. A diversidade importa, mas tem preço, porque um técnico impedido de usar o melhor instrumento pode, sozinho, errar mais. Um modelo simplificado, com $M$ preditores de mesma variância e correlação entre pares, mostra o balanço:
  </p>
  ${formula("$$\\operatorname{Var}\\left(\\frac{1}{M}\\sum_{m=1}^{M} T_m(x)\\right) = \\rho\\,\\sigma^2 + \\frac{1-\\rho}{M}\\,\\sigma^2$$")}
  ${decode([
    "<strong>$\\operatorname{Var}$:</strong> quanto a previsão oscila entre repetições do treino e dos sorteios.",
    "<strong>$\\sigma^2$:</strong> variância da previsão de uma árvore.",
    "<strong>$\\rho$:</strong> correlação entre as previsões de duas árvores.",
    "<strong>$M$:</strong> número de árvores. Quando $M$ cresce, resta $\\rho\\sigma^2$."
  ])}
  <p>
    A expressão é exata para a média sob essas hipóteses; para votos entre classes, serve como intuição. Ela mostra dois caminhos: mais árvores reduzem o segundo termo, e o sorteio de atributos procura reduzir $\\rho$. A média não reduz, por si, o viés das árvores. Por isso o bagging combina bem com árvores crescidas, de viés baixo e variância alta. A descrição de bagging como união de "classificadores fracos" não representa bem esse caso; combinar modelos fracos em sequência, cada um atacando os erros dos anteriores, é a ideia associada ao <em>boosting</em>.
  </p>
  <p>
    Nas bombas simuladas, em 30 sementes com 100 árvores, sortear 2 dos 6 atributos por nó deu, em média, árvores isoladas um pouco piores no teste (70,4% contra 71,5% usando todos), mais discordantes entre si (29,8% contra 26,2% dos casos) e uma floresta melhor (80,2% contra 79,0%). O sorteio venceu em 22 sementes, empatou em 4 e perdeu em 4. É um ganho frequente nesta base, não uma lei: o melhor <code>max_features</code> depende dos dados.
  </p>
  <p>
    O sorteio também muda quem aparece na raiz. Com todos os atributos, vibração e temperatura, que refletem o mesmo desgaste, monopolizam o primeiro corte. Com 2 sorteados, os outros ganham espaço, inclusive o ruído.
  </p>
</section>

<section id="sec-rf-desempenho" class="space-y-4 scroll-mt-10">
  ${title("5. O que Esperar do Desempenho")}
  <p>
    Nas bombas simuladas, com 150 linhas de treino e 8% de rótulos trocados, uma floresta de 50 árvores superou uma árvore sem limites em todas as 30 sementes, com média de 80,0% contra 72,0% no teste. Esse placar pertence a esse gerador. Nas bases de dois atributos do capítulo, sem ruído, o quadro é outro: na "regra em L", com 30 sementes e 50 árvores, a floresta venceu em 8, empatou em 15 e perdeu em 7. Com poucos atributos há pouco a sortear, e uma árvore pode bastar quando a regra é simples e os rótulos são limpos.
  </p>
  <p>
    <strong>Quantas árvores?</strong> Breiman mostrou que o erro de generalização da floresta converge para um limite quando o número de árvores cresce, de modo que acrescentar árvores não produz um sobreajuste cada vez maior. Isso não quer dizer que a curva suba a cada árvore, nem que o limite seja bom. A média das 30 bases foi de 70,4% com uma árvore da floresta, 77,8% com 10, 80,0% com 50 e 80,2% com 100; com 200, 80,1%. Em cada base separada, a curva oscila. Na prática, aumenta-se $M$ até o resultado estabilizar, usando validação ou OOB, e pesa-se o custo de tempo e memória.
  </p>
  <p>
    O sorteio também tem efeito: na base de semente 1, trocando apenas o <code>random_state</code> entre 30 valores, o acerto no teste foi de 73,0% a 80,8% com 5 árvores e de 80,8% a 82,0% com 200.
  </p>
  <p>
    <strong>Treino alto não é prova de qualidade.</strong> Com árvores sem poda, a floresta também costuma acertar quase todo o treino. Para diagnosticar sobreajuste, compare o desempenho fora do treino e a distância entre os dois. E restringir as árvores nem sempre piora: na base dos controles, com semente 1, <code>min_samples_leaf=25</code> reduziu o treino de 100% para 82% e teve teste ligeiramente maior (81,5% contra 81,0%), diferença pequena demais para eleger um vencedor.
  </p>
</section>

<section id="sec-rf-regressao" class="space-y-4 scroll-mt-10">
  ${title("6. Classificação e Regressão")}
  <p>
    As duas tarefas compartilham bootstrap, sorteio e independência das árvores. Mudam o critério dos cortes e a combinação. Pense em estimar o consumo de um prédio: em vez de eleger uma categoria, tira-se a média dos valores sugeridos. Cada árvore de regressão desenha uma escada; como os degraus caem em lugares diferentes, a média deles tende a ser menos brusca.
  </p>
  <p>
    Na senoide com ruído do capítulo, sem limite de profundidade e com ruído 0,3, a média de 50 árvores teve MSE de teste menor que o de uma árvore comum nas 30 sementes testadas (média de 0,141 contra 0,189). Sem ruído, isso ocorreu em 26 das 30. Como há um único atributo, o exemplo isola o bagging. A média das árvores não extrapola tendências: cada folha devolve uma média de alvos vistos no treino, e a previsão fica dentro do intervalo desses alvos.
  </p>
</section>

<section id="sec-rf-hiperparametros" class="space-y-4 scroll-mt-10">
  ${title("7. Hiperparâmetros e Acurácia")}
  <p>
    Pense nos hiperparâmetros como as regras combinadas antes de consultar o grupo: quantas pessoas chamar, quantas perguntas cada uma pode fazer e quantos casos precisa haver para justificar mais uma pergunta. Nada disso é aprendido pelo treino. Os padrões abaixo foram conferidos no scikit-learn 1.7.2.
  </p>
  <div class="overflow-x-auto">
    <table class="w-full text-sm text-left border-collapse">
      <thead><tr class="border-b border-slate-300 dark:border-slate-700"><th class="py-1 pr-3">Parâmetro</th><th class="py-1 pr-3">Padrão</th><th class="py-1">O que controla</th></tr></thead>
      <tbody class="align-top">
        <tr><td class="py-1 pr-3"><code>n_estimators</code></td><td class="pr-3">100</td><td>Número de árvores.</td></tr>
        <tr><td class="py-1 pr-3"><code>max_features</code></td><td class="pr-3"><code>"sqrt"</code> na classificação; <code>1.0</code> na regressão</td><td>Atributos sorteados por nó. O padrão da regressão usa todos: é bagging, sem sorteio de atributos.</td></tr>
        <tr><td class="py-1 pr-3"><code>criterion</code></td><td class="pr-3"><code>"gini"</code>; <code>"squared_error"</code></td><td>Medida dos cortes. Classificação: também <code>"entropy"</code> e <code>"log_loss"</code>. Regressão: também <code>"absolute_error"</code>, entre outros. Os nomes antigos <code>"mse"</code> e <code>"mae"</code> são recusados.</td></tr>
        <tr><td class="py-1 pr-3"><code>max_depth</code></td><td class="pr-3"><code>None</code></td><td>Número máximo de níveis de cortes da raiz até uma folha (não o número de nós).</td></tr>
        <tr><td class="py-1 pr-3"><code>min_samples_split</code></td><td class="pr-3">2</td><td>Mínimo de amostras que um nó precisa ter para poder ser dividido.</td></tr>
        <tr><td class="py-1 pr-3"><code>min_samples_leaf</code></td><td class="pr-3">1</td><td>Mínimo de amostras em cada folha: um corte só vale se os dois filhos o respeitarem.</td></tr>
        <tr><td class="py-1 pr-3"><code>bootstrap</code></td><td class="pr-3"><code>True</code></td><td>Se cada árvore recebe uma amostra com reposição.</td></tr>
        <tr><td class="py-1 pr-3"><code>random_state</code></td><td class="pr-3"><code>None</code></td><td>Semente dos sorteios. Um inteiro torna o ajuste reproduzível; não é um valor a otimizar.</td></tr>
        <tr><td class="py-1 pr-3"><code>n_jobs</code></td><td class="pr-3"><code>None</code></td><td>Tarefas em paralelo. <code>None</code> equivale a 1, salvo configuração externa do joblib; <code>-1</code> usa todos os processadores.</td></tr>
      </tbody>
    </table>
  </div>
  <p>
    Em <code>min_samples_split</code> e <code>min_samples_leaf</code>, um inteiro é uma contagem; um número fracionário é uma fração das amostras, arredondada para cima.
  </p>
  <p>
    A <strong>acurácia</strong> é a fração de previsões iguais ao rótulo verdadeiro. <code>accuracy_score(y_true, y_pred)</code> devolve por padrão um número de 0 a 1 e aceita vetores de uma dimensão tanto com duas quanto com várias classes. Matrizes aparecem no caso <em>multirrótulo</em>, em que um exemplo pode ter várias marcas ao mesmo tempo, e nele só conta como acerto a linha inteira correta. Com classes desbalanceadas, complemente com a matriz de confusão, a precisão, a sensibilidade e o F1.
  </p>
  ${formula("$$\\text{acurácia} = \\frac{1}{N}\\sum_{i=1}^{N} \\mathbf{1}\\{\\hat{y}_i = y_i\\}$$")}
  ${decode([
    "<strong>$N$:</strong> número de exemplos avaliados.",
    "<strong>$y_i$ e $\\hat{y}_i$:</strong> classe verdadeira e classe prevista do exemplo $i$.",
    "<strong>$\\mathbf{1}\\{\\cdot\\}$:</strong> conta 1 para cada acerto."
  ])}
</section>

<section id="sec-rf-complemento" class="space-y-4 scroll-mt-10">
  ${title("8. Complemento: OOB e Importância (Além do Material)")}
  <p>
    <strong>Out-of-bag.</strong> É como avaliar cada aluno somente com corretores que nunca viram a prova dele. Para cada linha do treino, combinam-se apenas as árvores cuja amostra não a incluiu; o acerto dessas previsões é a estimativa OOB. Cada linha é julgada por uma parte da floresta, cerca de 37% das árvores em média, por isso a estimativa com poucas árvores é instável, tende a ser pessimista e pode deixar linhas sem voto. Nas 30 bases simuladas, com 200 árvores, a diferença absoluta entre OOB e teste foi de 2,8 pontos percentuais em média e chegou a 11,2 numa delas. O OOB não substitui um teste que respeite o uso real, e dados com grupos ou ordem temporal pedem divisões apropriadas. Se muitas configurações forem comparadas pelo OOB, a melhor nota também fica otimista.
  </p>
  <p>
    <strong>Importância por impureza.</strong> <code>feature_importances_</code> soma, em cada árvore, a redução de impureza obtida com cada atributo, ponderada pelo número de amostras do nó, e depois combina as árvores. É barata, mas vem do treino e pode favorecer atributos com muitos valores distintos. Na base das bombas, um número de série sem relação com a falha recebeu parcela parecida com a da pressão, que participa da regra.
  </p>
  <p>
    <strong>Importância por permutação.</strong> Embaralha-se uma coluna em dados não usados no treino e mede-se a queda de desempenho. Nas mesmas bases, o número de série ficou perto de zero. O método também tem limites: com atributos correlacionados, embaralhar um deles pode causar pouca queda porque o outro compensa, e linhas embaralhadas podem formar combinações irreais. Nenhuma das duas medidas demonstra causa.
  </p>
</section>

<section id="sec-rf-vantagens" class="space-y-4 scroll-mt-10">
  ${title("9. Vantagens, Ressalvas e Aplicações")}
  <p>
    Florestas são usadas em dados em formato de tabela, como análise de risco de crédito, triagem de falhas em equipamentos, previsão de cancelamento de clientes e estimativas de valores. As vantagens citadas com frequência merecem ser lidas junto das condições:
  </p>
  <ul class="space-y-2 list-disc pl-5">
    <li><strong>Boa precisão:</strong> costuma superar uma árvore isolada e é um bom ponto de comparação, mas não vence sempre, nem todos os outros algoritmos.</li>
    <li><strong>Menos sobreajuste que uma árvore única:</strong> a combinação reduz a variância. Não impede que a floresta aprenda ruído, vazamento ou padrões que mudam depois.</li>
    <li><strong>Robustez a valores extremos:</strong> um valor extremo numa entrada afeta pouco um corte, que depende da ordem dos valores; e cada amostra bootstrap deixa uma dada linha de fora com chance próxima de 37%. Ainda assim, a maioria das árvores a vê, e alvos extremos puxam a média das folhas na regressão. Não é imunidade.</li>
    <li><strong>Aproveitamento de mais atributos:</strong> o sorteio por nó dá chance a variáveis que ficariam à sombra de uma muito forte. Isso não garante que todas sejam usadas, nem que as usadas sejam úteis.</li>
    <li><strong>Pouca preparação de escala:</strong> como os cortes dependem da ordem dos valores, padronizar atributos numéricos em geral não é necessário.</li>
  </ul>
  <p>
    Entre os custos estão o tempo e a memória para guardar muitas árvores, a explicação mais difícil e probabilidades que não vêm necessariamente calibradas. Uma árvore pequena mostra o caminho completo de uma decisão; numa floresta, a decisão é a combinação de muitos caminhos. Mostrar <code>estimators_[0]</code> ajuda a entender os componentes, mas não explica o resultado do grupo. E uma árvore enorme, sem poda, também não é fácil de explicar.
  </p>
</section>

<section id="sec-rf-sklearn" class="space-y-4 scroll-mt-10">
  ${title("10. Do Conceito ao scikit-learn")}
  <p>
    O exemplo usa a tabela de passageiros do Titanic distribuída pelo seaborn, com 891 linhas, que cobrem apenas parte das pessoas a bordo. Manter só as linhas com os quatro atributos escolhidos deixa 714. A função <code>load_dataset</code> baixa o arquivo na primeira execução. Não use a coluna <code>alive</code> como entrada: ela repete o alvo.
  </p>
  <pre class="chapter-code"><code>import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.tree import plot_tree

passageiros = sns.load_dataset("titanic")
passageiros["female"] = passageiros["sex"].map({"male": 0, "female": 1})
entradas = ["pclass", "female", "age", "fare"]
dados = passageiros.dropna(subset=entradas)

X = dados[entradas].to_numpy()
y = dados["survived"].to_numpy()
X_treino, X_teste, y_treino, y_teste = train_test_split(
    X, y, test_size=0.25, random_state=123
)

floresta = RandomForestClassifier(
    n_estimators=50, max_depth=10, random_state=42,
    oob_score=True, n_jobs=-1,
)
floresta.fit(X_treino, y_treino)

for nome, entradas_x, alvo in [("treino", X_treino, y_treino),
                               ("teste", X_teste, y_teste)]:
    print(nome, accuracy_score(alvo, floresta.predict(entradas_x)))
print("OOB", floresta.oob_score_)

plt.figure(figsize=(14, 7))
plot_tree(floresta.estimators_[0], feature_names=entradas,
          class_names=["não sobreviveu", "sobreviveu"],
          filled=True, max_depth=2, fontsize=9)
plt.show()</code></pre>
  <p>
    A página não executa Python, e os resultados dependem da versão das bibliotecas: rode e interprete. Na regressão, a interface é parecida. Note que, para sortear atributos nos nós, é preciso pedir.
  </p>
  <pre class="chapter-code"><code>from sklearn.datasets import make_friedman1
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

X, y = make_friedman1(n_samples=400, noise=1.0, random_state=5)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, random_state=5)

regressor = RandomForestRegressor(
    n_estimators=200, criterion="squared_error",
    max_features="sqrt",   # o padrão, 1.0, usa todos em cada nó
    min_samples_leaf=3, random_state=5,
)
regressor.fit(X_tr, y_tr)
print(mean_absolute_error(y_te, regressor.predict(X_te)))</code></pre>
  <p>
    Para três classes, a base de íris completa tem 150 flores, 50 de cada espécie, com quatro medidas em centímetros: comprimento e largura da sépala e da pétala. Em <code>load_iris</code>, os códigos são <strong>0 setosa, 1 versicolor e 2 virginica</strong>; confira sempre em <code>target_names</code>. O laboratório deste capítulo usa uma amostra de 60 dessas flores, então seus números não valem para a base completa.
  </p>
  <p>
    O motor em JavaScript das demonstrações implementa as mesmas ideias, mas usa outro gerador de números aleatórios: não espere os mesmos valores do scikit-learn.
  </p>
</section>

<section id="sec-rf-referencias" class="space-y-4 scroll-mt-10">
  ${title("11. Referências")}
  <ul class="space-y-3 text-sm list-disc pl-5">
    <li><strong>BREIMAN, L.</strong> (2001). <em>Random Forests</em>. Machine Learning, v. 45, p. 5–32. ${link("https://doi.org/10.1023/A:1010933404324", "DOI")} · ${link("https://www.stat.berkeley.edu/~breiman/randomforest2001.pdf", "versão do autor (PDF)")}</li>
    <li><strong>BREIMAN, L.</strong> (1996). <em>Bagging Predictors</em>. Machine Learning, v. 24, p. 123–140. ${link("https://link.springer.com/article/10.1007/BF00058655", "Springer")}</li>
    <li><strong>GALTON, F.</strong> (1907). <em>Vox Populi</em>. Nature, v. 75, p. 450–451. ${link("https://www.nature.com/articles/075450a0", "Nature")}</li>
    <li><strong>HASTIE, T.; TIBSHIRANI, R.; FRIEDMAN, J.</strong> (2009). <em>The Elements of Statistical Learning</em>. 2ª ed. Springer (capítulo 15). ${link("https://hastie.su.domains/ElemStatLearn/", "página dos autores")}</li>
    <li><strong>scikit-learn.</strong> ${link("https://scikit-learn.org/stable/modules/ensemble.html", "Guia de métodos ensemble")}, ${link("https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html", "RandomForestClassifier")}, ${link("https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestRegressor.html", "RandomForestRegressor")}, ${link("https://scikit-learn.org/stable/modules/generated/sklearn.metrics.accuracy_score.html", "accuracy_score")}, ${link("https://scikit-learn.org/stable/modules/generated/sklearn.tree.plot_tree.html", "plot_tree")}, ${link("https://scikit-learn.org/stable/modules/permutation_importance.html", "importância por permutação")} e ${link("https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_iris.html", "load_iris")}.</li>
  </ul>
</section>
`;
