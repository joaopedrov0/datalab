// Capítulo de Avaliação de Modelos: composição das estações e da teoria.

import { renderInteractiveChapter } from "../../shell/interactiveChapter.js";
import { quizStation } from "../../shell/quizStation.js";
import { learningStation } from "./stations/learning.js";
import { workflowStation } from "./stations/workflow.js";
import { linearRegressionStation } from "./stations/linearRegression.js";
import { regressionMetricsStation } from "./stations/regressionMetrics.js";
import { tripsStation } from "./stations/trips.js";
import { thresholdStation } from "./stations/threshold.js";
import { curvesStation } from "./stations/curves.js";
import { crossValidationStation } from "./stations/crossValidation.js";
import { selectionStation } from "./stations/selection.js";
import { temporalStation } from "./stations/temporal.js";
import { THEORY_HTML } from "./theory.js";
import { CLASSIFICATION_EXERCISES, REGRESSION_EXERCISES } from "./exercises.js";

// A ordem: o problema e as etapas, regressão, classificação e, por fim, como comparar com honestidade.
// Os desenhos são SVG próprios, por isso não há bibliotecas a carregar.
export function evaluationSpec() {
  return {
    stations: [
      learningStation(),
      workflowStation(),
      linearRegressionStation(),
      regressionMetricsStation(),
      tripsStation(),
      thresholdStation(),
      curvesStation(),
      crossValidationStation(),
      selectionStation(),
      temporalStation(),
      quizStation({
        id: "demo-eval-exercicios-classificacao",
        stageId: "eval-quiz-classification-stage",
        title: "Pratique: classificação",
        intro: "Calcule e interprete. Cada questão mostra a correção assim que você escolhe.",
        questions: CLASSIFICATION_EXERCISES
      }),
      quizStation({
        id: "demo-eval-exercicios-regressao",
        stageId: "eval-quiz-regression-stage",
        title: "Pratique: regressão e comparação",
        intro: "Erros numéricos, estimativas simples e separação de dados no tempo.",
        questions: REGRESSION_EXERCISES
      })
    ],
    theory: THEORY_HTML
  };
}

export function renderEvaluationChapter(container, axis, chapter) {
  renderInteractiveChapter(container, axis, chapter, evaluationSpec());
}
