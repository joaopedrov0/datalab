// Capítulo de Árvores de Decisão: composição das estações interativas e da teoria.

import { renderInteractiveChapter } from "../../shell/interactiveChapter.js";
import { quizStation } from "../../shell/quizStation.js";
import { loadVizHooks } from "../../viz/index.js";
import { loanStation } from "./stations/loan.js";
import { partitionStation } from "./stations/partition.js";
import { impurityStation } from "./stations/impurity.js";
import { depthStation } from "./stations/depth.js";
import { predictionPathStation } from "./stations/predictionPath.js";
import { confusionStation } from "./stations/confusion.js";
import { regressionStation } from "./stations/regression.js";
import { THEORY_HTML } from "./theory.js";
import { EXERCISES } from "./exercises.js";

// A ordem segue o raciocínio: ideia, construção, controle, explicação, avaliação e regressão.
export function decisionTreesSpec() {
  return {
    stations: [
      loanStation(),
      partitionStation(),
      impurityStation(),
      depthStation(),
      predictionPathStation(),
      confusionStation(),
      regressionStation(),
      quizStation({
        id: "demo-exercicios",
        stageId: "exercises-stage",
        intro: "Responda para conferir o que ficou. Cada questão mostra a correção assim que você escolhe.",
        questions: EXERCISES
      })
    ],
    theory: THEORY_HTML,
    loadViz: loadVizHooks
  };
}

export function renderDecisionTreesChapter(container, axis, chapter) {
  renderInteractiveChapter(container, axis, chapter, decisionTreesSpec());
}
