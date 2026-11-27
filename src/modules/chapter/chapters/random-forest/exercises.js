// Exercícios originais do capítulo de Floresta Aleatória.

// Cenário do último bloco: prever se uma entrega vai atrasar (mesmos conjuntos para os dois modelos).
export const DELIVERY_RESULTS = { tree: { train: 99, test: 68 }, forest: { train: 95, test: 79 } };

export const BASIC_EXERCISES = [
  {
    prompt: "Uma base de treino tem 5 linhas e cada árvore sorteia 5 linhas com reposição. Qual é a chance de uma linha específica ficar de fora de uma amostra?",
    options: ["20,0%", "32,8%", "36,8%", "80,0%"],
    answer: 1,
    explanation: "Em cada sorteio a linha escapa com chance 4/5, e são 5 sorteios independentes: (4/5)⁵ = 0,328. O valor 36,8% é o limite quando a base é muito grande."
  },
  {
    prompt: "Uma base tem 16 atributos e o classificador usa max_features=\"sqrt\". O que acontece em cada nó?",
    options: [
      "A árvore inteira recebe 4 atributos fixos",
      "O nó compara os 16 atributos e usa os 4 melhores ao mesmo tempo",
      "O nó sorteia 4 atributos e escolhe o melhor corte entre eles",
      "A floresta treina 4 árvores"
    ],
    answer: 2,
    explanation: "O sorteio é refeito a cada nó, e a raiz de 16 é 4. Cada corte continua usando um único atributo. (Se nenhum dos sorteados permitir um corte, o scikit-learn examina outros.)"
  },
  {
    prompt: "Três árvores dão, para um caso, as probabilidades 0,55, 0,55 e 0,05 de classe positiva. O corte é 0,5. Quais são o voto majoritário e a decisão pela média das probabilidades?",
    options: [
      "Voto: positiva. Média: negativa",
      "As duas regras: positiva",
      "As duas regras: negativa",
      "Voto: negativa. Média: positiva"
    ],
    answer: 0,
    explanation: "Duas das três árvores votam positiva. A média é (0,55 + 0,55 + 0,05) / 3 = 0,383, abaixo de 0,5. O RandomForestClassifier do scikit-learn usa a média."
  },
  {
    prompt: "Numa floresta de regressão para o consumo de um prédio, quatro árvores preveem 120, 135, 150 e 175 kWh. Qual é a previsão da floresta?",
    options: ["135 kWh", "150 kWh", "175 kWh", "145 kWh"],
    answer: 3,
    explanation: "É a média: (120 + 135 + 150 + 175) / 4 = 580 / 4 = 145 kWh."
  },
  {
    prompt: "Um classificador acertou 51 de 60 imagens de três categorias. Que valor accuracy_score devolve, recebendo dois vetores com um rótulo por imagem?",
    options: ["0,51", "0,85", "0,90", "Um erro, porque 3 classes exigem matrizes"],
    answer: 1,
    explanation: "51 / 60 = 0,85. Em um problema de várias classes com um rótulo por exemplo, vetores de uma dimensão bastam."
  },
  {
    prompt: "Todos os sensores de uma estufa foram calibrados com o mesmo termômetro defeituoso e marcam 3 °C a mais. O que a média de 200 sensores faz?",
    options: [
      "Elimina o desvio, porque 200 é muito",
      "Aumenta o desvio para 600 °C",
      "Reduz o ruído individual, mas mantém o desvio comum de cerca de 3 °C",
      "Mantém intacto todo o ruído individual"
    ],
    answer: 2,
    explanation: "A média só cancela erros que apontam para lados diferentes. O que é comum a todos permanece. Numa floresta, árvores que erram do mesmo modo também não se corrigem."
  },
  {
    prompt: "O que muda ao passar de n_jobs=None para n_jobs=-1, mantendo dados, hiperparâmetros e um random_state inteiro?",
    options: [
      "O trabalho é distribuído entre os processadores; a floresta obtida é a mesma",
      "O número de árvores passa a ser ilimitado",
      "A acurácia sempre aumenta",
      "As árvores passam a ser treinadas em sequência, cada uma corrigindo a anterior"
    ],
    answer: 0,
    explanation: "n_jobs controla o paralelismo: -1 usa todos os processadores. Como as árvores são independentes, podem ser treinadas ao mesmo tempo. O ganho de tempo depende da máquina e do tamanho do problema."
  }
];

export const COMPARISON_EXERCISES = [
  {
    prompt: "Para prever atrasos de entrega, uma árvore teve 99% de acerto no treino e 68% no teste; uma floresta, nos mesmos conjuntos, 95% e 79%. Onde há maior indício de sobreajuste?",
    options: [
      "Na floresta, porque seu teste é maior que o da árvore",
      "Na árvore: a distância entre treino e teste é de 31 pontos, contra 16 da floresta",
      "Nos dois igualmente, porque ambos passam de 90% no treino",
      "Em nenhum, porque o treino está alto"
    ],
    answer: 1,
    explanation: "A árvore perde 99 − 68 = 31 pontos fora do treino; a floresta, 95 − 79 = 16. A floresta também mostra uma distância relevante, e uma única divisão não prova que o resultado se repetirá."
  },
  {
    prompt: "Por que combinar muitas árvores pode reduzir a variabilidade das previsões nesse problema?",
    options: [
      "Porque cada árvore corrige os erros da anterior",
      "Porque a floresta poda todas as árvores automaticamente",
      "Porque todas aprendem a mesma regra e a repetem",
      "Porque amostras e sorteios diferentes geram árvores diferentes, e parte das oscilações se compensa na combinação"
    ],
    answer: 3,
    explanation: "A compensação vem das diferenças entre as árvores. Quanto mais correlacionadas elas forem, menos há a ganhar. Corrigir a árvore anterior descreve boosting, outra família de métodos."
  },
  {
    prompt: "Um entregador, sem formação técnica, pergunta por que a entrega dele foi marcada como atraso provável. Que modelo facilita mostrar a decisão completa?",
    options: [
      "A floresta, porque tem mais árvores para mostrar",
      "Os dois, igualmente",
      "Uma árvore pequena o bastante para ler: há um único caminho de regras; e se explica o modelo que de fato decidiu",
      "A floresta, exibindo apenas estimators_[0] como se fosse a decisão dela"
    ],
    answer: 2,
    explanation: "Uma árvore rasa permite narrar o caminho. Uma árvore que atingiu 99% no treino pode ser grande e difícil de ler. Já uma árvore isolada da floresta não representa a decisão do grupo."
  },
  {
    prompt: "Ao testar 10, 50 e 500 árvores, qual é o procedimento mais adequado?",
    options: [
      "Observar quando o resultado de validação ou OOB se estabiliza e pesar o custo, deixando o teste para o fim",
      "Escolher sempre o maior número, porque cada árvore extra aumenta a acurácia",
      "Escolher o número com maior acurácia no teste e informar essa mesma acurácia",
      "Escolher o número com maior acurácia no treino"
    ],
    answer: 0,
    explanation: "A curva tende a um patamar e pode oscilar. Mais árvores custam tempo e memória sem garantir melhora. Escolher pelo teste torna a estimativa otimista."
  }
];
