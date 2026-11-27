// Aba "Texto & Teoria" do capítulo de Árvores de Decisão.

import { termHint } from "../../../../components/GlossaryTooltip.js";

export const THEORY_HTML = `
            <section id="sec-dt-historia" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                1. Origem Epistemológica e Contexto Histórico
              </h3>
              <p>
                As <strong>Árvores de Decisão</strong> nasceram do desejo prático de transformar bases de dados tabulares em regras explícitas do tipo <em>SE–ENTÃO</em>, compreensíveis tanto por estatísticos quanto por médicos, analistas de crédito e gestores. Diferente de modelos baseados em hiperplanos contínuos ou pesos sinápticos distribuídos, a árvore mimetiza o raciocínio diagnóstico sequencial humano: fazer a pergunta mais discriminativa primeiro e restringir as perguntas seguintes de acordo com cada resposta.
              </p>
              <p>
                Um dos primeiros algoritmos automáticos de indução em árvore, muitas vezes citado como o pioneiro, é o <strong>AID (Automatic Interaction Detection)</strong>, publicado em 1963 por <strong>James N. Morgan</strong> e <strong>John A. Sonquist</strong> na Universidade de Michigan para analisar pesquisas socioeconômicas. Em 1984, os estatísticos <strong>Leo Breiman</strong>, <strong>Jerome Friedman</strong>, <strong>Richard Olshen</strong> e <strong>Charles Stone</strong> consolidaram a formulação moderna com o tratado <a href="https://openlibrary.org/works/OL18354262W/Classification_and_regression_trees" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline"><em>Classification and Regression Trees (CART)</em></a>, reunindo em um tratamento unificado as divisões binárias paralelas aos eixos, o Índice de Gini como critério de divisão e a poda por complexidade de custo.
              </p>
              <p>
                Em paralelo na comunidade de Inteligência Artificial e Aprendizado de Máquina, <strong>J. Ross Quinlan</strong> publicou em 1986 o artigo <a href="https://link.springer.com/article/10.1007/BF00116251" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline"><em>Induction of Decision Trees</em></a>, que descreve o <strong>ID3</strong>, algoritmo que vinha desenvolvendo desde o fim dos anos 1970. Em 1993 apresentou o sucessor, o <strong>C4.5</strong>. Os dois escolhem atributos com medidas baseadas na entropia da teoria da informação de <strong>Claude Shannon</strong>, de 1948 (<a href="https://archive.org/details/bstj27-3-379" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline"><em>A Mathematical Theory of Communication</em></a>).
              </p>
            </section>

            <section id="sec-dt-matematica" class="space-y-5 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                2. Fundamentação Teórica e Formulação Matemática
              </h3>
              <p>
                Imagine organizar uma triagem hospitalar em que você só pode fazer perguntas binárias como <em>"a pressão sistólica é menor ou igual a 90?"</em> ou <em>"a idade passa de 65 anos?"</em>. Se uma única pergunta separa quase todos os pacientes graves dos estáveis, ela merece ficar no topo da árvore; se ela mistura metade de cada grupo em ambos os lados, é uma pergunta pouco informativa. O ${termHint("particionamento-recursivo")} formaliza essa intuição medindo quão misturado um conjunto está antes e depois de cada corte candidato.
              </p>

              <p>
                Uma árvore de decisão tem a forma de um fluxograma, e cada parte tem um nome:
              </p>
              <ul class="space-y-1.5 list-disc pl-5">
                <li><strong>Raiz:</strong> o primeiro nó, com a primeira pergunta.</li>
                <li><strong>Nó interno (ou de decisão):</strong> testa um atributo.</li>
                <li><strong>Ramo:</strong> um resultado possível do teste.</li>
                <li><strong>Folha:</strong> um nó que não se divide e entrega a resposta, que é uma classe na classificação ou um valor na regressão.</li>
                <li><strong>Caminho da raiz até uma folha:</strong> uma regra de decisão completa.</li>
              </ul>
              <p>
                Um nó é <strong>puro</strong> quando todas as suas amostras são da mesma classe. Quanto menor a impureza, mais puro ele é. Gini e entropia costumam escolher cortes iguais ou muito parecidos. O Gini dispensa logaritmos e por isso é um pouco mais barato de calcular. Quando os dois divergem, o resultado depende dos dados, então vale comparar em validação.
              </p>
              <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
                <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                  Decodificação de Notação e Termos
                </div>
                <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">
                  <li><strong>$S$:</strong> Conjunto de amostras presentes no nó atual, com tamanho total $|S|$.</li>
                  <li><strong>$p_k = \\frac{|S_k|}{|S|}$:</strong> Proporção empírica de amostras da classe $k \\in \\{1, \\dots, K\\}$ dentro do nó $S$.</li>
                  <li><strong>$R_1(j, s), R_2(j, s)$:</strong> Regiões filhas obtidas ao dividir o atributo $x_j$ no limiar escalar $s$.</li>
                  <li><strong>$T$ e $|T|$:</strong> Árvore treinada e o número total de suas folhas terminais.</li>
                  <li><strong>$N_m$ e $Q_m(T)$:</strong> número de amostras e impureza (ou erro) da folha $m$; aparecem na fórmula da poda.</li>
                  <li><strong>$\\alpha \\ge 0$:</strong> penalidade por folha. Quanto maior, menor tende a ser a árvore escolhida.</li>
                </ul>
              </blockquote>

              <p>
                Para escolher o melhor par $(j^*, s^*)$ em cada nó, o ID3 usa a ${termHint("entropia-shannon")} e escolhe a divisão de maior ${termHint("ganho-informacao")}. O C4.5 parte do mesmo ganho, mas o divide pela informação gerada pela própria divisão (a <em>razão de ganho</em>), o que reduz a preferência por atributos com muitos valores. O ganho é:
              </p>

              <div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">
                $$H(S) = -\\sum_{k=1}^K p_k \\log_2 p_k \\qquad \\Delta H(S, j, s) = H(S) - \\left(\\frac{|R_1|}{|S|} H(R_1) + \\frac{|R_2|}{|S|} H(R_2)\\right)$$
              </div>

              <p>
                Já o algoritmo CART utiliza por padrão o ${termHint("indice-gini")}, que evita o cálculo de logaritmos e mede a probabilidade esperada de erro ao atribuir rótulos aleatoriamente segundo a distribuição do nó:
              </p>

              <div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">
                $$G(S) = 1 - \\sum_{k=1}^K p_k^2 = \\sum_{k=1}^K p_k (1 - p_k)$$
              </div>

              <p>
                Sem restrições, a árvore cresce até isolar cada ponto de treino em uma folha pura, memorizando ruído amostral. Para controlar o dilema viés-variância aplicamos ${termHint("poda-arvore")}: pré-poda (limitando <code>max_depth</code> ou <code>min_samples_split</code>) ou pós-poda por complexidade de custo, minimizando o objetivo regularizado:
              </p>

              <div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">
                $$R_{\\alpha}(T) = \\sum_{m=1}^{|T|} N_m \\, Q_m(T) + \\alpha |T|$$
              </div>
            </section>

            <section id="sec-dt-avaliacao" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                3. Avaliação: Matriz de Confusão
              </h3>
              <p>
                Pense em um alarme de incêndio. Um alarme que nunca toca acerta quase o tempo todo, porque incêndios são raros, e mesmo assim é inútil. Avaliar um classificador exige separar os tipos de acerto e de erro. A <strong>matriz de confusão</strong> faz essa contagem cruzando a classe real com a prevista, sempre em dados que a árvore não usou no treino.
              </p>
              <div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">
                $$\\text{Acurácia} = \\frac{VP + VN}{VP + VN + FP + FN} \\qquad \\text{Precisão} = \\frac{VP}{VP + FP} \\qquad \\text{Recall} = \\frac{VP}{VP + FN} \\qquad F_1 = \\frac{2 \\cdot P \\cdot R}{P + R}$$
              </div>
              <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
                <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Decodificação de Notação e Termos</div>
                <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">
                  <li><strong>$VP$ e $VN$:</strong> verdadeiros positivos e verdadeiros negativos, os acertos.</li>
                  <li><strong>$FP$:</strong> casos negativos que o modelo marcou como positivos (alarme falso).</li>
                  <li><strong>$FN$:</strong> casos positivos que o modelo deixou passar.</li>
                  <li><strong>$P$ e $R$:</strong> precisão e <em>recall</em> (sensibilidade). O $F_1$ é a média harmônica dos dois.</li>
                </ul>
              </blockquote>
              <p>
                Qual erro pesa mais depende da aplicação. Em uma triagem, deixar um caso grave passar costuma custar mais que examinar alguém saudável, o que favorece o <em>recall</em>. Quando cada alerta gera um bloqueio ou uma investigação cara, a precisão ganha importância. Se o modelo nunca prevê a classe positiva, a precisão não tem denominador; este capítulo a registra como zero.
              </p>
            </section>

            <section id="sec-dt-regressao" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                4. Árvores de Regressão
              </h3>
              <p>
                Imagine estimar o preço de um carro perguntando a idade e a quilometragem e, ao final, responder com um valor típico dos carros parecidos. A árvore de regressão faz isso: as perguntas são as mesmas, mas cada folha devolve um número. A função prevista é constante dentro de cada região, e por isso o gráfico tem forma de escada. Os cortes são escolhidos para reduzir o erro nas folhas.
              </p>
              <div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm">
                $$MSE(S) = \\frac{1}{|S|} \\sum_{i \\in S} (y_i - \\bar{y}_S)^2 \\qquad MAE(S) = \\frac{1}{|S|} \\sum_{i \\in S} |y_i - \\tilde{y}_S|$$
              </div>
              <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
                <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Decodificação de Notação e Termos</div>
                <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">
                  <li><strong>$y_i$:</strong> valor observado da amostra $i$ que está no nó $S$.</li>
                  <li><strong>$\\bar{y}_S$:</strong> média dos alvos do nó, o valor que minimiza o erro quadrático.</li>
                  <li><strong>$\\tilde{y}_S$:</strong> mediana dos alvos do nó, o valor que minimiza o erro absoluto.</li>
                </ul>
              </blockquote>
              <p>
                Como o MSE eleva cada desvio ao quadrado, um único valor muito distante pesa bastante na média e na escolha dos cortes. A mediana é menos arrastada. Isso não garante que o MAE vença sempre: árvores profundas podem isolar os outliers em folhas próprias com qualquer um dos critérios. Na demonstração, vale comparar profundidades diferentes antes de concluir.
              </p>
            </section>

            <section id="sec-dt-sklearn" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                5. Do Conceito ao scikit-learn
              </h3>
              <p>
                No scikit-learn, <code>DecisionTreeClassifier</code> e <code>DecisionTreeRegressor</code> expõem os controles que você manipulou nas demonstrações:
              </p>
              <ul class="space-y-1.5 list-disc pl-5">
                <li><code>criterion</code>: <code>"gini"</code> ou <code>"entropy"</code> na classificação; <code>"squared_error"</code> ou <code>"absolute_error"</code> na regressão.</li>
                <li><code>max_depth</code>: número máximo de níveis. Um valor pequeno gera uma árvore rasa, que pode subajustar; um valor grande permite acertar muito o treino e errar mais no teste.</li>
                <li><code>min_samples_split</code>: mínimo de amostras para um nó poder ser dividido. Valores baixos permitem muitas divisões; valores altos deixam a árvore mais simples.</li>
                <li><code>min_samples_leaf</code>: mínimo de amostras que cada folha precisa ter.</li>
                <li><code>ccp_alpha</code>: intensidade da pós-poda por complexidade de custo.</li>
                <li><code>random_state</code>: fixa a ordem em que os atributos são examinados. Quando dois cortes empatam, como no exemplo do empréstimo, é o que torna o resultado reproduzível.</li>
              </ul>
              <pre class="chapter-code"><code>from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, plot_tree
from sklearn.metrics import ConfusionMatrixDisplay, classification_report

X, y = load_iris(return_X_y=True, as_frame=True)
X_treino, X_teste, y_treino, y_teste = train_test_split(
    X, y, test_size=0.25, random_state=123, stratify=y
)

arvore = DecisionTreeClassifier(max_depth=3, random_state=123)
arvore.fit(X_treino, y_treino)
previsto = arvore.predict(X_teste)

print(classification_report(y_teste, previsto))
ConfusionMatrixDisplay.from_predictions(y_teste, previsto)
plot_tree(arvore, feature_names=list(X.columns), filled=True)</code></pre>
              <p>
                O atributo <code>feature_importances_</code> resume quanto cada variável reduziu a impureza nessa árvore. Ele descreve o modelo treinado, não uma relação de causa, e pode favorecer atributos com muitos valores distintos.
              </p>
            </section>

            <section id="sec-dt-aplicacoes" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                6. Aplicações em Mineração de Dados e Limitações
              </h3>
              <p>
                Na prática da Mineração de Dados e do KDD, árvores de decisão se destacam em domínios auditáveis — como <strong>concessão de crédito</strong> (em que pode ser necessário explicar uma recusa), <strong>triagem médica</strong> e <strong>segmentação de risco</strong> — pois permitem rastrear o caminho exato de regras até qualquer veredito.
              </p>
              <p>
                Suas duas limitações estruturais mais importantes são: (1) <strong>fronteiras estritamente ortogonais</strong> (cortes paralelos aos eixos exigem múltiplos degraus para aproximar fronteiras diagonais ou curvas) e (2) <strong>alta variância</strong> (pequenas perturbações na amostra inicial podem alterar o corte raiz e reconfigurar toda a árvore). Métodos de <em>ensemble</em> combinam várias árvores. A <strong>Floresta Aleatória</strong> ataca essa instabilidade ao combinar árvores diferentes entre si; o <strong>Gradient Boosting</strong> segue outro caminho e treina árvores em sequência, principalmente para reduzir o erro sistemático.
              </p>
            </section>

            <section id="sec-dt-referencias" class="space-y-4 scroll-mt-10">
              <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">
                7. Referências Bibliográficas Canônicas
              </h3>
              <ul class="space-y-3 text-sm list-disc pl-5">
                <li>
                  <strong>SHANNON, C. E.</strong> (1948). <em>A Mathematical Theory of Communication</em>. Bell System Technical Journal, v. 27, n. 3, p. 379–423.
                  <a href="https://archive.org/details/bstj27-3-379" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline ml-1">Internet Archive</a>
                </li>
                <li>
                  <strong>BREIMAN, L.; FRIEDMAN, J.; OLSHEN, R.; STONE, C.</strong> (1984). <em>Classification and Regression Trees</em>. Wadsworth.
                  <a href="https://openlibrary.org/works/OL18354262W/Classification_and_regression_trees" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline ml-1">Open Library</a>
                </li>
                <li>
                  <strong>QUINLAN, J. R.</strong> (1986). <em>Induction of Decision Trees</em>. Machine Learning, v. 1, p. 81–106.
                  <a href="https://link.springer.com/article/10.1007/BF00116251" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline ml-1">Springer Link</a>
                </li>
                <li>
                  <strong>HASTIE, T.; TIBSHIRANI, R.; FRIEDMAN, J.</strong> (2009). <em>The Elements of Statistical Learning</em>. 2ª ed. Springer.
                  <a href="https://hastie.su.domains/ElemStatLearn/" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline ml-1">PDF Oficial (Stanford)</a>
                </li>
              </ul>
            </section>
`;
