// Capítulo de Agrupamento com K-Means: composição das estações e da teoria.

import { renderInteractiveChapter } from "../../shell/interactiveChapter.js";
import { quizStation } from "../../shell/quizStation.js";
import { stepsStation } from "./stations/steps.js";
import { initStation } from "./stations/init.js";
import { chooseKStation } from "./stations/chooseK.js";
import { scaleStation } from "./stations/scale.js";
import { outliersStation } from "./stations/outliers.js";
import { shapesStation } from "./stations/shapes.js";
import { profilesStation } from "./stations/profiles.js";
import { THEORY_HTML } from "./theory.js";
import { CALCULATIONS, CONCEPTS } from "./exercises.js";

// Os desenhos deste capítulo são SVG próprios, por isso não há bibliotecas a carregar.
export function clusteringSpec() {
  return {
    stations: [
      stepsStation(),
      initStation(),
      chooseKStation(),
      scaleStation(),
      outliersStation(),
      shapesStation(),
      profilesStation(),
      quizStation({
        id: "clu-demo-contas",
        stageId: "clu-calc-stage",
        title: "Pratique as contas",
        intro: "Faça cada conta no papel antes de escolher. A correção aparece assim que você responde.",
        questions: CALCULATIONS
      }),
      quizStation({
        id: "clu-demo-exercicios",
        stageId: "clu-concepts-stage",
        title: "Pratique as ideias",
        intro: "Confira o que ficou sobre interpretação, escolhas e limites do método.",
        questions: CONCEPTS
      })
    ],
    theory: THEORY_HTML
  };
}

export function renderClusteringChapter(container, axis, chapter) {
  renderInteractiveChapter(container, axis, chapter, clusteringSpec());
}
