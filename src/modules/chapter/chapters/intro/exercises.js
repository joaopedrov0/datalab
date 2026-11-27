// Exercícios originais da Introdução à Mineração de Dados.

const TASK = {
  classification: "Classificação",
  regression: "Regressão",
  clustering: "Agrupamento",
  association: "Regras de associação",
  anomaly: "Detecção de anomalias",
  reduction: "Redução de dimensionalidade",
  query: "Nenhuma: uma consulta resolve"
};

const scenario = (prompt, options, answer, explanation) => ({
  prompt,
  options: options.map(key => TASK[key]),
  answer: options.indexOf(answer),
  explanation
});

export const SCENARIOS = [
  scenario("Um hospital quer estimar quantos dias cada paciente ficará internado, usando internações anteriores.",
    ["classification", "regression", "clustering", "anomaly"], "regression",
    "A saída é um número (dias) e há exemplos passados com o valor conhecido."),
  scenario("Uma escola tem o histórico de alunos que abandonaram ou concluíram o curso e quer sinalizar quem corre risco de abandonar.",
    ["clustering", "association", "classification", "reduction"], "classification",
    "Há duas categorias conhecidas, e o objetivo é prever a categoria de alunos atuais."),
  scenario("Um serviço de streaming quer encontrar perfis de assinantes com hábitos parecidos, sem categorias definidas antes.",
    ["classification", "clustering", "regression", "anomaly"], "clustering",
    "Não há rótulos. Os grupos surgem da semelhança, e o sentido de cada um é interpretado depois."),
  scenario("Uma farmácia quer descobrir quais itens costumam sair juntos na mesma compra.",
    ["association", "clustering", "regression", "query"], "association",
    "O interesse está nos itens que aparecem juntos em transações."),
  scenario("Uma empresa de energia quer destacar medições muito diferentes do comportamento usual, e quase não tem exemplos de falhas.",
    ["classification", "regression", "anomaly", "association"], "anomaly",
    "Sem exemplos suficientes de falha, procura-se o que foge do padrão. Cada alerta ainda precisa ser verificado."),
  scenario("Um laboratório tem 200 medidas muito correlacionadas por amostra e quer desenhar as amostras em um gráfico de dois eixos.",
    ["clustering", "reduction", "association", "regression"], "reduction",
    "O objetivo é representar as amostras com poucas variáveis, preservando o máximo possível de informação."),
  scenario("A gerência pergunta qual foi o total vendido por filial no mês passado.",
    ["regression", "clustering", "association", "query"], "query",
    "A pergunta já está definida e a resposta é uma soma. Não há padrão a descobrir.")
];

export const EXERCISES = [
  {
    prompt: "Qual frase descreve melhor a relação entre KDD e mineração de dados?",
    options: [
      "São nomes de dois algoritmos diferentes",
      "A mineração é uma etapa do processo de KDD",
      "O KDD é uma etapa da mineração de dados",
      "O KDD só se aplica a dados em tempo real"
    ],
    answer: 1,
    explanation: "Em Fayyad, Piatetsky-Shapiro e Smyth (1996), o KDD é o processo inteiro, e a mineração é a etapa que aplica algoritmos para extrair padrões. No uso cotidiano, os termos às vezes aparecem como sinônimos."
  },
  {
    prompt: "O que caracteriza uma tarefa supervisionada?",
    options: [
      "Uma pessoa acompanha o algoritmo enquanto ele roda",
      "Os dados de treino têm a resposta conhecida",
      "Os dados já foram limpos",
      "O resultado é sempre uma categoria"
    ],
    answer: 1,
    explanation: "A supervisão vem dos rótulos ou valores conhecidos no treino. A saída pode ser uma categoria (classificação) ou um número (regressão)."
  },
  {
    prompt: "Ao testar centenas de combinações em 40 registros, uma delas mostra uma relação muito forte. Qual é a atitude mais adequada?",
    options: [
      "Adotar a relação, porque o número é alto",
      "Descartar a mineração de dados",
      "Verificar a relação em dados novos antes de confiar nela",
      "Reduzir a amostra para confirmar"
    ],
    answer: 2,
    explanation: "Com muitas comparações e poucos dados, alguma relação forte tende a surgir por acaso. Dados que não participaram da busca ajudam a separar padrão de coincidência."
  },
  {
    prompt: "Um padrão é verdadeiro nos dados, mas todos na empresa já o conheciam e nada muda com ele. Do ponto de vista do KDD, qual é o problema?",
    options: [
      "Ele não é novo nem útil",
      "Ele não é válido",
      "Ele não pode ser compreendido",
      "Não há problema: todo padrão verdadeiro é conhecimento"
    ],
    answer: 0,
    explanation: "A definição clássica pede padrões válidos, novos, potencialmente úteis e compreensíveis. Validade sozinha não basta."
  },
  {
    prompt: "Uma base com diagnósticos de pacientes identificáveis será minerada. Pela LGPD, o que é verdade?",
    options: [
      "Dados de saúde não são protegidos se o objetivo for estatístico",
      "Dados de saúde são dados pessoais sensíveis e exigem base legal e cuidados específicos",
      "Basta apagar a coluna de nomes para a lei deixar de valer",
      "A lei só se aplica a dados financeiros"
    ],
    answer: 1,
    explanation: "A Lei nº 13.709/2018 classifica dados de saúde como sensíveis. Retirar apenas o nome não garante anonimização, pois outras colunas podem identificar a pessoa."
  },
  {
    prompt: "O que a demonstração de dimensionalidade mostrou ao passar de 2 para 300 variáveis aleatórias?",
    options: [
      "O vizinho mais próximo ficou muito mais fácil de destacar",
      "As distâncias ficaram proporcionalmente mais parecidas entre si",
      "Todas as distâncias viraram zero",
      "Nada mudou"
    ],
    answer: 1,
    explanation: "A razão entre a menor e a maior distância subiu muito: o vizinho mais próximo passou a estar quase tão longe quanto o mais distante. Dados reais com estrutura podem sofrer menos que pontos uniformes e independentes."
  }
];
