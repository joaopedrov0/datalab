// Capítulo de Regras de Associação: composição das estações e da teoria.

import { renderInteractiveChapter } from "../../shell/interactiveChapter.js";
import { quizStation } from "../../shell/quizStation.js";
import { transactionsStation } from "./stations/transactions.js";
import { ruleStation } from "./stations/rule.js";
import { baseRateStation } from "./stations/baseRate.js";
import { explosionStation } from "./stations/explosion.js";
import { latticeStation } from "./stations/lattice.js";
import { aprioriStation } from "./stations/apriori.js";
import { rulesStation } from "./stations/rules.js";
import { thresholdsStation } from "./stations/thresholds.js";
import { chanceStation } from "./stations/chance.js";
import { THEORY_HTML } from "./theory.js";
import { CALCULATIONS, EXERCISES } from "./exercises.js";

// Os desenhos deste capítulo são HTML e SVG próprios, por isso não há bibliotecas a carregar.
export function associationRulesSpec() {
  return {
    stations: [
      transactionsStation(),
      ruleStation(),
      baseRateStation(),
      quizStation({
        id: "demo-assoc-calculos",
        stageId: "assoc-calculations-stage",
        title: "Calcule e interprete",
        intro: "Faça as contas com os dados de cada situação antes de escolher.",
        questions: CALCULATIONS
      }),
      explosionStation(),
      latticeStation(),
      aprioriStation(),
      rulesStation(),
      thresholdsStation(),
      chanceStation(),
      quizStation({
        id: "demo-assoc-exercicios",
        stageId: "assoc-exercises-stage",
        intro: "Responda para conferir o que ficou. Cada questão mostra a correção assim que você escolhe.",
        questions: EXERCISES
      })
    ],
    theory: THEORY_HTML
  };
}

export function renderAssociationRulesChapter(container, axis, chapter) {
  renderInteractiveChapter(container, axis, chapter, associationRulesSpec());
}
