// Estação: o K-means passo a passo, alternando atribuir e atualizar.

import { randomInit, runKMeans } from "../../../../../engine/clustering.js";
import { stepData } from "../data.js";
import { scatterSvg, integer } from "../scatter.js";
import { intro, STAGE_CLASS, BAR_CLASS, chipGroup, onChips, pressChips, card, note } from "../ui.js";

export const STARTS = [{ id: "a", label: "A", seed: 8 }, { id: "b", label: "B", seed: 1 }, { id: "c", label: "C", seed: 10 }];

export function stepRun(k, startId) {
  const { points } = stepData();
  const start = STARTS.find(s => s.id === startId);
  return { points, ...runKMeans(points, randomInit(points, k, start.seed)) };
}

export function describeFrame(frame) {
  if (frame.phase === "init") return "<strong>Partida:</strong> os centroides começam sobre pontos sorteados. Nenhum ponto tem grupo ainda.";
  if (frame.phase === "assign") return `<strong>Atribuir:</strong> cada ponto vai para o centroide mais próximo, e os centroides ficam parados. Pontos que receberam ou trocaram de grupo: ${frame.changed}.`;
  if (frame.phase === "update") return "<strong>Atualizar:</strong> cada centroide vai para a média dos pontos do seu grupo. Os grupos ficam como estão.";
  return "<strong>Convergiu:</strong> uma nova atribuição não mudou nenhum ponto, então as médias também não mudariam.";
}

const PHASE_NAMES = { assign: "atribuir", update: "atualizar", converged: "conferir" };

export function stepsStation() {
  return {
    id: "clu-demo-passos",
    title: "Atribuir, atualizar, repetir",
    intro: intro("Sessenta pontos sem rótulo. O K-means recebe o número de grupos, <strong>k</strong>, e alterna dois movimentos. Acompanhe a <strong>inércia</strong>: a soma das distâncias ao quadrado entre cada ponto e o centroide do seu grupo."),
    stage: `
      <div id="clu-steps-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chipGroup("k", "data-clu-step-k", [[2, "2"], [3, "3"], [4, "4"]])}
          ${chipGroup("Partida", "data-clu-step-start", STARTS.map(s => [s.id, s.label]))}
          <button type="button" id="clu-step-next" class="chip">Próximo passo</button>
          <button type="button" id="clu-step-end" class="chip">Ir até convergir</button>
          <button type="button" id="clu-step-reset" class="chip">Voltar à partida</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-7"><div id="clu-step-plot" class="fit-svg"></div></div>
          <div class="fit-col fit-scroll lg:col-span-5 space-y-3 text-xs">
            <div id="clu-step-explain" class="text-sm text-slate-700 dark:text-slate-200" aria-live="polite"></div>
            <div id="clu-step-cards" class="grid grid-cols-2 gap-2"></div>
            <div id="clu-step-history"></div>
            ${note("Disco numerado: centroide. Quadrado tracejado: posição de partida. Linha tracejada: caminho percorrido.")}
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let k = 3;
      let startId = "a";
      let position = 0;
      let run = stepRun(k, startId);

      function render() {
        const frame = run.history[position];
        const seen = run.history.slice(0, position + 1);
        pressChips(root, "data-clu-step-k", k);
        pressChips(root, "data-clu-step-start", startId);
        $("#clu-step-plot").innerHTML = scatterSvg({
          points: run.points,
          labels: frame.labels,
          centroids: frame.centroids,
          links: frame.phase === "assign",
          starts: run.history[0].centroids,
          trails: frame.centroids.map((_, i) => seen.map(f => f.centroids[i])),
          label: `Pontos e ${k} centroides no passo ${position} de ${run.history.length - 1}`
        });
        $("#clu-step-explain").innerHTML = describeFrame(frame);
        $("#clu-step-cards").innerHTML =
          card("Passo", `${position} de ${run.history.length - 1}`, `iteração ${frame.iteration}`) +
          card("Inércia", frame.inertia === null ? "sem grupos" : integer(frame.inertia), "menor: grupos mais compactos");
        const rows = seen.filter(f => f.inertia !== null);
        $("#clu-step-history").innerHTML = rows.length ? `
          <table class="w-full text-left font-mono">
            <caption class="text-left font-sans text-slate-500 pb-1">Inércia nos últimos meios passos (não sobe)</caption>
            <tbody>${rows.slice(-5).map(f => `
              <tr class="border-t border-slate-100 dark:border-slate-800">
                <td class="py-0.5">${PHASE_NAMES[f.phase]} (iteração ${f.iteration})</td>
                <td class="py-0.5 text-right">${integer(f.inertia)}</td>
              </tr>`).join("")}
            </tbody>
          </table>` : "";
      }

      const restart = () => {
        run = stepRun(k, startId);
        position = 0;
        render();
      };
      onChips(root, "data-clu-step-k", value => { k = Number(value) || k; restart(); });
      onChips(root, "data-clu-step-start", value => { startId = value || startId; restart(); });
      $("#clu-step-next").addEventListener("click", () => { position = Math.min(position + 1, run.history.length - 1); render(); });
      $("#clu-step-end").addEventListener("click", () => { position = run.history.length - 1; render(); });
      $("#clu-step-reset").addEventListener("click", () => { position = 0; render(); });

      return render;
    }
  };
}
