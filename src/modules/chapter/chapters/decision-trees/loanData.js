// Base didática de aprovação de empréstimo, com cinco clientes.
// x = estado civil (0 solteiro, 1 casado); y = renda mensal em reais; label 1 = aprovado.

export const LOAN_CLIENTS = [
  { x: 0, y: 1000, label: 0 },
  { x: 1, y: 2000, label: 1 },
  { x: 0, y: 3000, label: 0 },
  { x: 1, y: 4000, label: 1 },
  { x: 0, y: 5000, label: 1 }
];

// Um sexto cliente que contraria o padrão "casado é aprovado".
export const COUNTER_EXAMPLE = { x: 1, y: 1500, label: 0 };

export const LOAN_CANDIDATES = [
  { feature: "x", threshold: 0.5 },
  { feature: "y", threshold: 1500 },
  { feature: "y", threshold: 2500 },
  { feature: "y", threshold: 3500 },
  { feature: "y", threshold: 4500 }
];

export function describeQuestion({ feature, threshold }) {
  return feature === "x" ? "É solteiro?" : `Renda ≤ R$ ${threshold}?`;
}
