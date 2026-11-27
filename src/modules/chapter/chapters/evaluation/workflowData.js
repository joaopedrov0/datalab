// Conteúdo das etapas de construção de um modelo.

export const DATA_BLOCKS = [
  { id: "raw", name: "Base rotulada completa", detail: "Todos os exemplos com a resposta conhecida." },
  { id: "train", name: "Treino", detail: "A parte maior: dela saem os ajustes e as escolhas." },
  { id: "validation", name: "Validação (partes do treino)", detail: "Linhas do treino que ficam fora do ajuste, uma parte de cada vez." },
  { id: "test", name: "Teste", detail: "Separado antes de tudo e guardado até o fim." },
  { id: "new", name: "Dados novos", detail: "Chegam sem a resposta." }
];

export const WORKFLOW_STEPS = [
  {
    chip: "Dividir",
    title: "Separar treino e teste",
    what: "A base é dividida antes de qualquer cálculo que aprenda com os valores. O teste simula os exemplos que o modelo ainda não viu.",
    items: [
      "O sorteio (embaralhar e cortar) serve quando as linhas são independentes entre si.",
      "Com classes desbalanceadas, a divisão estratificada mantém a proporção de cada classe.",
      "Com previsão de datas futuras, ou várias linhas da mesma pessoa, o sorteio linha a linha deixa de imitar o uso real."
    ],
    pitfall: "deixar a mesma linha (ou uma cópia dela) nos dois lados.",
    uses: { raw: "usa", train: "usa", test: "usa" }
  },
  {
    chip: "Preparar",
    title: "Pré-processamento",
    what: "Os dados raramente chegam prontos. As transformações que aprendem algo (uma média, uma escala, uma lista de colunas) são ajustadas no treino e depois apenas aplicadas ao teste.",
    items: [
      "<strong>Seleção de atributos</strong> (<em>feature selection</em>): manter as colunas mais úteis.",
      "<strong>Engenharia de atributos</strong> (<em>feature engineering</em>): criar colunas a partir das existentes.",
      "<strong>Escala</strong>: normalização (por exemplo, para o intervalo de 0 a 1) ou padronização (média 0 e desvio 1).",
      "<strong>Redução de dimensionalidade</strong>: trocar muitas colunas por poucas."
    ],
    pitfall: "calcular média, escala ou seleção de colunas com a base inteira: informação do teste vaza para o treino.",
    uses: { train: "usa", test: "lacrado" }
  },
  {
    chip: "Aprender",
    title: "Aprendizagem com validação cruzada",
    what: "O algoritmo ajusta o modelo aos exemplos. Na validação cruzada, o treino é dividido em k partes; cada uma mede, uma vez, o modelo ajustado nas outras.",
    items: [
      "Cada rodada refaz também o pré-processamento, só com as linhas de ajuste daquela rodada.",
      "O resultado são k notas: a média resume e a variação mostra o quanto elas oscilam.",
      "Ela <em>estima</em> o desempenho. Sozinha, não deixa o modelo melhor."
    ],
    pitfall: "incluir o teste final entre as k partes.",
    uses: { train: "usa", validation: "valida", test: "lacrado" }
  },
  {
    chip: "Medir",
    title: "Escolher a métrica",
    what: "A métrica transforma as previsões em um número. Ela deve refletir o custo dos erros no problema e ser escolhida antes de olhar os resultados.",
    items: [
      "Classificação: matriz de confusão, acurácia, precisão, recall e F1.",
      "Regressão: MAE, RMSE e R².",
      "Compare com uma estimativa simples, como prever a classe mais comum ou a média do treino."
    ],
    pitfall: "trocar de métrica depois de ver qual delas favorece o modelo preferido.",
    uses: { train: "usa", validation: "valida", test: "lacrado" }
  },
  {
    chip: "Ajustar",
    title: "Otimização de hiperparâmetros",
    what: "Hiperparâmetros são escolhas feitas antes do ajuste, como a profundidade de uma árvore ou o número de vizinhos do KNN. Testam-se combinações e fica a de melhor nota na validação.",
    items: [
      "A busca em grade (<em>grid search</em>) testa todas as combinações de uma lista.",
      "A busca aleatória sorteia combinações quando a grade ficaria grande demais."
    ],
    pitfall: "escolher a combinação pela nota no teste, que deixa de ser um exame com exemplos reservados.",
    uses: { train: "usa", validation: "valida", test: "lacrado" }
  },
  {
    chip: "Avaliar",
    title: "Avaliação no teste",
    what: "Com as decisões tomadas, o modelo é reajustado no treino inteiro e faz previsões para o teste. A comparação com as respostas reservadas é o desempenho relatado.",
    items: [
      "Relate também o tamanho do teste e o resultado da estimativa simples.",
      "Se o resultado levar a uma nova rodada de ajustes, será preciso outro teste para voltar a ter uma estimativa independente."
    ],
    pitfall: "voltar e ajustar o modelo até o número do teste agradar.",
    uses: { train: "usa", test: "valida" }
  },
  {
    chip: "Predizer",
    title: "Predição em dados novos",
    what: "Se o desempenho for suficiente para o uso pretendido, o modelo passa a receber exemplos sem resposta. As transformações aprendidas no treino são aplicadas a eles.",
    items: [
      "Quando as respostas verdadeiras chegarem, meça de novo.",
      "Mudanças no mundo podem piorar um modelo que estava bom."
    ],
    pitfall: "tratar a nota do teste como garantia permanente.",
    uses: { train: "usa", new: "valida" }
  }
];
