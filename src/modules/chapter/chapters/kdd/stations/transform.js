// Estação interativa: agregar vendas no tempo e generalizar idades e lugares.

import { dailySales, aggregateSales, AGE_SCHEMES, gymAges, generalizeAges, LOCATIONS, rollUp } from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, onChips, pressChips, barList, table, note, caption, num, pct, svg, text, INDIGO, AMBER, GRAY } from "../ui.js";

const MODES = [{ id: "time", label: "Agregar vendas" }, { id: "age", label: "Generalizar idade" }, { id: "place", label: "Generalizar lugar" }];
const LEVELS = {
  time: [{ id: "day", label: "Dia" }, { id: "weekday", label: "Dia da semana" }, { id: "month", label: "Mês" }],
  age: AGE_SCHEMES,
  place: [{ id: "bairro", label: "Bairro" }, { id: "cidade", label: "Cidade" }, { id: "estado", label: "Estado" }]
};

export function transformStation() {
  return {
    id: "kdd-transformar",
    title: "Transformar: agregar e generalizar",
    intro: intro("Agregar junta várias linhas em uma, como vendas diárias em mensais. Generalizar troca um valor detalhado por um conceito mais amplo, como idade por faixa etária. Mude o nível e veja o que aparece e o que some."),
    stage: stage("kdd-transformar-stage",
      chipGroup("data-kdd-transform", MODES, "Operação")
      + Object.entries(LEVELS).map(([mode, items]) => `<div id="kdd-levels-${mode}" ${mode === "time" ? "" : "hidden"}>${chipGroup(`data-kdd-level-${mode}`, items, "Nível")}</div>`).join(""),
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-transform-main" class="fit-col fit-scroll lg:col-span-8 space-y-2" aria-live="polite"></div>
        <div id="kdd-transform-side" class="fit-col fit-scroll lg:col-span-4 space-y-2"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const days = dailySales();
      const members = gymAges();
      let mode = "time";
      const level = { time: "day", age: "two", place: "bairro" };

      function renderTime() {
        if (level.time === "day") {
          const W = 640, H = 300, step = (W - 20) / days.length;
          const top = Math.max(...days.map(d => d.sales));
          $("#kdd-transform-main").innerHTML = `${caption("90 dias de vendas fictícias (unidades). Âmbar: sábados e domingos.")}<div class="fit-svg">${svg(W, H, "Vendas diárias de janeiro a março",
            days.map((d, i) => `<rect x="${10 + i * step}" y="${H - 24 - (d.sales / top) * (H - 40)}" width="${step - 1.5}" height="${(d.sales / top) * (H - 40)}" fill="${d.weekday === 0 || d.weekday === 6 ? AMBER : INDIGO}" />`).join("")
            + [[0, "jan"], [31, "fev"], [59, "mar"]].map(([i, name]) => text(10 + i * step, H - 6, name, { anchor: "start" })).join("")
            + `<line x1="10" x2="${W - 10}" y1="${H - 24}" y2="${H - 24}" stroke="${GRAY}" />`)}</div>`;
          $("#kdd-transform-side").innerHTML = note("No nível diário, o ritmo da semana fica visível, junto com a oscilação de cada dia.");
          return;
        }
        const groups = aggregateSales(days, level.time);
        $("#kdd-transform-main").innerHTML = table(["Grupo", "Dias", "Total", "Média por dia"], groups.map(g => [g.label, g.days, num(g.total), num(g.mean, 1)]))
          + caption("Média por dia") + barList(groups.map(g => ({ label: g.label, value: g.mean })), { format: v => num(v, 1) });
        $("#kdd-transform-side").innerHTML = note(level.time === "month"
          ? "O ritmo semanal sumiu. E fevereiro vende menos que janeiro no total, mas mais por dia: ele tem 28 dias. Escolha soma ou média de acordo com a pergunta."
          : "Agrupar por dia da semana revela o ciclo, mas apaga a evolução entre os meses. Cada nível responde a perguntas diferentes.");
      }

      function renderAge() {
        const bands = generalizeAges(members, level.age);
        $("#kdd-transform-main").innerHTML = table(["Faixa", "Alunos", "Cancelaram", "Taxa"], bands.map(b => [`${b.label} anos`, b.count, b.cancelled, pct(b.rate, 1)]))
          + caption("Taxa de cancelamento por faixa (800 alunos fictícios; barra cheia = 50%)") + barList(bands.map(b => ({ label: b.label, value: b.rate })), { max: 0.5, format: v => pct(v, 1) });
        $("#kdd-transform-side").innerHTML = note({
          two: "Com um corte só, aparece uma diferença, mas não onde ela está.",
          three: "Os cortes em 25 e 60 anos são os mesmos usados para gerar estes dados, e o contraste fica nítido. Em dados reais, ninguém entrega os cortes certos.",
          decades: "Faixas estreitas mostram mais detalhe, com menos gente em cada uma: diferenças pequenas entre vizinhas podem ser acaso."
        }[level.age] ?? "") + note("Experimentar muitos cortes e ficar com o mais chamativo também é procurar até achar. Confirme em dados novos.");
      }

      function renderPlace() {
        const totals = rollUp(LOCATIONS, level.place);
        $("#kdd-transform-main").innerHTML = caption(`Alunos por ${level.place}`) + barList(totals.map(t => ({ label: t.label, value: t.alunos })));
        $("#kdd-transform-side").innerHTML = note("Bairro, cidade e estado formam uma hierarquia de conceitos. Subir um nível reduz o número de categorias e aumenta a contagem de cada uma.")
          + note("Há um “Centro” em três cidades. Agrupar só pelo nome do bairro misturaria lugares diferentes.");
      }

      function render() {
        pressChips(root, "data-kdd-transform", id => id === mode);
        Object.keys(LEVELS).forEach(key => {
          $(`#kdd-levels-${key}`).hidden = key !== mode;
          pressChips(root, `data-kdd-level-${key}`, id => id === level[key]);
        });
        ({ time: renderTime, age: renderAge, place: renderPlace })[mode]();
      }

      onChips(root, "data-kdd-transform", id => { mode = id || mode; render(); });
      Object.keys(LEVELS).forEach(key => onChips(root, `data-kdd-level-${key}`, id => { level[key] = id || level[key]; render(); }));
      return render;
    }
  };
}
