// Exercícios originais de agrupamento. Os números são próprios e conferidos nos testes.

export const CALC_DATA = {
  plane: { points: { P: [1, 1], Q: [2, 4], R: [7, 2], S: [9, 5] }, centroids: [[1, 1], [7, 2]] },
  line: { values: [2, 4, 5, 12, 14], centroids: [2, 5] }
};

const PLANE_TEXT = "Pontos P = (1, 1), Q = (2, 4), R = (7, 2) e S = (9, 5), com duas colunas já padronizadas. Centroides iniciais: c₁ = (1, 1) e c₂ = (7, 2).";
const LINE_TEXT = "Em uma única coluna, os valores são 2, 4, 5, 12 e 14. Com k = 2, os centroides iniciais são c₁ = 2 e c₂ = 5.";

export const CALCULATIONS = [
  {
    prompt: "Usando a distância euclidiana, como fica a primeira atribuição?",
    context: PLANE_TEXT,
    options: [
      "Grupo 1: P. Grupo 2: Q, R e S",
      "Grupo 1: P e Q. Grupo 2: R e S",
      "Grupo 1: P, Q e R. Grupo 2: S",
      "Grupo 1: Q e R. Grupo 2: P e S"
    ],
    answer: 1,
    explanation: "Basta comparar distâncias ao quadrado. Q: 10 até c₁ e 29 até c₂. S: 80 até c₁ e 13 até c₂. P e R estão sobre os centroides."
  },
  {
    prompt: "Depois dessa atribuição, quais são os novos centroides?",
    context: PLANE_TEXT,
    options: [
      "c₁ = (1,5; 2,5) e c₂ = (8; 3,5)",
      "c₁ = (3; 5) e c₂ = (16; 7)",
      "c₁ = (2; 4) e c₂ = (9; 5)",
      "c₁ = (1; 1) e c₂ = (7; 2)"
    ],
    answer: 0,
    explanation: "Cada coordenada é a média do grupo: c₁ = ((1+2)/2, (1+4)/2) e c₂ = ((7+9)/2, (2+5)/2)."
  },
  {
    prompt: "Repetindo os passos até a atribuição não mudar, quais são os grupos finais?",
    context: LINE_TEXT,
    options: [
      "{2} e {4, 5, 12, 14}",
      "{2, 4} e {5, 12, 14}",
      "{2, 4, 5, 12} e {14}",
      "{2, 4, 5} e {12, 14}"
    ],
    answer: 3,
    explanation: "A primeira rodada dá {2} e {4, 5, 12, 14}, com médias 2 e 8,75. Então 4 e 5 ficam mais perto de 2 e trocam de grupo. As novas médias, 11/3 e 13, não mudam mais a atribuição."
  },
  {
    prompt: "Um grupo tem os valores 12 e 14 e outro, 2, 4 e 9. Cada um usa a própria média como centroide. Qual é a inércia total?",
    options: ["7", "9", "28", "28,5"],
    answer: 2,
    explanation: "No primeiro, a média é 13: 1 + 1 = 2. No segundo, é 5: 9 + 1 + 16 = 26. A inércia soma os quadrados: 28."
  },
  {
    prompt: "Para um ponto, a distância média aos colegas de grupo é 6 e ao grupo vizinho mais próximo é 8. Qual é a sua silhueta?",
    options: ["0,25", "−0,25", "0,75", "2"],
    answer: 0,
    explanation: "A silhueta é (b − a) / max(a, b) = (8 − 6) / 8 = 0,25. É positiva, mas baixa: o ponto está só um pouco mais perto do próprio grupo."
  },
  {
    prompt: "Três clientes: A = (renda 3000, filhos 0), B = (3000, 4) e C = (3050, 0). Sem padronizar, quem está mais perto de A?",
    options: [
      "C, porque tem o mesmo número de filhos",
      "B, porque a distância é 4 e até C é 50",
      "Os dois estão à mesma distância",
      "Não é possível calcular com colunas diferentes"
    ],
    answer: 1,
    explanation: "A conta é possível: a distância até B é 4 e até C é 50. O resultado depende das unidades. Se a renda fosse medida em milhares, C ficaria a 0,05 e passaria a ser o mais próximo."
  }
];

export const CONCEPTS = [
  {
    prompt: "O que torna o agrupamento uma tarefa não supervisionada?",
    options: [
      "Ele roda sem que ninguém escolha parâmetros",
      "Não há resposta conhecida orientando a formação dos grupos",
      "Ele só funciona com dados sem erros",
      "Ele dispensa avaliação"
    ],
    answer: 1,
    explanation: "O algoritmo recebe apenas as variáveis. Ainda há escolhas a fazer, como colunas, escala e k, e o resultado precisa ser avaliado."
  },
  {
    prompt: "Qual frase distingue corretamente o KNN do K-means?",
    options: [
      "São o mesmo método: k é o número de vizinhos nos dois",
      "O KNN cria grupos sem rótulos; o K-means prevê uma classe conhecida",
      "No KNN, k é o número de vizinhos consultados e há respostas no treino; no K-means, k é o número de grupos e não há respostas",
      "Os dois exigem rótulos, mas só o K-means calcula distâncias"
    ],
    answer: 2,
    explanation: "A letra k e o uso de distâncias coincidem, mas as tarefas diferem: o KNN é supervisionado e o K-means não."
  },
  {
    prompt: "Uma execução chamou de grupo 1 os clientes frequentes; outra, com os mesmos membros, chamou de grupo 3. O que mudou?",
    options: [
      "Esses clientes caíram de posição no ranking",
      "A segunda execução é pior",
      "Só o número que identifica o grupo",
      "O centroide do grupo mudou de lugar"
    ],
    answer: 2,
    explanation: "Se os membros são os mesmos, a média também é. O número é só um identificador e não indica ordem nem qualidade."
  },
  {
    prompt: "Alguém escolheu k = 50 porque teve a menor inércia entre os valores de 1 a 50. Qual é o problema?",
    options: [
      "A inércia deve ser a maior possível",
      "A inércia tende a cair quando k cresce, então sozinha ela favorece o maior k testado",
      "O K-means não aceita k acima de 10",
      "A inércia só existe para k = 2"
    ],
    answer: 1,
    explanation: "Com um grupo por ponto distinto, a inércia chega a zero. É preciso olhar onde o ganho desacelera, usar outras medidas e verificar se os grupos servem ao objetivo."
  },
  {
    prompt: "Os dados formam dois anéis, um dentro do outro. O K-means com k = 2 não os separa. O que ajuda mais?",
    options: [
      "Rodar mais partidas aleatórias",
      "Trocar a numeração dos grupos",
      "Aumentar o número máximo de iterações",
      "Mudar a representação dos dados ou o método"
    ],
    answer: 3,
    explanation: "A limitação está no critério: dois centroides produzem uma fronteira reta. Uma nova variável, como a distância ao centro, ou um método baseado em vizinhança pode separar os anéis."
  },
  {
    prompt: "Um grupo com um único registro, muito distante dos demais, apareceu na segmentação. Qual é o próximo passo adequado?",
    options: [
      "Apagar o registro automaticamente",
      "Investigar o registro: pode ser erro de coleta ou um caso real e relevante",
      "Concluir que há fraude",
      "Aumentar o valor das outras linhas para compensar"
    ],
    answer: 1,
    explanation: "O agrupamento aponta o que foge do padrão, mas não explica a causa. A decisão de corrigir, remover ou manter depende da verificação."
  }
];
