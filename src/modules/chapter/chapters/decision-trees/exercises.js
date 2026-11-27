// Exercícios originais do capítulo de Árvores de Decisão.

export const EXERCISES = [
  {
    prompt: "Um nó tem 6 amostras da classe A e 2 da classe B. Qual é o índice de Gini?",
    options: ["0,250", "0,375", "0,500", "0,811"],
    answer: 1,
    explanation: "As proporções são 0,75 e 0,25. Gini = 1 − (0,75² + 0,25²) = 0,375. O valor 0,811 é a entropia do mesmo nó, em bits."
  },
  {
    prompt: "Um nó com 5 amostras de cada classe é dividido em dois filhos: (4 A, 1 B) e (1 A, 4 B). Qual é o ganho de Gini?",
    options: ["0,50", "0,32", "0,18", "0,00"],
    answer: 2,
    explanation: "O pai tem Gini 0,50. Cada filho tem 1 − (0,8² + 0,2²) = 0,32 e metade das amostras. Ganho = 0,50 − 0,32 = 0,18."
  },
  {
    prompt: "Uma árvore acerta 99% no treino e 71% no teste. Qual é a próxima ação mais razoável?",
    options: [
      "Aumentar a profundidade máxima",
      "Limitar a profundidade ou exigir mais amostras por folha, comparando em validação",
      "Trocar Gini por entropia, o que resolve o problema",
      "Avaliar apenas no conjunto de treino"
    ],
    answer: 1,
    explanation: "A distância entre treino e teste indica sobreajuste. Restringir o crescimento ataca a causa. Os limites devem ser escolhidos com dados de validação ou validação cruzada, para preservar o teste."
  },
  {
    prompt: "Em 200 pedidos, um detector de fraude obteve 24 VP, 8 FP, 16 FN e 152 VN. Quais são a precisão e a sensibilidade?",
    options: ["Precisão 60% e sensibilidade 75%", "Precisão 75% e sensibilidade 60%", "Precisão 88% e sensibilidade 60%", "Precisão 75% e sensibilidade 95%"],
    answer: 1,
    explanation: "Precisão = 24 / (24 + 8) = 75%. Sensibilidade = 24 / (24 + 16) = 60%. A acurácia é (24 + 152) / 200 = 88%."
  },
  {
    prompt: "Nos mesmos 200 pedidos, com 40 fraudes, um modelo que nunca alerta teria qual acurácia?",
    options: ["0%", "20%", "50%", "80%"],
    answer: 3,
    explanation: "Ele acerta os 160 pedidos legítimos: 160 / 200 = 80%. Mesmo assim, sua sensibilidade é zero, porque nenhuma fraude é encontrada."
  },
  {
    prompt: "Uma folha de regressão contém os alvos 10, 12, 14 e 40. O que ela prevê nos critérios MSE e MAE?",
    options: ["MSE prevê 19 e MAE prevê 13", "MSE prevê 13 e MAE prevê 19", "Os dois preveem 19", "Os dois preveem 13"],
    answer: 0,
    explanation: "A média, que minimiza o erro quadrático, é 76 / 4 = 19. A mediana, que minimiza o erro absoluto, é (12 + 14) / 2 = 13. O valor 40 puxa muito mais a média."
  }
];
