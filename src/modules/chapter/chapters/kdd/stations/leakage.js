// Estação interativa: vazamento de dados medido em sorteios repetidos.

import { NOISE_SETUP, LEAK_SEEDS, selectionExperiment, summarizeSelection, preprocessingLeakExperiment, summarizePreprocessing } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, card, note, num, pct, svg, text, INDIGO, AMBER, GRAY } from "../ui.js";

const EXPERIMENTS = [{ id: "selection", label: "Seleção de atributos" }, { id: "scaling", label: "Mediana e escala" }];

// Os 100 sorteios da seleção levam alguns segundos: calcula uma vez, só quando pedido.
const cache = {};

function flow(leaked) {
  const steps = leaked ? ["Preparar com TUDO", "Dividir", "Treinar", "Testar"] : ["Dividir", "Preparar só no TREINO", "Treinar", "Testar"];
  return svg(760, 46, `Ordem das etapas: ${steps.join(", ")}`, steps.map((label, i) => {
    const x = 6 + i * 195;
    const color = label.startsWith("Preparar") ? (leaked ? AMBER : INDIGO) : GRAY;
    return `<rect x="${x}" y="5" width="168" height="36" rx="7" fill="${color}" fill-opacity="0.15" stroke="${color}" stroke-width="2" />`
      + text(x + 84, 28, label, { size: 13 })
      + (i ? text(x - 13, 29, "→", { size: 18 }) : "");
  }).join(""));
}

export function leakageStation() {
  return {
    id: "kdd-vazamento",
    title: "Vazamento de dados",
    intro: intro("Há vazamento quando a construção do modelo usa algo que não estaria disponível na hora de prever, como informação do teste ou do futuro. Compare preparar antes e depois de separar o teste. O que muda entre os dois caminhos é só a preparação."),
    stage: stage("kdd-vazamento-stage",
      chipGroup("data-kdd-leak", EXPERIMENTS, "Preparação")
      + `<button type="button" id="kdd-leak-draw" class="chip">Outro sorteio</button><button type="button" id="kdd-leak-all" class="chip">Repetir com 100 sorteios</button>`,
      `<p id="kdd-leak-setup" class="text-xs text-slate-600 dark:text-slate-300"></p>
      <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="fit-col fit-scroll lg:col-span-7 space-y-3" aria-live="polite">
          <div class="space-y-1"><strong class="block text-xs">Caminho com vazamento</strong>${flow(true)}<div id="kdd-leak-bad" class="grid grid-cols-2 gap-2"></div></div>
          <div class="space-y-1"><strong class="block text-xs">Caminho correto</strong>${flow(false)}<div id="kdd-leak-good" class="grid grid-cols-2 gap-2"></div></div>
        </div>
        <div id="kdd-leak-side" class="fit-col fit-scroll lg:col-span-5 space-y-2" aria-live="polite"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let experiment = "selection";
      let seed = 1;
      let repeated = false;

      function renderSelection() {
        $("#kdd-leak-setup").textContent = `${NOISE_SETUP.rows} pessoas, ${num(NOISE_SETUP.columns)} colunas de números sorteados e um rótulo também sorteado: não há nada a descobrir. Escolhemos as ${NOISE_SETUP.selected} colunas mais correlacionadas com o rótulo e classificamos pelo centro de classe mais próximo. Teste: ${NOISE_SETUP.testSize} pessoas.`;
        const run = selectionExperiment(seed);
        const cards = r => card("Acurácia no teste", pct(r.test), `sorteio ${seed}`) + card("Em 200 casos novos", pct(r.fresh), "o desempenho fora da base");
        $("#kdd-leak-bad").innerHTML = cards(run.leaked);
        $("#kdd-leak-good").innerHTML = cards(run.honest);
        if (!repeated) {
          $("#kdd-leak-side").innerHTML = note("Entre 1.000 colunas de ruído, algumas se parecem com o rótulo por coincidência. Se a escolha também olha o teste, ela fica com coincidências que valem no teste.")
            + note("Um sorteio é pouco. Use “Repetir com 100 sorteios” (leva alguns segundos).");
          return;
        }
        const all = (cache.selection ??= summarizeSelection(LEAK_SEEDS));
        $("#kdd-leak-side").innerHTML = `<strong class="block text-xs">Média de 100 sorteios</strong>
          <div class="grid grid-cols-2 gap-2">
            ${card("Teste, com vazamento", pct(all.leaked.test, 1))}${card("Casos novos, mesmo modelo", pct(all.leaked.fresh, 1))}
            ${card("Teste, caminho correto", pct(all.honest.test, 1))}${card("Casos novos, mesmo modelo", pct(all.honest.fresh, 1))}
          </div>`
          + note("O caminho com vazamento promete muito mais do que entrega. O correto informa o que há: algo perto de 50%, como jogar uma moeda.");
      }

      function renderScaling() {
        $("#kdd-leak-setup").textContent = "60 pessoas, duas classes e duas medidas com sinal verdadeiro, uma delas com cerca de 20% de ausentes. Preencher com a mediana, padronizar e classificar pelos 5 vizinhos mais próximos. Teste: 20 pessoas.";
        const run = preprocessingLeakExperiment(seed);
        const cards = (r, detail) => card("Acurácia no teste", pct(r.test), `sorteio ${seed}`) + card("Mediana usada", num(r.fill, 3), detail);
        $("#kdd-leak-bad").innerHTML = cards(run.leaked, "calculada com as 60 pessoas");
        $("#kdd-leak-good").innerHTML = cards(run.honest, "calculada com as 40 do treino");
        const all = repeated ? (cache.scaling ??= summarizePreprocessing(LEAK_SEEDS)) : null;
        $("#kdd-leak-side").innerHTML = note(`Neste sorteio, <strong>${run.changed}</strong> das 20 previsões mudaram.`)
          + (all ? `<strong class="block text-xs">100 sorteios</strong>
            <div class="grid grid-cols-2 gap-2">
              ${card("Média com vazamento", pct(all.leaked, 1))}${card("Média do caminho correto", pct(all.honest, 1))}
              ${card("Com vazamento: maior / menor", `${all.higher} / ${all.lower}`, `acurácia igual: ${all.equal}`)}${card("Maior diferença em um sorteio", `${num(all.maxGap * 100)} pontos`)}
            </div>` : "")
          + note("Mediana e escala não olham o rótulo. Neste cenário o efeito médio é pequeno e sem direção firme. Continua sendo um erro, porque o teste deixa de representar dados nunca vistos. A regra custa pouco: ajuste no treino e aplique no teste.");
      }

      function render() {
        pressChips(root, "data-kdd-leak", id => id === experiment);
        if (experiment === "selection") renderSelection();
        else renderScaling();
      }

      onChips(root, "data-kdd-leak", id => { experiment = id || experiment; repeated = false; render(); });
      $("#kdd-leak-draw").addEventListener("click", () => { seed = (seed % 100) + 1; render(); });
      $("#kdd-leak-all").addEventListener("click", () => { repeated = true; render(); });
      return render;
    }
  };
}
