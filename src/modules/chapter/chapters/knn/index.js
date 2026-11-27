// Capítulo de KNN: composição das estações interativas e da teoria.

import { renderInteractiveChapter } from "../../shell/interactiveChapter.js";
import { quizStation } from "../../shell/quizStation.js";
import { neighborsStation } from "./stations/neighbors.js";
import { distancesStation } from "./stations/distances.js";
import { regressionStation } from "./stations/regression.js";
import { scalingStation } from "./stations/scaling.js";
import { frontierStation } from "./stations/frontier.js";
import { validationStation } from "./stations/validation.js";
import { irisStation } from "./stations/iris.js";
import { comparisonStation } from "./stations/comparison.js";
import { limitsStation } from "./stations/limits.js";
import { THEORY_HTML } from "./theory.js";
import { CALCULATIONS, EXERCISES } from "./exercises.js";

// Os desenhos são SVG e canvas próprios, por isso não há bibliotecas a carregar.
export function knnSpec() {
  return {
    stations: [
      neighborsStation(),
      distancesStation(),
      regressionStation(),
      scalingStation(),
      frontierStation(),
      validationStation(),
      irisStation(),
      comparisonStation(),
      limitsStation(),
      quizStation({
        id: "demo-knn-calculos",
        stageId: "knn-calculos-stage",
        title: "Calcule à mão",
        intro: "Uma livraria quer prever se um cliente vai assinar o clube de leitura. Faça as contas no papel antes de responder.",
        questions: CALCULATIONS
      }),
      quizStation({
        id: "demo-knn-exercicios",
        stageId: "knn-exercicios-stage",
        intro: "Responda para conferir o que ficou. Cada questão mostra a correção assim que você escolhe.",
        questions: EXERCISES
      })
    ],
    theory: THEORY_HTML
  };
}

export function renderKnnChapter(container, axis, chapter) {
  renderInteractiveChapter(container, axis, chapter, knnSpec());
}
