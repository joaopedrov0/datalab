// Estação interativa: preparar um arquivo de viagens, do texto à tabela pronta.

import {
  TRAVEL_HEADERS, normalizeColumnName, travelRaw, travelTyped, travelFeatures, travelFilter, travelSummary, travelProfile, histogramCounts, oneHot
} from "../../../../../engine/preparation.js";
import { intro, stage, chipGroup, checkbox, onChips, pressChips, card, note, caption, table, barList, num, pct, svg, scale, text, boxShape, INDIGO, GREEN, GRAY } from "../ui.js";

export const TRAVEL_STEPS = [
  { id: "raw", label: "1. Ler" },
  { id: "names", label: "2. Nomes" },
  { id: "types", label: "3. Tipos" },
  { id: "features", label: "4. Criar colunas" },
  { id: "explore", label: "5. Explorar" },
  { id: "filter", label: "6. Selecionar" },
  { id: "encode", label: "7. One-hot" },
  { id: "answers", label: "8. Responder" }
];

const dateText = d => (d ? `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}` : `<span class="text-amber-700 dark:text-amber-400">NaT</span>`);
const SHORT_HEADERS = ["id", "situação", "órgão", "destino", "início", "passagens"];

// Histograma e boxplot das passagens, no mesmo eixo horizontal.
function distribution(profile) {
  const W = 640, H = 210, base = 130, bins = 30;
  const top = profile.describe.max;
  const counts = histogramCounts(profile.values, 0, top, bins);
  const tallest = Math.max(...counts);
  const x = scale(0, top, 14, W - 14);
  return svg(W, H, "Histograma e boxplot dos valores das passagens",
    counts.map((c, i) => {
      const h = (c / tallest) * (base - 16);
      return `<rect x="${x(i * top / bins) + 1}" y="${base - h}" width="${(W - 28) / bins - 2}" height="${h}" fill="${INDIGO}" />`;
    }).join("")
    + `<line x1="14" x2="${W - 14}" y1="${base}" y2="${base}" stroke="${GRAY}" />`
    + text(W - 14, 14, `maior barra: ${tallest} linhas`, { anchor: "end", size: 12 })
    + boxShape(profile.box, x, 146, 28)
    + [0, 0.25, 0.5, 0.75, 1].map(t => text(x(t * top), H - 8, num(t * top), { anchor: t === 0 ? "start" : t === 1 ? "end" : "middle", size: 12 })).join(""));
}

