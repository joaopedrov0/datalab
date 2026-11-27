// Dados das demonstrações de KNN. Os três primeiros conjuntos são fictícios.

import { SAMPLE_DATASETS } from "../../../../data/datasets.js";

// Trilhas avaliadas em duas notas de 0 a 10: as duas já estão na mesma escala.
export const TRAILS = [
  { name: "T1", climb: 5.6, ground: 5.5, label: "Puxada" },
  { name: "T2", climb: 4.1, ground: 4.6, label: "Leve" },
  { name: "T3", climb: 4.6, ground: 3.8, label: "Leve" },
  { name: "T4", climb: 6.4, ground: 5.2, label: "Puxada" },
  { name: "T5", climb: 5.3, ground: 6.7, label: "Puxada" },
  { name: "T6", climb: 3.0, ground: 3.9, label: "Leve" },
  { name: "T7", climb: 7.5, ground: 6.8, label: "Puxada" },
  { name: "T8", climb: 2.2, ground: 2.4, label: "Leve" },
  { name: "T9", climb: 8.2, ground: 8.1, label: "Puxada" },
  { name: "T10", climb: 1.5, ground: 4.0, label: "Leve" }
];
export const TRAIL_KEYS = ["climb", "ground"];
export const TRAIL_QUERY = { climb: 5, ground: 5 };

// Montagem de móveis: número de peças e minutos gastos.
export const ASSEMBLY = [
  { pieces: 8, minutes: 18 },
  { pieces: 12, minutes: 24 },
  { pieces: 15, minutes: 31 },
  { pieces: 21, minutes: 38 },
  { pieces: 26, minutes: 52 },
  { pieces: 30, minutes: 55 },
  { pieces: 37, minutes: 71 },
  { pieces: 44, minutes: 80 }
];
export const ASSEMBLY_OUTLIER = { index: 4, minutes: 140 };

// Alunos de uma academia: idade em anos, mensalidade gasta em reais e plano escolhido.
export const MEMBERS = [
  { name: "A", age: 22, spend: 190, label: "Plano livre" },
  { name: "B", age: 25, spend: 320, label: "Plano livre" },
  { name: "C", age: 31, spend: 260, label: "Plano livre" },
  { name: "D", age: 52, spend: 230, label: "Plano guiado" },
  { name: "E", age: 58, spend: 340, label: "Plano guiado" },
  { name: "F", age: 63, spend: 180, label: "Plano guiado" }
];
export const MEMBER_KEYS = ["age", "spend"];
export const MEMBER_QUERY = { age: 27, spend: 228 };

export const IRIS_ROWS = SAMPLE_DATASETS.iris.data.map(row => ({ ...row, label: row.species }));
export const IRIS_KEYS = ["sepal_length", "sepal_width", "petal_length", "petal_width"];
export const IRIS_CLASSES = ["setosa", "versicolor", "virginica"];

export const PASSENGERS = SAMPLE_DATASETS.titanic.data.map(row => ({
  pclass: Number(row.classe[0]),
  female: row.sexo === "Feminino" ? 1 : 0,
  age: row.idade,
  fare: row.tarifa,
  label: row.sobreviveu === "Sim" ? 1 : 0
}));
export const PASSENGER_KEYS = ["pclass", "female", "age", "fare"];
