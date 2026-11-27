// Tabela fictícia e lista de algoritmos da primeira estação.

export const STUDENT_TABLE = {
  columns: [
    { key: "id", label: "Aluno" },
    { key: "horas", label: "Horas de estudo" },
    { key: "faltas", label: "Faltas" },
    { key: "entregas", label: "Tarefas entregues" },
    { key: "nota", label: "Nota final" },
    { key: "situacao", label: "Situação" }
  ],
  rows: [
    { id: "E1", horas: 3, faltas: 8, entregas: 4, nota: "4,1", situacao: "Reprovado" },
    { id: "E2", horas: 9, faltas: 1, entregas: 10, nota: "8,7", situacao: "Aprovado" },
    { id: "E3", horas: 6, faltas: 3, entregas: 8, nota: "6,9", situacao: "Aprovado" },
    { id: "E4", horas: 2, faltas: 6, entregas: 5, nota: "4,8", situacao: "Reprovado" },
    { id: "E5", horas: 8, faltas: 4, entregas: 9, nota: "7,6", situacao: "Aprovado" }
  ],
  newRow: { id: "E6", horas: 5, faltas: 2, entregas: 7, nota: "?", situacao: "?" }
};

export const LEARNING_GOALS = [
  {
    id: "nota",
    chip: "Prever a nota",
    kind: "Aprendizagem supervisionada",
    problem: "Regressão",
    problemId: "regressao",
    roles: { id: "fora", horas: "atributo", faltas: "atributo", entregas: "atributo", nota: "alvo", situacao: "fora" },
    explanation: "A saída é um número, e os alunos antigos têm a nota registrada (dados rotulados). A situação fica de fora porque decorre da nota: usá-la entregaria parte da resposta."
  },
  {
    id: "situacao",
    chip: "Prever a situação",
    kind: "Aprendizagem supervisionada",
    problem: "Classificação",
    problemId: "classificacao",
    roles: { id: "fora", horas: "atributo", faltas: "atributo", entregas: "atributo", nota: "fora", situacao: "alvo" },
    explanation: "A saída é uma categoria conhecida nos exemplos antigos. A nota final fica de fora porque ela decide a situação e não existe no momento da previsão."
  },
  {
    id: "grupos",
    chip: "Achar perfis parecidos",
    kind: "Aprendizagem não supervisionada",
    problem: "Agrupamento",
    problemId: "agrupamento",
    roles: { id: "fora", horas: "atributo", faltas: "atributo", entregas: "atributo", nota: "fora", situacao: "fora" },
    explanation: "Não há coluna-alvo. O algoritmo junta alunos semelhantes segundo uma medida de similaridade, e o significado de cada grupo é interpretado depois."
  },
  {
    id: "compactar",
    chip: "Resumir em menos colunas",
    kind: "Aprendizagem não supervisionada",
    problem: "Redução de dimensionalidade",
    problemId: "reducao",
    roles: { id: "fora", horas: "atributo", faltas: "atributo", entregas: "atributo", nota: "fora", situacao: "fora" },
    explanation: "Também não há alvo: procura-se representar as três colunas com menos colunas, preservando o máximo possível da variação."
  }
];

const algorithm = (name, label, supervised, ...problems) => ({ name, label, supervised, problems });

export const ALGORITHMS = [
  algorithm("Regressão linear", "regressão", true, "regressao"),
  algorithm("Árvore de regressão", "regressão", true, "regressao"),
  algorithm("Regressão logística", "classificação", true, "classificacao"),
  algorithm("Naive Bayes", "classificação", true, "classificacao"),
  algorithm("Árvore de decisão", "classificação", true, "classificacao"),
  algorithm("KNN", "classificação e regressão", true, "classificacao", "regressao"),
  algorithm("Floresta aleatória", "classificação e regressão", true, "classificacao", "regressao"),
  algorithm("SVM", "classificação e regressão", true, "classificacao", "regressao"),
  algorithm("Redes neurais", "classificação e regressão", true, "classificacao", "regressao"),
  algorithm("K-means", "agrupamento", false, "agrupamento"),
  algorithm("DBSCAN", "agrupamento", false, "agrupamento"),
  algorithm("PCA", "redução de dimensionalidade", false, "reducao"),
  algorithm("Regras de associação", "padrões em transações", false, "associacao")
];
