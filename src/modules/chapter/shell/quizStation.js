// Estação de exercícios reutilizável: uma questão por vez, com correção e explicação.
// questions: [{ prompt, context?, options: [string], answer: índice, explanation }]

import { renderMath } from "../../../utils/mathRenderer.js";

export function gradeAnswers(questions, answers) {
  const answered = Object.keys(answers).length;
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;
  return { answered, correct, total: questions.length };
}

export function quizStation({ id, stageId, title = "Pratique", intro, questions }) {
  return {
    id,
    title,
    intro: `<p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">${intro}</p>`,
    stage: `
      <div id="${stageId}" class="quiz p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
          <div class="quiz-steps flex gap-1" role="group" aria-label="Questões">
            ${questions.map((_, i) => `<button type="button" data-quiz-step="${i}" class="quiz-step" aria-label="Questão ${i + 1}">${i + 1}</button>`).join("")}
          </div>
          <div class="flex items-center gap-3">
            <span class="quiz-score font-mono text-slate-500" aria-live="polite"></span>
            <button type="button" class="quiz-reset text-indigo-600 dark:text-indigo-400 hover:underline">Recomeçar</button>
          </div>
        </div>
        <div class="quiz-body fit-col fit-scroll space-y-3"></div>
      </div>
    `,
    setup(root) {
      const stage = root.querySelector(`#${stageId}`);
      let current = 0;
      let answers = {};

      function render() {
        const body = stage.querySelector(".quiz-body");
        const question = questions[current];
        const chosen = answers[current];
        const done = chosen !== undefined;

        body.innerHTML = `
          <p class="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">${question.prompt}</p>
          ${question.context ? `<div class="text-sm text-slate-600 dark:text-slate-300">${question.context}</div>` : ""}
          <div class="grid gap-2 sm:grid-cols-2">
            ${question.options.map((option, i) => {
              const state = !done ? "" : i === question.answer ? "is-correct" : i === chosen ? "is-wrong" : "is-muted";
              return `<button type="button" data-quiz-option="${i}" class="quiz-option ${state}" ${done ? "disabled" : ""}>${option}</button>`;
            }).join("")}
          </div>
          ${done ? `
            <div class="quiz-feedback p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm" role="status">
              <strong>${chosen === question.answer ? "Correto." : "Ainda não."}</strong> ${question.explanation}
            </div>
          ` : ""}
        `;

        body.querySelectorAll("[data-quiz-option]").forEach(button => {
          button.addEventListener("click", () => {
            answers[current] = Number(button.getAttribute("data-quiz-option"));
            render();
          });
        });

        stage.querySelectorAll("[data-quiz-step]").forEach(button => {
          const i = Number(button.getAttribute("data-quiz-step"));
          const result = answers[i] === undefined ? "" : answers[i] === questions[i].answer ? "is-correct" : "is-wrong";
          button.className = `quiz-step ${result} ${i === current ? "is-current" : ""}`;
        });

        const score = gradeAnswers(questions, answers);
        const scoreEl = stage.querySelector(".quiz-score");
        if (scoreEl) scoreEl.textContent = `${score.correct} de ${score.total} corretas`;

        renderMath(body);
      }

      stage.querySelectorAll("[data-quiz-step]").forEach(button => {
        button.addEventListener("click", () => {
          current = Number(button.getAttribute("data-quiz-step"));
          render();
        });
      });
      stage.querySelector(".quiz-reset").addEventListener("click", () => {
        answers = {};
        current = 0;
        render();
      });

      return render;
    }
  };
}
