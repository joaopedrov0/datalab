// Capítulo de Floresta Aleatória: composição das estações interativas e da teoria.

import { renderInteractiveChapter } from "../../shell/interactiveChapter.js";
import { quizStation } from "../../shell/quizStation.js";
import { crowdStation } from "./stations/crowd.js";
import { bootstrapStation } from "./stations/bootstrap.js";
import { featureSamplingStation } from "./stations/featureSampling.js";
import { boundaryStation } from "./stations/boundary.js";
import { votingStation } from "./stations/voting.js";
import { treeCountStation } from "./stations/treeCount.js";
import { oobStation } from "./stations/oob.js";
import { importanceStation } from "./stations/importance.js";
import { regressionForestStation } from "./stations/regression.js";
import { hyperparamsStation } from "./stations/hyperparams.js";
import { pipelineStation } from "./stations/pipeline.js";
import { irisStation } from "./stations/iris.js";
import { THEORY_HTML } from "./theory.js";
import { BASIC_EXERCISES, COMPARISON_EXERCISES } from "./exercises.js";

// Ordem: ideia, os dois sorteios, combinação, avaliação, regressão, uso em código e prática.
// Os desenhos são SVG e canvas próprios, por isso não há bibliotecas a carregar.
export function randomForestSpec() {
  return {
    stations: [
      crowdStation(),
      bootstrapStation(),
      featureSamplingStation(),
      boundaryStation(),
      votingStation(),
      treeCountStation(),
      oobStation(),
      importanceStation(),
      regressionForestStation(),
      hyperparamsStation(),
      pipelineStation(),
      irisStation(),
      quizStation({
        id: "demo-rf-comparar",
        stageId: "rf-compare-stage",
        title: "Árvore ou floresta?",
        intro: "Um cenário de previsão de atrasos em entregas para interpretar treino, teste, variabilidade e explicação.",
        questions: COMPARISON_EXERCISES
      }),
      quizStation({
        id: "demo-rf-exercicios",
        stageId: "rf-exercises-stage",
        intro: "Responda para conferir o que ficou. Cada questão mostra a correção assim que você escolhe.",
        questions: BASIC_EXERCISES
      })
    ],
    theory: THEORY_HTML
  };
}

export function renderRandomForestChapter(container, axis, chapter) {
  renderInteractiveChapter(container, axis, chapter, randomForestSpec());
}
