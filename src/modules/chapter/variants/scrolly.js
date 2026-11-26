// Variante Scrollama: cada estação vira uma sequência de passos de leitura ao lado de um palco fixo.
// Os passos operam os mesmos controles do palco, então não há lógica de visualização duplicada.

const SCROLLAMA_URL = "https://esm.sh/scrollama@3.2.0";

const click = selector => ({ type: "click", selector });
const set = (selector, value, event = "input") => ({ type: "set", selector, value, event });
const times = (n, action) => Array.from({ length: n }, () => action);

// Cada passo parte de um estado conhecido, para funcionar tanto descendo quanto subindo a página.
const s1Base = [set("#s1-preset", "credit", "change")];
const s3Base = (depth, noise) => [
  set("#s3-preset", "credit", "change"),
  set("#s3-minsplit", 4),
  set("#s3-noise", noise),
  set("#s3-depth", depth)
];

export const SCROLLY_STEPS = {
  "station-1-stage": [
    { title: "Sem cortes", text: "Todo o plano é uma única folha. Ela mistura as duas classes e só consegue responder com a maioria.", actions: s1Base },
    { title: "Primeira pergunta", text: "O algoritmo testa todos os limiares nos dois eixos e fica com o de maior ganho. O plano se divide em dois retângulos.", actions: [...s1Base, click("#s1-auto-btn")] },
    { title: "Divisão recursiva", text: "A mesma busca recomeça dentro da folha mais impura. O corte novo vale apenas para aquele retângulo.", actions: [...s1Base, ...times(2, click("#s1-auto-btn"))] },
    { title: "Regiões mais puras", text: "Com mais cortes, os retângulos acompanham a fronteira entre as classes. Depois deste passo, experimente os controles do palco.", actions: [...s1Base, ...times(4, click("#s1-auto-btn"))] }
  ],
  "station-2-stage": [
    { title: "Um corte razoável", text: "Com o limiar entre as amostras 10 e 11, os dois lados já ficam bem menos misturados que o nó pai.", actions: [click('[data-s2-preset="clean"]'), set("#s2-cut-slider", 10)] },
    { title: "O corte ótimo", text: "Mover o limiar uma posição, para depois da amostra 9, deixa o lado esquerdo puro e aumenta o ganho.", actions: [click('[data-s2-preset="clean"]'), set("#s2-cut-slider", 9)] },
    { title: "Classes misturadas", text: "Quando as classes se intercalam, o melhor ganho disponível fica bem menor. Compare a altura das barras no perfil de ganho.", actions: [click('[data-s2-preset="mixed"]'), set("#s2-cut-slider", 4)] },
    { title: "Duas fronteiras", text: "Aqui um único corte quase não ajuda no meio da sequência. Separar os blocos exige cortes sucessivos, e é por isso que a árvore é recursiva.", actions: [click('[data-s2-preset="double"]'), set("#s2-cut-slider", 10)] }
  ],
  "station-3-stage": [
    { title: "Árvore rasa", text: "Com profundidade 1 há uma só pergunta. As acurácias de treino e teste ficam próximas.", actions: s3Base(1, 12) },
    { title: "Um nível a mais", text: "Na profundidade 2, treino e teste melhoram: a árvore capturou estrutura que se repete nos dados novos.", actions: s3Base(2, 12) },
    { title: "Memorizando ruído", text: "Na profundidade 7, o treino continua subindo enquanto o teste fica abaixo do que tinha na profundidade 2. Essa distância é o overfitting.", actions: s3Base(7, 12) },
    { title: "Mais ruído", text: "Com 30% de rótulos trocados, a distância entre treino e teste fica muito maior. Reduza a profundidade no palco e observe a poda.", actions: s3Base(7, 30) }
  ],
  "station-4-stage": [
    { title: "Aprovação clara", text: "A amostra responde a cada pergunta e desce até uma folha. O caminho destacado é a explicação da decisão.", actions: [click('[data-s4-profile="approved"]')] },
    { title: "Caso limítrofe", text: "Perto de um limiar, uma pequena mudança em um atributo pode levar a amostra por outro ramo. Teste com os controles.", actions: [click('[data-s4-profile="border"]')] },
    { title: "Alto risco", text: "Outro perfil percorre outro ramo. Cada veredito pode ser auditado regra por regra.", actions: [click('[data-s4-profile="risk"]')] }
  ]
};

export async function createAdapter() {
  const scrollama = (await import(SCROLLAMA_URL)).default;

  function enhance(container) {
    const scrollers = [];
    const demos = container.querySelector("#tab-panel-demos");
    // O sumário lateral sai para o palco e os passos terem largura suficiente.
    container.querySelector("#chapter-toc-slot")?.classList.remove("xl:block");
    container.querySelector("#dt-chapter-main")?.classList.remove("max-w-4xl");

    Object.entries(SCROLLY_STEPS).forEach(([stageId, steps]) => {
      const stage = demos.querySelector(`#${stageId}`);
      if (!stage) return;

      const grid = document.createElement("div");
      grid.className = "scrolly-grid";
      const column = document.createElement("ol");
      column.className = "scrolly-steps";
      const sticky = document.createElement("div");
      sticky.className = "scrolly-sticky";

      stage.before(grid);
      sticky.appendChild(stage);
      grid.append(column, sticky);

      const items = steps.map((step, i) => {
        const li = document.createElement("li");
        li.className = "scrolly-step";
        li.innerHTML = `
          <button type="button" class="scrolly-card">
            <span class="block text-[10px] font-mono uppercase tracking-wider text-slate-400">Passo ${i + 1} de ${steps.length}</span>
            <strong class="block text-sm text-slate-900 dark:text-white">${step.title}</strong>
            <span class="block text-sm text-slate-600 dark:text-slate-400">${step.text}</span>
          </button>
        `;
        column.appendChild(li);
        return li;
      });

      function activate(index) {
        items.forEach((li, i) => li.classList.toggle("is-active", i === index));
        steps[index].actions.forEach(action => {
          const target = stage.querySelector(action.selector);
          if (!target) return;
          if (action.type === "click") {
            target.click();
          } else {
            target.value = String(action.value);
            target.dispatchEvent(new Event(action.event, { bubbles: true }));
          }
        });
      }

      // Clique no card aplica o passo: cobre teclado e telas estreitas.
      items.forEach((li, i) => li.querySelector("button").addEventListener("click", () => activate(i)));

      const scroller = scrollama();
      scroller
        .setup({ step: items, offset: 0.55 })
        .onStepEnter(({ index }) => activate(index));
      scrollers.push(scroller);
    });

    const onResize = () => scrollers.forEach(s => s.resize());
    window.addEventListener("resize", onResize);
    const cleanup = () => {
      if (container.isConnected) return;
      scrollers.forEach(s => s.destroy());
      window.removeEventListener("resize", onResize);
      window.removeEventListener("hashchange", scheduleCleanup);
    };
    const scheduleCleanup = () => setTimeout(cleanup, 0);
    window.addEventListener("hashchange", scheduleCleanup);
  }

  return { enhance };
}
