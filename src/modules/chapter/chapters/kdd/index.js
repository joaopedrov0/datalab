// Capítulo de KDD e Preparação de Dados: composição das estações e da teoria.

import { renderInteractiveChapter } from "../../shell/interactiveChapter.js";
import { quizStation } from "../../shell/quizStation.js";
import { processStation } from "./stations/process.js";
import { cleaningStation } from "./stations/cleaning.js";
import { missingStation } from "./stations/missing.js";
import { outliersStation } from "./stations/outliers.js";
import { smoothingStation } from "./stations/smoothing.js";
import { integrationStation } from "./stations/integration.js";
import { travelStation } from "./stations/travel.js";
import { explorationStation } from "./stations/exploration.js";
import { relationsStation } from "./stations/relations.js";
import { transformStation } from "./stations/transform.js";
import { scalingStation } from "./stations/scaling.js";
import { attributesStation } from "./stations/attributes.js";
import { leakageStation } from "./stations/leakage.js";
import { evaluationStation } from "./stations/evaluation.js";
import { THEORY_HTML } from "./theory.js";
import { SITUATIONS, EXERCISES } from "./exercises.js";

// A ordem segue o processo: visão geral, limpeza, integração, seleção, exploração,
// transformação, vazamento e avaliação. Os desenhos são SVG próprios.
export function kddSpec() {
  return {
    stations: [
      processStation(),
      cleaningStation(),
      missingStation(),
      outliersStation(),
      smoothingStation(),
      integrationStation(),
      travelStation(),
      explorationStation(),
      relationsStation(),
      transformStation(),
      scalingStation(),
      attributesStation(),
      leakageStation(),
      evaluationStation(),
      quizStation({
        id: "kdd-situacoes",
        stageId: "kdd-situations-stage",
        title: "Qual é o problema, qual é a ação?",
        intro: "Leia cada situação e escolha o diagnóstico ou a operação adequada.",
        questions: SITUATIONS
      }),
      quizStation({
        id: "kdd-exercicios",
        stageId: "kdd-exercises-stage",
        intro: "Responda para conferir o que ficou. Cada questão mostra a correção assim que você escolhe.",
        questions: EXERCISES
      })
    ],
    theory: THEORY_HTML
  };
}

export function renderKddChapter(container, axis, chapter) {
  renderInteractiveChapter(container, axis, chapter, kddSpec());
}
