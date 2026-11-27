// Exercícios originais de Avaliação de Modelos, com cenários e números próprios.

export const CLASSIFICATION_EXERCISES = [
  {
    prompt: "Um sistema inspecionou 200 soldas; \"defeituosa\" é a classe positiva. O resultado foi VP = 30, FP = 20, FN = 10 e VN = 140. Quais são acurácia, precisão e recall?",
    options: [
      "Acurácia 85%, precisão 75%, recall 60%",
      "Acurácia 85%, precisão 60%, recall 75%",
      "Acurácia 70%, precisão 60%, recall 75%",
      "Acurácia 85%, precisão 60%, recall 87,5%"
    ],
    answer: 1,
    explanation: "Acurácia: (30 + 140) / 200 = 85%. Precisão: 30 / (30 + 20) = 60%. Recall: 30 / (30 + 10) = 75%."
  },
  {
    prompt: "No mesmo caso (VP = 30, FP = 20, FN = 10, VN = 140), quanto vale o F1?",
    options: ["0,675", "0,850", "cerca de 0,667", "0,450"],
    answer: 2,
    explanation: "F1 = 2 × 0,60 × 0,75 / (0,60 + 0,75) = 0,90 / 1,35 ≈ 0,667. A média simples, 0,675, não é a média harmônica."
  },
  {
    prompt: "Ainda nas soldas: quantas defeituosas passaram sem alerta, e qual métrica diz que fração das defeituosas foi encontrada?",
    options: ["10 soldas; recall", "20 soldas; precisão", "20 soldas; recall", "10 soldas; precisão"],
    answer: 0,
    explanation: "Defeituosas sem alerta são os falsos negativos: 10. O recall olha as 40 defeituosas reais e mostra que 30 foram encontradas."
  },
  {
    prompt: "Para as mesmas 200 soldas, um \"modelo\" aprova todas. Quais seriam acurácia e recall, e o que se conclui?",
    options: [
      "20% e 100%: ele encontra todas as defeituosas",
      "85% e 75%: empata com o sistema",
      "80% e 80%: acurácia e recall sempre coincidem aqui",
      "80% e 0%: uma acurácia alta convive com nenhuma defeituosa encontrada"
    ],
    answer: 3,
    explanation: "Há 160 boas entre 200, então aprovar tudo acerta 80%. Nenhuma das 40 defeituosas é alertada. Os 85% do sistema precisam ser lidos contra esses 80%."
  },
  {
    prompt: "Deixar passar uma solda defeituosa custa muito mais que revisar uma boa. Mantido o mesmo modelo, o que é razoável testar em dados de validação?",
    options: [
      "Subir o limiar, porque o recall passa a aumentar",
      "Baixar o limiar: o recall não diminui, e em troca podem surgir mais alarmes falsos",
      "Trocar a métrica principal para acurácia",
      "Baixar o limiar, o que aumenta recall e precisão obrigatoriamente"
    ],
    answer: 1,
    explanation: "Um limiar menor alerta pelo menos os mesmos casos de antes. Assim o recall não cai e os falsos positivos não diminuem. A precisão não tem garantia de subir."
  },
  {
    prompt: "Para prever atraso de pedidos, o modelo X acerta 99% no treino e 71% no teste; o modelo Y, 87% e 82%, nos mesmos dados. Qual leitura é a mais adequada?",
    options: [
      "Y tem maior sobreajuste, porque seu treino é menor",
      "X é melhor, pois quase não erra no treino",
      "X mostra o indício mais forte de sobreajuste: 28 pontos entre treino e teste, contra 5 em Y",
      "Não há indício em nenhum, pois ambos superam 70% no teste"
    ],
    answer: 2,
    explanation: "A distância entre o desempenho nos dados de ajuste e fora deles é o sinal a observar. Y generalizou melhor nesta divisão, o que ainda não garante o mesmo em qualquer outra."
  },
  {
    prompt: "Por que a combinação de muitas árvores, treinadas em amostras sorteadas e com sorteio de atributos, costuma variar menos que uma única árvore profunda?",
    options: [
      "Porque as árvores erram de formas parcialmente diferentes, e votar ou tirar a média compensa parte das oscilações",
      "Porque cada árvore corrige em ordem os erros da anterior no conjunto de teste",
      "Porque todas são idênticas, o que reforça a decisão correta",
      "Porque a média elimina qualquer erro sistemático"
    ],
    answer: 0,
    explanation: "O ganho depende de as árvores não serem muito parecidas. Um erro que quase todas cometem continua depois da votação."
  },
  {
    prompt: "Um atendente precisa explicar a um cliente sem formação técnica por que um pedido específico foi marcado como \"risco de atraso\". Em condições comuns, o que é mais fácil de apresentar?",
    options: [
      "Um conjunto de 300 árvores, mostrando uma delas escolhida ao acaso",
      "A acurácia média do modelo no teste",
      "A importância global dos atributos de um conjunto de árvores",
      "O caminho de perguntas e respostas de uma árvore pequena"
    ],
    answer: 3,
    explanation: "Uma árvore pequena dá a sequência de regras daquela decisão. Uma árvore sorteada não explica o voto do conjunto, e medidas globais não explicam um caso. Árvores muito grandes também ficam difíceis de ler."
  }
];

