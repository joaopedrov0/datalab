// Métricas de classificação binária (sem DOM). A classe positiva é a de rótulo 1.

export function confusionCounts(actual = [], predicted = []) {
  const counts = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (let i = 0; i < actual.length; i++) {
    if (predicted[i] === 1) counts[actual[i] === 1 ? "tp" : "fp"]++;
    else counts[actual[i] === 1 ? "fn" : "tn"]++;
  }
  return counts;
}

export function confusionCell(actual, predicted) {
  if (predicted === 1) return actual === 1 ? "tp" : "fp";
  return actual === 1 ? "fn" : "tn";
}

// Razões sem denominador (ex.: precisão sem nenhum alerta) são definidas como 0,
// a mesma convenção de zero_division=0 no scikit-learn.
const ratio = (num, den) => (den === 0 ? 0 : num / den);

export function classificationMetrics({ tp, fp, fn, tn }) {
  const precision = ratio(tp, tp + fp);
  const recall = ratio(tp, tp + fn);
  return {
    accuracy: ratio(tp + tn, tp + fp + fn + tn),
    precision,
    recall,
    f1: ratio(2 * precision * recall, precision + recall)
  };
}