export function travelStation() {
  return {
    id: "kdd-viagens",
    title: "Preparar dados de viagens a serviço",
    intro: intro("Quanto se gasta com passagens por órgão e por cidade, e quantas viagens há por mês? As 240 linhas são fictícias, no estilo de um CSV de portal de transparência (separador ponto e vírgula, vírgula decimal). Avance pelos passos."),
    stage: stage("kdd-viagens-stage",
      chipGroup("data-kdd-travel", TRAVEL_STEPS, "Passo") + checkbox("kdd-travel-range", "Manter só passagens de 200 a 5.000"),
      `<div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div id="kdd-travel-main" class="fit-col fit-scroll lg:col-span-8 overflow-x-auto space-y-2" aria-live="polite"></div>
        <div id="kdd-travel-side" class="fit-col fit-scroll lg:col-span-4 space-y-2"></div>
      </div>`),
    setup(root) {
      const $ = selector => root.querySelector(selector);
      const raw = travelRaw();
      const typed = travelTyped(raw);
      const prepared = travelFeatures(typed);
      let stepId = "raw";
      let range = false;

      const views = {
        raw: () => ({
          main: `<pre class="chapter-code" style="font-size:0.6875rem"><code>${[TRAVEL_HEADERS.join(";"), ...raw.slice(0, 6).map(r => r.join(";"))].join("\n")}\n... (${raw.length} linhas de dados)</code></pre>`,
          side: note("Na leitura, é preciso informar o separador, a vírgula decimal e a codificação. Nesta simulação, tudo ainda é texto.")
            + note("Primeiro diagnóstico: dimensões, primeiras linhas, tipos, ausentes e se as colunas esperadas existem.")
        }),
        names: () => ({
          main: table(["Nome original", "Nome padronizado"], TRAVEL_HEADERS.map(h => [h, `<code>${normalizeColumnName(h)}</code>`])),
          side: note("Sem acentos, em minúsculas e com _ no lugar de espaços e símbolos, o código fica menos frágil.")
            + note("Ao procurar uma coluna por palavras-chave, confira o que foi encontrado. Uma busca tolerante demais pode pegar a coluna errada sem avisar.")
        }),
        types: () => ({
          main: table(SHORT_HEADERS, typed.slice(0, 6).map(r => [r.id, r.situacao, r.orgao, r.destino, dateText(r.data), num(r.valor, 2)])),
          side: note(`“1.234,56” vira ${num(typed[0].valor, 2)}: primeiro sai o ponto de milhar, depois a vírgula vira ponto. Converter o texto direto, com parseFloat, daria ${parseFloat("1.234,56")}.`)
            + note(`“31/02/2019” não existe e campo vazio não é data: os dois viram NaT, a data ausente. Linhas assim: ${typed.filter(r => !r.data).length}.`)
        }),
        features: () => ({
          main: table(["id", "início", "mês", "ano_mes", "alta_temporada"], prepared.slice(0, 6).map(r => [r.id, dateText(r.data), r.mes ?? "∅", r.ano_mes ?? "∅", r.alta_temporada ?? "∅"])),
          side: note("Da data saem o mês, a chave ano-mês para séries e um indicador de alta temporada (janeiro, julho e dezembro, uma hipótese a testar). Isso é engenharia de atributos.")
            + note("Data ausente deve continuar ausente nas colunas derivadas. Cuidado ao converter datas em texto: um ausente pode virar a palavra “NaT”, que já não conta como ausente.")
        }),
        explore: () => {
          const rows = range ? prepared.filter(r => r.valor >= 200 && r.valor <= 5000) : prepared;
          const p = travelProfile(rows);
          const d = p.describe;
          return {
            main: caption(`Histograma (30 faixas) e boxplot do valor das passagens, em reais: ${num(rows.length)} linhas ${range ? "com valor de 200 a 5.000" : "lidas"}.`)
              + distribution(p)
              + `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>${table(["describe()", "passagens"], [["count", num(d.count)], ["mean", num(d.mean, 2)], ["std", num(d.std, 2)], ["min", num(d.min, 2)], ["25%", num(d.q1, 2)], ["50%", num(d.median, 2)], ["75%", num(d.q3, 2)], ["max", num(d.max, 2)]])}</div>
                  <div>${table(["Coluna", "Ausentes"], p.nulls.map(n => [n.column, n.count]))}</div>
                  <div>${table(["Situação", "Linhas", "%"], p.status.map(s => [s.label, s.count, pct(s.share, 1)]))}</div>
                </div>`,
            side: note(range
                ? "Sem os zeros e os maiores valores, a forma do miolo aparece melhor. A mediana sobe, porque o recorte tirou muita coisa de baixo."
                : "A distribuição tem cauda longa: a média supera a mediana. O primeiro quartil é 0, pois mais de um quarto das linhas não tem passagem. Marque a faixa para comparar.")
              + note("Antes de resumir, conte os ausentes por coluna e veja a distribuição das categorias, em contagem e em percentual.")
          };
        },
        filter: () => {
          const base = travelFilter(prepared);
          const kept = travelFilter(prepared, { range });
          const before = travelSummary(base);
          const after = travelSummary(kept);
          return {
            main: `<div class="grid grid-cols-2 lg:grid-cols-4 gap-2">
                ${card("Linhas lidas", num(prepared.length))}
                ${card("Realizadas, com data", num(base.length))}
                ${card("Com passagem zero", num(base.filter(r => r.valor === 0).length), "entre as realizadas")}
                ${card("Linhas usadas agora", num(kept.length))}
              </div>`
              + table(["Passagens (reais)", "Sem filtro de faixa", range ? "Com a faixa" : "Em uso"], [
                ["Total gasto", num(before.total), num(after.total)],
                ["Média por viagem", num(before.mean), num(after.mean)],
                ["Mediana por viagem", num(before.median), num(after.median)]
              ]),
            side: note("Selecionar é recuperar o que a pergunta pede: aqui, viagens realizadas e com data, e só as colunas necessárias. Em uma base real, ficariam de fora também tabelas e arquivos irrelevantes.")
              + note("A faixa de 200 a 5.000 melhora a leitura de um histograma, mas retira zeros e viagens caras que existiram. Para responder quanto se gastou, ela diminui o total. Informe sempre o filtro usado.")
          };
        },
        encode: () => {
          const sample = travelFilter(prepared, { range }).slice(0, 6).map(r => ({ id: r.id, orgao: r.orgao.replace("Ministério ", "Min_"), mes: r.mes }));
          const encoded = oneHot(sample, "orgao");
          const destinations = new Set(prepared.map(r => r.destino)).size;
          return {
            main: table(["id", "órgão"], sample.map(r => [r.id, r.orgao]), { title: "Antes: uma coluna de texto" })
              + table(["id", "mês", ...encoded.columns], encoded.rows.map(r => [r.id, r.mes, ...encoded.columns.map(c => r[c])]), { title: "Depois: uma coluna 0/1 para cada categoria presente nesta amostra" }),
            side: note("One-hot representa uma categoria sem inventar ordem entre os valores, o que ocorreria com os códigos 1, 2 e 3.")
              + note(`Com drop_first, uma das colunas é omitida, porque pode ser deduzida das outras. Isso importa sobretudo em modelos lineares com intercepto. Aqui há ${destinations} destinos; em uma base real, milhares de destinos gerariam milhares de colunas.`)
          };
        },
        answers: () => {
          const s = travelSummary(travelFilter(prepared, { range }));
          return {
            main: caption("Gasto com passagens por órgão") + barList(s.byAgency.map(a => ({ label: a.label, value: a.total })))
              + caption("Gasto com passagens por cidade de destino") + barList(s.byCity.map(a => ({ label: a.label, value: a.total })))
              + caption("Viagens por mês") + barList(s.byMonth.map(a => ({ label: a.label, value: a.trips })), { color: GREEN }),
            side: card("Viagens consideradas", num(s.trips)) + card("Total em passagens", num(s.total), "reais")
              + note("As três perguntas se respondem com agrupamento, soma e contagem: não é preciso um algoritmo de mineração. A mesma base preparada pode depois alimentar um modelo, assunto de outros capítulos.")
          };
        }
      };

      function render() {
        pressChips(root, "data-kdd-travel", id => id === stepId);
        const { main, side } = views[stepId]();
        $("#kdd-travel-main").innerHTML = main;
        $("#kdd-travel-side").innerHTML = side;
      }

      onChips(root, "data-kdd-travel", id => { stepId = id || stepId; render(); });
      $("#kdd-travel-range").addEventListener("change", e => { range = e.target.checked; render(); });
      return render;
    }
  };
}