export const REGRESSION_EXERCISES = [
  {
    prompt: "Cinco previsões de tempo de atendimento erraram, em minutos: 2, −2, 2, −2 e 12. Quais são o MAE e o RMSE?",
    options: [
      "MAE 2,4 e RMSE 5,66",
      "MAE 4 e RMSE 32",
      "MAE 4 e RMSE cerca de 5,66",
      "MAE 5,66 e RMSE 4"
    ],
    answer: 2,
    explanation: "MAE: (2 + 2 + 2 + 2 + 12) / 5 = 4. MSE: (4 + 4 + 4 + 4 + 144) / 5 = 32, e RMSE = √32 ≈ 5,66. O erro de 12 pesa mais no RMSE. O 2,4 é a média com sinais, em que erros opostos se cancelam."
  },
  {
    prompt: "O medidor da área comum de um prédio falhou. Os apartamentos somam 410 m³ no mês. Nos meses de treino, a área comum consumiu 18, 22, 25, 27 e 90 m³. Qual é a estimativa simples do total usando a mediana?",
    options: ["435 m³", "446,4 m³", "437 m³", "410 m³"],
    answer: 0,
    explanation: "A mediana de 18, 22, 25, 27 e 90 é 25, e 410 + 25 = 435. Usando a média, 36,4, o mês atípico de 90 puxaria a estimativa para 446,4."
  },
  {
    prompt: "Nesse problema, os meses até 2024 são o treino e os de 2025, o teste. Com quais valores a mediana da área comum deve ser calculada?",
    options: [
      "Com todos os meses, para ter mais dados",
      "Somente com os meses de treino",
      "Somente com os meses de teste, que são os mais recentes",
      "Com o mês de teste que está sendo estimado"
    ],
    answer: 1,
    explanation: "A estimativa simples também é um modelo: o que ela aprende vem do treino. No teste, o valor da área comum é justamente o que se finge não conhecer."
  },
  {
    prompt: "Na tabela do teste de 2025, a estimativa simples tem MAE de 5,9 m³ e um modelo complexo, 6,4 m³. O MAE foi definido como métrica principal antes do experimento. O que relatar?",
    options: [
      "O modelo é melhor, porque é mais sofisticado",
      "Procurar outra métrica em que o modelo vença e relatar apenas ela",
      "Ajustar o modelo no teste de 2025 até o MAE ficar abaixo de 5,9",
      "Neste teste, o modelo não superou a estimativa simples pela métrica combinada"
    ],
    answer: 3,
    explanation: "A comparação com uma estimativa simples existe para permitir essa resposta. Outras métricas podem acompanhar o relatório, sem substituir a escolhida depois de ver os resultados."
  },
  {
    prompt: "O que significa um MAE de 5,9 m³ nesse teste?",
    options: [
      "Todas as previsões erraram no máximo 5,9 m³",
      "O modelo acerta 94,1% dos meses",
      "Em média, a distância entre o total previsto e o registrado é de 5,9 m³, sem indicar o sentido do erro",
      "O modelo superestima, em média, 5,9 m³"
    ],
    answer: 2,
    explanation: "O MAE está na unidade do alvo. Há casos com erro menor e maior, e o valor absoluto apaga se foi para cima ou para baixo."
  },
  {
    prompt: "Um modelo obteve R² = −0,20 no teste. Qual interpretação está correta?",
    options: [
      "Houve um erro de cálculo, pois R² nunca é negativo",
      "Seu erro quadrático é 20% maior que o de prever a média das respostas do teste",
      "Ele erra 20% dos casos",
      "A relação entre atributo e alvo é negativa"
    ],
    answer: 1,
    explanation: "R² = 1 − SSE do modelo / SSE da média. Se R² = −0,20, essa razão é 1,20."
  },
  {
    prompt: "No mesmo teste, o modelo A tem MAE 3,0 e RMSE 7,5; o B tem MAE 3,8 e RMSE 4,4. Erros muito grandes causam prejuízo desproporcional. Qual é a leitura coerente?",
    options: [
      "B é preferível por esse critério: erra um pouco mais em média absoluta, mas o RMSE indica erros grandes menos pesados",
      "A é preferível, pois o menor MAE sempre decide",
      "Os números são impossíveis, porque MAE e RMSE ordenam sempre igual",
      "A é preferível, porque um RMSE maior indica maior precisão"
    ],
    answer: 0,
    explanation: "As duas métricas podem discordar. A diferença grande entre RMSE e MAE em A indica erros de tamanhos muito desiguais. Vale olhar os resíduos para confirmar."
  },
  {
    prompt: "Há dados de 2019 a 2025, e o modelo será usado para prever 2026. Qual protocolo imita melhor esse uso ao escolher hiperparâmetros e avaliar?",
    options: [
      "Sortear linhas de todos os anos entre treino e teste",
      "Treinar de 2019 a 2025 e escolher pela nota nesses mesmos dados",
      "Reservar 2025 como teste e escolher os hiperparâmetros pela nota em 2025",
      "Reservar 2025 como teste; escolher com validações que respeitem a ordem dentro de 2019 a 2024"
    ],
    answer: 3,
    explanation: "A escolha usa apenas o período anterior ao teste, sempre validando em anos posteriores aos do ajuste. Depois da avaliação em 2025, o modelo pode ser reajustado com todos os anos para prever 2026."
  },
  {
    prompt: "Uma reta ajustada para estimar o tempo de montagem tem W = 1,5 minuto por peça e B = 20 minutos. Qual é a previsão para 8 peças?",
    options: ["29,5 minutos", "161,5 minutos", "32 minutos", "12 minutos"],
    answer: 2,
    explanation: "y = W·x + B = 1,5 × 8 + 20 = 32 minutos."
  }
];
