// Exercícios originais de KNN.

export const CUSTOMERS = [
  { name: "R", events: 1, books: 6, label: "Não" },
  { name: "S", events: 4, books: 9, label: "Sim" },
  { name: "T", events: 5, books: 11, label: "Sim" },
  { name: "U", events: 2, books: 5, label: "Não" }
];
export const NEW_CUSTOMER = { events: 2, books: 8 };

const table = `
  <table class="text-xs font-mono">
    <thead><tr class="text-slate-500"><th class="pr-4 text-left">cliente</th><th class="pr-4 text-right">eventos</th><th class="pr-4 text-right">livros no ano</th><th class="text-left">assinou?</th></tr></thead>
    <tbody>${CUSTOMERS.map(c => `<tr><td class="pr-4">${c.name}</td><td class="pr-4 text-right">${c.events}</td><td class="pr-4 text-right">${c.books}</td><td>${c.label}</td></tr>`).join("")}</tbody>
  </table>
  <p>Cliente novo: 2 eventos e 8 livros. Use as colunas como estão.</p>
`;

export const CALCULATIONS = [
  {
    prompt: "Qual é a distância euclidiana do cliente novo ao cliente R?",
    context: table,
    options: ["√5 ≈ 2,24", "3", "√3 ≈ 1,73", "5"],
    answer: 0,
    explanation: "As diferenças são 1 em eventos e 2 em livros: √(1² + 2²) = √5."
  },
  {
    prompt: "Com distância euclidiana e K = 1, o que se pode afirmar sobre a previsão?",
    context: table,
    options: [
      "É Sim, porque T leu mais livros",
      "É Não, porque U participou do mesmo número de eventos",
      "É Sim, porque S é o único mais próximo",
      "Há empate no primeiro lugar entre clientes de respostas diferentes"
    ],
    answer: 3,
    explanation: "As distâncias são R = √5, S = √5, U = 3 e T = √18 ≈ 4,24. R respondeu Não, S respondeu Sim, e os dois empatam: os dados não definem a resposta com K = 1. No scikit-learn, ela pode depender da ordem das linhas de treino."
  },
  {
    prompt: "Com distância euclidiana, K = 3 e votos iguais, qual é a previsão?",
    context: table,
    options: ["Sim, por 2 votos a 1", "Não, por 2 votos a 1", "Sim, por 3 votos a 0", "Não, por 3 votos a 0"],
    answer: 1,
    explanation: "Os três mais próximos são R e S (ambos √5) e U (3): dois votos Não e um Sim. O empate entre R e S não pesa aqui, porque os dois entram."
  },
  {
    prompt: "Trocando para a distância Manhattan, o que acontece no primeiro lugar?",
    context: table,
    options: ["R fica sozinho, com distância 3", "S fica sozinho, com distância 3", "R, S e U empatam com distância 3", "U fica sozinho, com distância 2"],
    answer: 2,
    explanation: "R: 1 + 2 = 3. S: 2 + 1 = 3. U: 0 + 3 = 3. T: 3 + 3 = 6. Trocar a métrica mudou quem empata."
  },
  {
    prompt: "A livraria acrescenta o gasto anual em reais, que varia em milhares. O que fazer antes de calcular as distâncias?",
    context: table,
    options: [
      "Nada: o KNN compensa as unidades sozinho",
      "Ajustar a escala com estatísticas do treino e aplicar a mesma transformação ao cliente novo",
      "Padronizar o treino e o cliente novo separadamente, cada um com sua própria média",
      "Aumentar K até o gasto deixar de pesar"
    ],
    answer: 1,
    explanation: "Sem transformação, o gasto tende a dominar a distância. O treino define as estatísticas, e todo registro novo passa pela mesma conta."
  }
];

