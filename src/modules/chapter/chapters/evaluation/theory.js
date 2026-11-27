// Aba "Texto & Teoria" do capítulo de Avaliação de Modelos.
// Os números citados são conferidos em tests/evaluation.node.test.js.

const section = (id, title, body) => `
  <section id="${id}" class="space-y-4 scroll-mt-10">
    <h3 class="text-xl font-bold text-slate-900 dark:text-white font-sans pb-1 border-b border-slate-200 dark:border-slate-800">${title}</h3>
    ${body}
  </section>
`;

const formula = tex => `<div class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center font-mono text-sm overflow-x-auto">$$${tex}$$</div>`;

const notation = items => `
  <blockquote class="p-4 rounded-lg bg-slate-100/70 dark:bg-slate-900 border-l-4 border-indigo-500 text-sm space-y-2.5 not-italic">
    <div class="font-sans font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Decodificação de Notação e Termos</div>
    <ul class="space-y-1.5 text-slate-600 dark:text-slate-300 text-sm">${items.map(item => `<li>${item}</li>`).join("")}</ul>
  </blockquote>
`;

const list = items => `<ul class="list-disc pl-5 space-y-1.5">${items.map(item => `<li>${item}</li>`).join("")}</ul>`;

const table = (head, rows) => `
  <div class="overflow-x-auto">
    <table class="w-full text-sm border-collapse">
      <thead><tr>${head.map(h => `<th class="text-left px-2 py-1.5 border-b border-slate-300 dark:border-slate-700">${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(row => `<tr>${row.map(c => `<td class="px-2 py-1.5 border-b border-slate-200 dark:border-slate-800">${c}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>
  </div>
`;

const link = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline">${label}</a>`;

const code = source => `<pre class="chapter-code"><code>${source}</code></pre>`;

export const THEORY_HTML = [
  section("sec-eval-historia", "1. Origem e Contexto", `
    <p>Duas perguntas acompanham qualquer modelo: como ajustá-lo aos dados que temos e quanto confiar nele fora desses dados. Para a primeira, o <strong>método dos mínimos quadrados</strong> foi publicado por Adrien-Marie Legendre em 1805, em um trabalho sobre órbitas de cometas, e tratado por Carl Friedrich Gauss em 1809, também no contexto da astronomia: havia mais observações, todas com algum erro de medida, do que incógnitas. A palavra <em>regressão</em> vem dos estudos de Francis Galton, na década de 1880, sobre a altura de pais e filhos: filhos de pais muito altos tendiam a ser altos, porém mais próximos da média.</p>
    <p>Para a segunda pergunta, a dificuldade é que o desempenho medido nos próprios dados do ajuste costuma ser otimista, porque o modelo pode ter aprendido particularidades daquelas linhas. Reservar dados e a <strong>validação cruzada</strong> respondem a isso. O artigo de M. Stone, de 1974, é uma referência clássica sobre usar validação cruzada tanto para escolher quanto para avaliar previsões, e sobre a necessidade de separar essas duas funções.</p>
  `),

  section("sec-eval-aprendizagem", "2. Aprendizagem Supervisionada e Não Supervisionada", `
    <p><strong>Aprendizado de máquina</strong> constrói, a partir de dados históricos, um modelo que generaliza decisões para casos novos. Pense em uma escola com a ficha de ex-alunos. Cada ficha é uma <strong>instância</strong>, ou observação: uma linha da tabela. Horas de estudo e faltas são <strong>atributos</strong> (<em>features</em>, dimensões, variáveis independentes ou explicativas): colunas usadas para prever. A nota final, quando é o que se quer prever, é o <strong>alvo</strong> (variável resposta ou dependente, <em>target</em>; em classificação, classe ou <em>label</em>). Uma coluna não é alvo por natureza: quem define é o objetivo.</p>
    <p>Na <strong>aprendizagem supervisionada</strong>, cada exemplo de treino traz a entrada e a resposta esperada (<em>dados rotulados</em>). O algoritmo ajusta uma função que liga os atributos à resposta e a aplica a entradas novas. Se a resposta é uma categoria, o problema é de <strong>classificação</strong>; se é um número que mede uma quantidade, de <strong>regressão</strong>.</p>
    <p>Na <strong>aprendizagem não supervisionada</strong> não há resposta esperada. O algoritmo procura estrutura, apoiado em medidas de similaridade ou em padrões de coocorrência: <strong>agrupamento</strong> (o K-means divide os dados em $k$ grupos, cada um representado por um centroide, a média dos seus pontos), <strong>regras de associação</strong>, <strong>redução de dimensionalidade</strong> e várias formas de <strong>detecção de anomalias</strong>. Há ainda outros tipos de aprendizagem, como a por reforço, que ficam fora deste capítulo. Anomalias também podem ser tratadas com rótulos, quando existem exemplos suficientes.</p>
    <p>Algoritmos podem, portanto, ser organizados por dois critérios: o <strong>tipo de aprendizagem</strong> e a <strong>categoria do problema</strong>.</p>
    ${table(["Algoritmo", "Problema típico", "Tipo", "Ideia em uma frase"], [
      ["Regressão linear", "Regressão", "Supervisionada", "Soma ponderada dos atributos."],
      ["Árvore de regressão", "Regressão", "Supervisionada", "Perguntas em sequência; a folha devolve um número."],
      ["Regressão logística", "Classificação", "Supervisionada", "Apesar do nome, estima a probabilidade de uma classe."],
      ["Naive Bayes", "Classificação", "Supervisionada", "Teorema de Bayes supondo atributos independentes dada a classe."],
      ["Árvore de decisão", "Classificação", "Supervisionada", "Nós fazem perguntas sobre atributos, ramos são as respostas e folhas dão a classe."],
      ["KNN", "Classificação e regressão", "Supervisionada", "Consulta os $k$ exemplos de treino mais próximos: voto ou média."],
      ["Floresta aleatória", "Classificação e regressão", "Supervisionada", "Combina muitas árvores diferentes entre si."],
      ["Máquinas de vetores de suporte (SVM)", "Classificação e regressão", "Supervisionada", "Busca uma fronteira ou função com margem."],
      ["Redes neurais", "Classificação e regressão", "Usadas aqui como supervisionadas", "Camadas de somas ponderadas e funções não lineares. Também há usos sem rótulos."],
      ["K-means e DBSCAN", "Agrupamento", "Não supervisionada", "Grupos por proximidade a centroides ou por densidade."],
      ["PCA", "Redução de dimensionalidade", "Não supervisionada", "Novos eixos que concentram a variância."],
      ["Regras de associação", "Padrões em transações", "Não supervisionada", "Itens que aparecem juntos."]
    ])}
    <p>Árvores, KNN, floresta aleatória e K-means têm detalhes próprios em seus capítulos. Aqui o interesse é medir o que qualquer modelo entrega.</p>
  `),

  section("sec-eval-regressao-linear", "3. Regressão Linear Simples", `
    <p>A <strong>regressão linear simples</strong> estuda a relação entre uma variável resposta $y$ e uma única variável explicativa $x$, supondo que a tendência é uma reta. Imagine estimar a nota de um aluno pelas horas que ele estuda: cada hora a mais acrescenta, em média, a mesma quantidade de pontos. Treinar é escolher essa quantidade e o ponto de partida.</p>
    ${formula("\\hat{y} = W x + B \\qquad r_i = y_i - \\hat{y}_i \\qquad \\operatorname{MSE}(W,B) = \\frac{1}{n}\\sum_{i=1}^{n} r_i^2")}
    <p>O critério de <strong>mínimos quadrados</strong> escolhe $W$ e $B$ que minimizam o MSE nos dados de ajuste. No caso de uma variável, há solução direta:</p>
    ${formula("W^* = \\frac{\\sum_i (x_i-\\bar{x})(y_i-\\bar{y})}{\\sum_i (x_i-\\bar{x})^2} \\qquad B^* = \\bar{y} - W^* \\bar{x}")}
    ${notation([
      "<strong>$x_i, y_i$:</strong> atributo e resposta da instância $i$; $n$ é o número de instâncias.",
      "<strong>$\\hat{y}_i$:</strong> previsão do modelo; o acento marca um valor estimado.",
      "<strong>$W$ (<em>weight</em>, peso):</strong> quanto a previsão muda quando $x$ aumenta uma unidade.",
      "<strong>$B$ (<em>bias</em>, viés ou intercepto):</strong> previsão quando $x = 0$. Aqui \"viés\" é o nome do parâmetro, não um julgamento sobre o modelo.",
      "<strong>$\\bar{x}, \\bar{y}$:</strong> médias; <strong>$W^*, B^*$:</strong> valores que minimizam o MSE; <strong>$r_i$:</strong> resíduo."
    ])}
    <p><strong>Conta à mão.</strong> Com os pontos (1; 3), (2; 5) e (3; 6), temos $\\bar{x} = 2$ e $\\bar{y} = 14/3$. O numerador de $W^*$ vale 3 e o denominador vale 2; logo $W^* = 1{,}5$ e $B^* = 14/3 - 3 \\approx 1{,}67$.</p>
    <p>Nos 16 alunos fictícios da demonstração, os mínimos quadrados dão $W \\approx 0{,}85$ e $B \\approx 2{,}23$, com MSE de cerca de 0,216 e R² de 0,936. Esse R² foi medido nos próprios dados do ajuste: ele descreve o ajuste, não o desempenho em alunos novos. Com mais atributos (horas e faltas, por exemplo), a mesma ideia usa um peso por atributo, $\\hat{y} = B + W_1x_1 + \\dots + W_px_p$.</p>
    <p><strong>Cuidados.</strong> A reta só representa bem relações aproximadamente lineares; olhe o gráfico de dispersão e os resíduos. Prever fora da faixa observada de $x$ (extrapolar) é arriscado, e uma nota, por exemplo, não pode passar de 10, algo que a reta não sabe. Pontos extremos podem inclinar a reta, porque os erros entram ao quadrado. E um $W$ positivo não prova que estudar mais <em>causa</em> a nota maior: outros fatores podem acompanhar as horas de estudo.</p>
  `),

  section("sec-eval-etapas", "4. Etapas de Construção de um Modelo", `
    <p>Os dados raramente chegam prontos. Um roteiro usual, com idas e voltas, é o seguinte.</p>
    <ol class="list-decimal pl-5 space-y-1.5">
      <li><strong>Divisão em treino e teste.</strong> O treino ensina a relação entre atributos e resposta; o teste mede o quanto o que foi aprendido funciona em linhas não usadas. Quando as linhas são independentes, embaralha-se antes de cortar. A <strong>divisão estratificada</strong> mantém a proporção das classes.</li>
      <li><strong>Pré-processamento.</strong> Limpeza, <em>feature selection</em> (escolher atributos relevantes), <em>feature engineering</em> (criar atributos a partir dos existentes), escala (a <em>normalização</em> costuma levar a um intervalo como 0 a 1; a <em>padronização</em>, a média 0 e desvio 1) e redução de dimensionalidade, útil quando muitas colunas atrapalham a generalização. Escala importa muito para métodos de distância, como o KNN, e pouco para árvores.</li>
      <li><strong>Aprendizagem.</strong> O algoritmo constrói o modelo; a validação cruzada estima como cada alternativa se comporta.</li>
      <li><strong>Métricas de desempenho.</strong> Escolhidas conforme a tarefa e o custo dos erros. A acurácia é só um exemplo.</li>
      <li><strong>Otimização de hiperparâmetros.</strong> Procura a combinação de configurações com melhor nota de validação.</li>
      <li><strong>Avaliação do modelo.</strong> Previsões no teste, comparadas às respostas esperadas.</li>
      <li><strong>Predição.</strong> Se o resultado servir ao propósito, o modelo recebe dados novos e deve continuar sendo acompanhado.</li>
    </ol>
    <p>A divisão aparece antes das transformações por uma razão: uma média, uma escala ou uma lista de atributos calculada com a base inteira carrega informação do teste para o treino. Isso é <strong>vazamento de dados</strong>. Correções que não aprendem nada com os outros valores, como padronizar a grafia de uma categoria, podem ser feitas antes.</p>
    <p>Também vaza informação um atributo que só existe depois da resposta. Na previsão do tempo total de uma entrega, usar o tempo de preparo medido depois seria colar: ele não está disponível quando o pedido é feito.</p>
  `),

  section("sec-eval-classificacao", "5. Métricas de Classificação", `
    <p>Pense em uma inspeção de peças em que 2 de cada 100 têm defeito. Um "inspetor" que aprova tudo acerta 98% das vezes e não encontra defeito algum. Contar apenas acertos esconde <em>quais</em> erros acontecem. A <strong>matriz de confusão</strong> cruza a classe real com a prevista. É preciso declarar qual é a classe <strong>positiva</strong>, em geral a que se quer detectar.</p>
    ${table(["", "Previsto: positivo", "Previsto: negativo"], [
      ["<strong>Real: positivo</strong>", "VP: acerto", "FN: caso que passou sem alerta"],
      ["<strong>Real: negativo</strong>", "FP: alarme falso", "VN: acerto"]
    ])}
    <p>Há bibliotecas e livros que trocam a ordem das linhas ou das colunas. O scikit-learn, com rótulos 0 e 1, devolve [[VN, FP], [FN, VP]]. Leia os rótulos antes dos números.</p>
    ${formula("\\text{Acurácia} = \\frac{VP+VN}{VP+VN+FP+FN} \\qquad P = \\frac{VP}{VP+FP} \\qquad R = \\frac{VP}{VP+FN} \\qquad F_1 = \\frac{2PR}{P+R}")}
    ${notation([
      "<strong>VP, VN, FP, FN:</strong> verdadeiros positivos, verdadeiros negativos, falsos positivos e falsos negativos.",
      "<strong>$P$ (precisão):</strong> entre os alertas, a fração que era de fato positiva.",
      "<strong>$R$ (recall, revocação ou sensibilidade):</strong> entre os positivos reais, a fração encontrada.",
      "<strong>$F_1$:</strong> média harmônica de $P$ e $R$; fica baixa se qualquer uma das duas for baixa. Ela não usa VN.",
      "Quando um denominador é zero (por exemplo, nenhum alerta), a demonstração define a métrica como 0 e avisa."
    ])}
    <p><strong>Acurácia não é precisão.</strong> No uso cotidiano as palavras se confundem; aqui, a acurácia olha todas as previsões, e a precisão olha só os alertas da classe positiva. Em problemas com várias classes, precisão, recall e F1 são calculados por classe (cada uma contra as demais) e podem ser resumidos pela média simples entre classes (<em>macro</em>) ou ponderada pelo número de exemplos (<em>weighted</em>).</p>
    <h4 class="text-base font-bold text-slate-900 dark:text-white">O limiar de decisão</h4>
    <p>Muitos classificadores produzem uma pontuação e só depois uma classe. O limiar converte uma na outra. Ao <em>subir</em> o limiar, há menos alertas: o recall nunca aumenta, os falsos positivos nunca aumentam e a precisão <em>costuma</em> subir, mas pode cair em alguns trechos, quando saem mais acertos que alarmes falsos. Nas 1000 peças com 10% de defeituosas, o limiar 0,50 dá VP 91, FP 74, FN 9 e VN 826 (precisão 55,2%, recall 91,0%, acurácia 91,7%). O limiar 0,80 dá VP 45, FP 5, FN 55 e VN 895: a precisão vai a 90,0% e a acurácia a 94,0%, enquanto o recall cai a 45,0%. A acurácia maior veio junto de metade dos defeitos escapando.</p>
    <p>Com 2% de defeituosas e limiar 0,50, a acurácia é 91,7%, <em>abaixo</em> dos 98,0% de nunca alertar, e a precisão é 18,8%: a maioria dos alertas é falsa, porque há muito mais peças boas para gerar alarmes. Isso não significa que nunca alertar seja melhor: depende do <strong>custo</strong> de cada erro. A demonstração soma custos e procura o limiar mais barato; quando o FN custa mais, ele desce, e quando o FP custa mais, sobe. Na prática, o limiar é uma escolha como outra qualquer e deve ser feita em dados de validação.</p>
  `),

  section("sec-eval-curvas", "6. Complemento Além do Material: Curvas ROC e Precisão-Recall", `
    <p>Este complemento não faz parte do material do curso. A <strong>curva ROC</strong> mostra, para todos os limiares, o recall contra a <strong>taxa de falsos positivos</strong>. A área sob ela (<strong>AUC</strong>) equivale à probabilidade de um positivo sorteado receber pontuação maior que um negativo sorteado, contando empates pela metade. Ordenar ao acaso leva a uma AUC em torno de 0,5; separar perfeitamente, a 1.</p>
    ${formula("\\text{TFP} = \\frac{FP}{FP+VN} \\qquad \\text{AUC} = P(s^+ > s^-) + \\tfrac{1}{2}P(s^+ = s^-)")}
    ${notation([
      "<strong>TFP:</strong> taxa de falsos positivos, a fração dos negativos reais que recebeu alerta.",
      "<strong>$s^+, s^-$:</strong> pontuações de um positivo e de um negativo sorteados ao acaso."
    ])}
    <p>Como recall e TFP são calculados cada um dentro de uma classe real, mudar apenas a proporção das classes não muda a curva ROC esperada. A precisão mistura as duas classes e muda. Nas três bases da demonstração (50%, 10% e 2% de positivos), a AUC fica em 0,958, 0,969 e 0,980, diferenças de amostragem (a base de 2% tem só 20 positivos). Já a <strong>precisão média</strong> (resumo da curva precisão-recall) cai de 0,955 para 0,813 e 0,556. Com positivos raros, olhe também a curva precisão-recall. Nenhuma das duas áreas escolhe o limiar por você.</p>
  `),

  section("sec-eval-regressao", "7. Métricas de Regressão e Estimativas Simples", `
    <p>Se um aplicativo promete uma entrega em 40 minutos e ela leva 46, o erro é de 6 minutos. As métricas de regressão resumem muitos desses erros.</p>
    ${formula("\\text{MAE} = \\frac{1}{n}\\sum_i |y_i-\\hat{y}_i| \\qquad \\text{RMSE} = \\sqrt{\\frac{1}{n}\\sum_i (y_i-\\hat{y}_i)^2} \\qquad R^2 = 1 - \\frac{\\sum_i (y_i-\\hat{y}_i)^2}{\\sum_i (y_i-\\bar{y})^2}")}
    ${notation([
      "<strong>$y_i, \\hat{y}_i$:</strong> valor real e previsto; <strong>$n$:</strong> número de casos avaliados.",
      "<strong>MAE</strong> (erro absoluto médio): na unidade do alvo. O MSE fica na unidade ao quadrado.",
      "<strong>RMSE:</strong> raiz do MSE, de volta à unidade do alvo. Nunca é menor que o MAE; a distância entre os dois cresce quando os tamanhos dos erros são desiguais.",
      "<strong>$\\bar{y}$:</strong> média das respostas <em>do conjunto avaliado</em>."
    ])}
    <p>R² não tem unidade. Ele vale 1 quando não há erro, 0 quando o erro quadrático iguala o de prever $\\bar{y}$ e é <strong>negativo</strong> quando é maior; portanto, apesar do símbolo, não é o quadrado de um número nem fica limitado a valores positivos fora do ajuste. Ele também não é "percentual de acerto". Como $\\bar{y}$ do teste não é conhecida de antemão, prever a <em>média do treino</em> costuma dar R² um pouco abaixo de 0 no teste.</p>
    <p>Um número de erro só ganha sentido em comparação. Uma <strong>estimativa simples</strong> (<em>baseline</em>) é o que se faria sem treinar um modelo elaborado: a média ou a mediana do treino, ou uma regra do domínio. Quando falta uma parcela de um total, por exemplo, uma regra é somar as partes conhecidas a um valor típico da parcela ausente. Esse valor típico (como a <strong>mediana</strong>, pouco sensível a extremos) é calculado <strong>só no treino</strong> e depois aplicado ao teste. Um fato útil: entre as previsões constantes, a média minimiza o MSE nos dados em que é calculada, e a mediana minimiza o MAE.</p>
    <p>Na demonstração das entregas (treino nos meses 1 a 9, teste nos meses 10 a 12):</p>
    ${table(["Quem prevê", "MAE (min)", "RMSE (min)", "R²"], [
      ["Média do treino", "9,71", "11,52", "−0,034"],
      ["Rota + preparo mediano", "4,70", "5,91", "0,727"],
      ["Reta sobre a rota", "4,63", "5,82", "0,736"],
      ["Árvore (rota e itens)", "3,62", "4,60", "0,835"],
      ["Linear (rota e itens)", "2,97", "3,83", "0,886"]
    ])}
    <p>A reta sobre a rota quase empata com a regra de uma linha (e, em outras amostras sorteadas pelo mesmo processo, a ordem entre elas se inverte). O ganho vem de usar o número de itens. A regressão linear vence aqui porque os dados foram <em>gerados</em> de forma quase linear; isso não a torna melhor que árvores em geral. Quando uma única entrega ganha 60 minutos de atraso, o MAE do modelo linear vai de 2,97 para 3,97 (uma entrega em 60 soma cerca de 1 minuto à média), o RMSE vai de 3,83 para 8,73 e o R² de 0,886 para 0,548. O RMSE não está "errado": ele reflete que erros grandes pesam mais. Use-o quando um erro de 60 for muito pior que sessenta erros de 1; use o MAE quando o custo crescer na proporção do erro. Antes de remover um caso extremo, descubra se é falha de registro ou algo que voltará a ocorrer.</p>
  `),

  section("sec-eval-arvore-viagens", "8. Árvore de Regressão em um Problema de Viagens", `
    <p>Um órgão quer entender e prever gastos com viagens a serviço. Antes de modelar, vale formular perguntas descritivas (quanto gasta cada órgão? e cada destino? quantas viagens há por mês?), conferir dimensões, tipos e ausentes, converter datas e valores, e criar colunas como o mês. Categorias como destino viram colunas 0/1 (<em>one-hot</em>) nas bibliotecas que exigem números. Há dados abertos reais desse tipo no Portal da Transparência do Governo Federal; <strong>a demonstração usa dados inventados</strong>, e suas conclusões não valem para gastos reais.</p>
    <p>Uma <strong>árvore de regressão</strong> faz perguntas em sequência e devolve, em cada folha, um número: no critério de erro quadrático, a média das respostas de treino que chegaram ali. <code>max_depth</code> limita quantas perguntas se encadeiam e <code>min_samples_leaf</code> exige um mínimo de linhas por folha. A avaliação usa MAE e R².</p>
    <p>Com 480 viagens de treino e 120 de teste, destino, órgão e mês, <code>max_depth = 5</code> e <code>min_samples_leaf = 10</code>, o MAE de teste fica em cerca de 287 reais (R² 0,681), contra 677 reais ao prever sempre a média do treino. Três experimentos:</p>
    ${list([
      "<strong>Hiperparâmetros.</strong> Com profundidade 15 e folhas de 1 linha, o MAE de treino cai para cerca de 159 reais, e o de teste é 317: parte do ganho no treino era memorização. Nesta base, aumentar a profundidade melhora o treino, mas o teste não acompanha indefinidamente.",
      "<strong>Retirar colunas.</strong> Sem o destino, o MAE sobe para cerca de 599 reais. Sem o órgão, vai a 276: não fez falta. Isso é esperado, pois no gerador o órgão não altera o preço; ele só muda quais destinos são frequentes. Em outras amostras do mesmo gerador, retirar o órgão não piorou o teste na maioria delas, mas houve exceções.",
      "<strong>Criar uma coluna.</strong> Com o indicador de alta temporada (janeiro, julho e dezembro), o MAE cai para cerca de 263 reais (R² 0,764). Isolar três meses usando só o número do mês exige vários cortes; o indicador faz isso com um. O efeito apareceu em todas as 30 amostras testadas com profundidade 5, e é esperado porque essa regra está no gerador. Em dados reais, uma coluna criada é uma hipótese a testar."
    ])}
    <p>A <strong>importância</strong> de uma coluna soma o quanto os cortes feitos com ela reduziram o erro quadrático no treino. Ela depende das outras colunas presentes, pode favorecer colunas com muitos pontos de corte possíveis e não indica causa. Há ainda um limite do próprio problema: as compras de última hora do gerador não aparecem em coluna alguma, e nenhum ajuste de hiperparâmetros as prevê.</p>
    <p>Dois alertas valem para dados reais. Se o objetivo for prever <em>viagens futuras</em>, separe pelo tempo, não por sorteio (seção 11). E, se todos os registros forem de um único ano, a coluna de ano não varia e nada informa, além de um modelo assim não ter visto como o próximo ano difere.</p>
  `),

  section("sec-eval-validacao", "9. Treino, Validação, Teste e Validação Cruzada", `
    <p>Pense em um estudante: os exercícios resolvidos são o <strong>treino</strong>; os simulados, usados para decidir como estudar, são a <strong>validação</strong>; a prova final, vista uma vez, é o <strong>teste</strong>. Se o estudante usa a prova para escolher o método de estudo, a nota nela deixa de medir o que ele faria em uma prova nova.</p>
    <p>Na <strong>validação cruzada em $k$ partes</strong> (<em>k-fold cross-validation</em>), os dados de desenvolvimento são divididos em $k$ partes. Em cada rodada, uma parte valida e as outras $k-1$ treinam um modelo novo. Cada linha é usada na validação exatamente uma vez. Ilustrações costumam chamar a parte separada de "teste"; aqui ela é chamada de validação para não se confundir com o teste final, que fica fora do rodízio.</p>
    ${formula("\\text{VC}_k = \\frac{1}{k}\\sum_{j=1}^{k} m_j")}
    ${notation([
      "<strong>$k$:</strong> número de partes (<code>n_splits</code> no scikit-learn). Não confunda com o $k$ do KNN, que é o número de vizinhos.",
      "<strong>$m_j$:</strong> métrica medida na parte $j$ pelo modelo treinado nas outras."
    ])}
    <p>A validação cruzada <em>mede</em> melhor; sozinha, não torna o modelo melhor. A melhora aparece quando suas notas orientam uma escolha. Os $k$ modelos das rodadas servem à estimativa; o modelo final costuma ser reajustado com todo o treino.</p>
    <p>Na demonstração com 80 exemplos, árvore de profundidade 3 e $k = 5$, as rodadas do primeiro sorteio vão de 43,8% a 75,0%, com média 57,5%. Em 20 sorteios, a divisão única (1/5 para medir) vai de 43,8% a 81,3%, e as médias da validação cruzada, de 48,8% a 67,5%. Em 30 bases geradas pelo mesmo processo, com $k$ igual a 3, 5 ou 10 e três profundidades, o desvio entre sorteios foi menor na validação cruzada em todas as 270 combinações. Isso descreve este experimento, não uma lei. As $k$ notas não são independentes entre si, já que os treinos se sobrepõem; por isso o desvio entre elas não é um erro-padrão pronto. Mais partes treinam com mais linhas em cada rodada, porém custam mais ajustes e cada validação fica menor. Valores como 5 ou 10 são usuais.</p>
    <p>Para classificação desbalanceada, use partes <strong>estratificadas</strong>.</p>
  `),

  section("sec-eval-hiperparametros", "10. Otimização de Hiperparâmetros sem Contaminar o Teste", `
    <p><strong>Parâmetros</strong> são aprendidos no ajuste ($W$ e $B$; os cortes de uma árvore). <strong>Hiperparâmetros</strong> são definidos antes dele (a profundidade máxima, o número de vizinhos). A busca em grade testa todas as combinações de uma lista, e a busca aleatória sorteia algumas. Em ambas, a nota que orienta a escolha vem da validação dentro do treino.</p>
    <p>Por que não do teste? Cada nota é o desempenho real mais uma parcela de sorte daquela amostra. Ao ficar com a <em>maior</em> entre várias notas, escolhe-se também quem teve mais sorte, e o número escolhido tende a ficar acima do que se repetirá.</p>
    <p>Na demonstração (profundidades de 1 a 8, 80 exemplos de treino, 30 de teste, 40 amostras), escolher pelo teste relata em média 78,9%, e os modelos escolhidos acertam 73,4% em 2000 exemplos novos: 5,5 pontos de otimismo. Escolhendo por validação cruzada e usando o teste só depois, o relatado é 74,3% contra 72,8% em exemplos novos, uma diferença bem menor, compatível com a oscilação de testes pequenos. Duas ressalvas: neste experimento, escolher pelo teste <em>não produziu modelos piores</em>; o problema está no número relatado. E amostras isoladas variam nas duas direções. A nota de validação da vencedora também tende ao otimismo, por ser a maior de várias; por isso o teste intocado continua necessário. Quando não sobra um teste separado, a <strong>validação cruzada aninhada</strong> faz a escolha em um laço interno e a avaliação em um externo.</p>
  `),

  section("sec-eval-tempo", "11. Separação Temporal e por Grupos", `
    <p>Avaliar é ensaiar o uso. Quem vai prever a próxima semana só conhece o passado. Se um sorteio coloca a terça no teste e a segunda e a quarta no treino, o ensaio permite consultar o "futuro", algo impossível no uso real. A <strong>separação temporal</strong> treina com o que veio antes de um corte e testa no que veio depois. A <strong>validação cruzada temporal</strong> repete isso com vários cortes, sempre respeitando a ordem. Em dados com várias linhas por pessoa, máquina ou lugar, uma <strong>separação por grupos</strong> evita que o mesmo grupo apareça nos dois lados, quando o objetivo é prever grupos novos.</p>
    <p>Na padaria fictícia com vendas crescentes e uma árvore, o sorteio estima um MAE de 12,4 pães; o teste nos últimos 60 dias, 19,7; e o erro nos 60 dias seguintes é 25,2. Em 30 amostras, o sorteio ficou abaixo do erro futuro em todas, com médias de 11,3 (sorteio), 21,3 (temporal) e 22,5 (futuro). A árvore não prolonga a tendência: além do último dia conhecido, a previsão para um mesmo tipo de dia fica constante.</p>
    <p>A separação temporal não garante acertar o erro futuro; aqui, ela ainda o subestimou no exemplo mostrado. E o sorteio nem sempre engana: sem tendência, ou com um modelo linear que representa a tendência gerada, as estimativas ficaram próximas. A razão para respeitar o tempo é que, de antemão, não se sabe se o mundo vai se comportar como nesses casos favoráveis.</p>
  `),

  section("sec-eval-sklearn", "12. Do Conceito ao scikit-learn", `
    <p>O trecho abaixo gera os próprios dados, separa o teste, escolhe a profundidade por validação cruzada no treino e avalia uma única vez.</p>
    ${code(`import numpy as np
from sklearn.dummy import DummyRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GridSearchCV, KFold, train_test_split
from sklearn.tree import DecisionTreeRegressor

rng = np.random.default_rng(0)
X = rng.uniform(0.5, 8, size=(200, 1))               # horas de estudo
y = 2.5 + 0.8 * X[:, 0] + rng.normal(0, 0.8, 200)    # nota (sem teto, para simplificar)

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)

busca = GridSearchCV(
    DecisionTreeRegressor(random_state=42),
    {"max_depth": [2, 3, 5, 8], "min_samples_leaf": [1, 5, 20]},
    cv=KFold(n_splits=5, shuffle=True, random_state=42),
    scoring="neg_mean_absolute_error",   # o scikit-learn sempre maximiza
)
busca.fit(X_tr, y_tr)                    # o teste não participa

reta = LinearRegression().fit(X_tr, y_tr)
print("W =", reta.coef_[0], "B =", reta.intercept_)

modelos = {
    "média do treino": DummyRegressor(strategy="mean").fit(X_tr, y_tr),
    "reta": reta,
    "árvore escolhida": busca.best_estimator_,
}
for nome, modelo in modelos.items():
    prev = modelo.predict(X_te)
    print(nome,
          mean_absolute_error(y_te, prev),
          np.sqrt(mean_squared_error(y_te, prev)),   # RMSE
          r2_score(y_te, prev))`)}
    <p>Os três modelos da comparação final foram definidos antes de olhar o teste. Se a tabela for usada para escolher entre eles e o número do vencedor for relatado como definitivo, o problema da seção 10 reaparece; escolha a família também pela validação.</p>
    <p>Para classificação, use <code>confusion_matrix</code>, <code>precision_score</code>, <code>recall_score</code>, <code>f1_score</code> e <code>classification_report</code>. Para dados no tempo, <code>TimeSeriesSplit</code> respeita a ordem das linhas, que precisam estar ordenadas. Quando houver pré-processamento que aprende com os dados, coloque-o em um <code>Pipeline</code>: assim ele é refeito dentro de cada rodada. Nomes antigos de critérios de árvore, como <code>mse</code> e <code>mae</code>, hoje se escrevem <code>squared_error</code> e <code>absolute_error</code>.</p>
  `),

  section("sec-eval-limitacoes", "13. Aplicações e Limitações da Avaliação", `
    <p>Triagem em saúde, detecção de fraude, filtros de mensagens e controle de qualidade usam o equilíbrio entre falsos positivos e falsos negativos; previsão de demanda, de preços e de tempos usa as métricas de regressão. Em todos, vale perguntar:</p>
    ${list([
      "O teste se parece com o uso pretendido? Mudanças no mundo ou na coleta podem invalidar a estimativa.",
      "Quantos casos há no teste, e quantos da classe rara? Com poucos, uma ou duas previsões mudam bastante a métrica.",
      "O resultado se mantém em grupos relevantes, ou uma boa média esconde um grupo mal atendido?",
      "O modelo supera uma estimativa simples por uma margem que justifique sua complexidade?",
      "Um erro de treino muito menor que o de teste é indício de sobreajuste. Erros altos nos dois sugerem subajuste ou atributos insuficientes."
    ])}
    <p>Métrica nenhuma, sozinha, decide se um modelo deve ser usado. Ela não mede equidade, privacidade, explicabilidade nem o efeito das decisões tomadas a partir das previsões.</p>
  `),

  section("sec-eval-referencias", "14. Referências", `
    <ul class="space-y-3 text-sm list-disc pl-5">
      <li><strong>LEGENDRE, A.-M.</strong> (1805). <em>Nouvelles méthodes pour la détermination des orbites des comètes</em>.</li>
      <li><strong>GAUSS, C. F.</strong> (1809). <em>Theoria motus corporum coelestium</em>.</li>
      <li><strong>STONE, M.</strong> (1974). <em>Cross-Validatory Choice and Assessment of Statistical Predictions</em>. Journal of the Royal Statistical Society, Series B.</li>
      <li><strong>KOHAVI, R.</strong> (1995). <em>A Study of Cross-Validation and Bootstrap for Accuracy Estimation and Model Selection</em>. IJCAI. ${link("https://www.ijcai.org/Proceedings/95-2/Papers/016.pdf", "PDF aberto")}</li>
      <li><strong>CAWLEY, G. C.; TALBOT, N. L. C.</strong> (2010). <em>On Over-fitting in Model Selection and Subsequent Selection Bias in Performance Evaluation</em>. JMLR, v. 11. ${link("https://jmlr.org/papers/v11/cawley10a.html", "JMLR")}</li>
      <li><strong>SAITO, T.; REHMSMEIER, M.</strong> (2015). <em>The Precision-Recall Plot Is More Informative than the ROC Plot When Evaluating Binary Classifiers on Imbalanced Datasets</em>. PLOS ONE. ${link("https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432", "PLOS ONE")}</li>
      <li><strong>JAMES, G.; WITTEN, D.; HASTIE, T.; TIBSHIRANI, R.</strong> <em>An Introduction to Statistical Learning</em>. ${link("https://www.statlearning.com/", "Livro aberto")}</li>
      <li><strong>HASTIE, T.; TIBSHIRANI, R.; FRIEDMAN, J.</strong> <em>The Elements of Statistical Learning</em>. ${link("https://hastie.su.domains/ElemStatLearn/", "Página do livro")}</li>
      <li><strong>HYNDMAN, R. J.; ATHANASOPOULOS, G.</strong> <em>Forecasting: Principles and Practice</em>, seção sobre acurácia de previsões. ${link("https://otexts.com/fpp3/accuracy.html", "OTexts")}</li>
      <li><strong>PEDREGOSA, F. et al.</strong> (2011). <em>Scikit-learn: Machine Learning in Python</em>. JMLR, v. 12. ${link("https://jmlr.org/papers/v12/pedregosa11a.html", "JMLR")}</li>
      <li>Documentação do scikit-learn: ${link("https://scikit-learn.org/stable/modules/model_evaluation.html", "métricas")}, ${link("https://scikit-learn.org/stable/modules/cross_validation.html", "validação cruzada")}, ${link("https://scikit-learn.org/stable/modules/grid_search.html", "busca de hiperparâmetros")}, ${link("https://scikit-learn.org/stable/modules/classification_threshold.html", "limiar de decisão")}, ${link("https://scikit-learn.org/stable/modules/linear_model.html", "modelos lineares")}, ${link("https://scikit-learn.org/stable/modules/generated/sklearn.tree.DecisionTreeRegressor.html", "árvore de regressão")}, ${link("https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html", "divisão temporal")} e ${link("https://scikit-learn.org/stable/common_pitfalls.html", "armadilhas comuns")}.</li>
    </ul>
  `)
].join("\n");
