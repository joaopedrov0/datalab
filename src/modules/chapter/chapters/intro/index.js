// Capítulo de Introdução à Mineração de Dados: composição das estações e da teoria.

import { renderInteractiveChapter } from "../../shell/interactiveChapter.js";
import { quizStation } from "../../shell/quizStation.js";
import { miningStation } from "./stations/mining.js";
import { tasksStation } from "./stations/tasks.js";
import { dimensionsStation } from "./stations/dimensions.js";
import { timelineStation } from "./stations/timeline.js";
import { THEORY_HTML } from "./theory.js";
import { SCENARIOS, EXERCISES } from "./exercises.js";

// Os desenhos deste capítulo são SVG próprios, por isso não há bibliotecas a carregar.
export function introSpec() {
  return {
    stations: [
      miningStation(),
      tasksStation(),
      quizStation({
        id: "demo-qual-tarefa",
        stageId: "scenarios-stage",
        title: "Qual tarefa resolve?",
        intro: "Leia cada situação e escolha a tarefa. Em uma delas, a mineração não é necessária.",
        questions: SCENARIOS
      }),
      dimensionsStation(),
      timelineStation(),
      quizStation({
        id: "demo-intro-exercicios",
        stageId: "intro-exercises-stage",
        intro: "Responda para conferir o que ficou. Cada questão mostra a correção assim que você escolhe.",
        questions: EXERCISES
      })
    ],
    theory: THEORY_HTML
  };
}

export function renderIntroChapter(container, axis, chapter) {
  renderInteractiveChapter(container, axis, chapter, introSpec());
}