export const EXERCISES = [
  {
    prompt: "O que o fit de um KNeighborsClassifier faz?",
    options: [
      "Aprende regras do tipo se-então, como uma árvore",
      "Calcula um centro para cada classe e descarta os exemplos",
      "Guarda os exemplos de treino e, conforme a opção, organiza uma estrutura de busca",
      "Escolhe sozinho o melhor valor de K"
    ],
    answer: 2,
    explanation: "O KNN é baseado em exemplos: boa parte do trabalho fica para a hora de prever. K é informado por quem usa."
  },
  {
    prompt: "Qual é a diferença essencial entre KNN e K-means?",
    options: [
      "O KNN usa respostas conhecidas; o K-means forma grupos sem rótulos, e o K significa outra coisa em cada um",
      "São o mesmo algoritmo com nomes diferentes",
      "O KNN só agrupa; o K-means só classifica",
      "O K-means é o KNN com distância Manhattan"
    ],
    answer: 0,
    explanation: "No KNN, supervisionado, K é o número de vizinhos consultados. No K-means, não supervisionado, K é o número de grupos."
  },
  {
    prompt: "Um modelo com K = 1 acertou 100% do treino. O que concluir?",
    options: [
      "É o melhor modelo possível",
      "Quase nada sobre dados novos: sem registros idênticos com rótulos diferentes, cada exemplo encontra a si mesmo",
      "Os dados não têm ruído",
      "A padronização era desnecessária"
    ],
    answer: 1,
    explanation: "Essa nota de treino é consequência do método. A avaliação precisa de dados que o modelo não guardou."
  },
  {
    prompt: "Em uma regressão com K = 3 e pesos iguais, os alvos dos vizinhos são 30, 34 e 95. Qual é a previsão?",
    options: ["34", "32", "95", "53"],
    answer: 3,
    explanation: "(30 + 34 + 95) / 3 = 53. O valor 95 puxa a média para longe dos outros dois."
  },
  {
    prompt: "Uma busca em grade testa n_neighbors em [3, 5, 7, 9] com 5 partes. O que é verdade?",
    options: [
      "São 4 ajustes, um por valor de K",
      "n_neighbors e n_splits são o mesmo parâmetro",
      "São 20 ajustes de validação e, com refit ligado, mais um da melhor opção no treino inteiro",
      "O conjunto de teste reservado é usado como uma das 5 partes"
    ],
    answer: 2,
    explanation: "4 candidatos × 5 partes = 20. O refit vem ligado por padrão no GridSearchCV. O teste separado antes não participa."
  },
  {
    prompt: "Por que colocar o StandardScaler dentro de um Pipeline na validação cruzada?",
    options: [
      "Para a escala ser reajustada só nas partes de treino de cada rodada, sem ver a de validação",
      "Para o KNN deixar de calcular distâncias",
      "Porque o StandardScaler não funciona fora de um Pipeline",
      "Para aumentar o número de exemplos"
    ],
    answer: 0,
    explanation: "Se média e desvio forem calculados antes da divisão, informação da validação entra no pré-processamento."
  },
  {
    prompt: "Trocar weights de uniform para distance não mudou nenhuma previsão em um conjunto. Isso mostra que o parâmetro não tem efeito?",
    options: [
      "Sim, ele nunca interfere",
      "Não: ali os dois votos concordaram, mas em outros dados ou outro K os pesos podem inverter o resultado",
      "Sim, desde que K seja ímpar",
      "Não, porque ele sempre muda a acurácia de teste"
    ],
    answer: 1,
    explanation: "Os pesos podem decidir quando a maioria dos vizinhos está mais longe e a minoria está muito perto."
  },
  {
    prompt: "O que n_jobs=-1 controla no KNeighborsClassifier?",
    options: [
      "Quantos vizinhos votam",
      "O expoente da distância",
      "O número de partes da validação cruzada",
      "O uso de todos os processadores nas buscas por vizinhos que aceitam paralelismo"
    ],
    answer: 3,
    explanation: "É uma opção de execução. Os vizinhos são definidos por n_neighbors, e o expoente, por p."
  }
];
