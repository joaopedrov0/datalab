import test from "node:test";
import assert from "node:assert/strict";

import * as E from "../src/engine/preparation.js";
import { kddSpec } from "../src/modules/chapter/chapters/kdd/index.js";
import { SITUATIONS, EXERCISES } from "../src/modules/chapter/chapters/kdd/exercises.js";
import { THEORY_HTML } from "../src/modules/chapter/chapters/kdd/theory.js";

const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
const seeds = n => Array.from({ length: n }, (_, i) => i + 1);

test("Limpeza do cadastro", async (t) => {
  const all = E.CLEANING_STEPS.map(s => s.id);

  await t.test("o código 999 lido como idade leva a média a cerca de 210 anos", () => {
    near(E.cleanMembers([]).report.meanAge, 209.7, 0.05);
    near(E.cleanMembers(["sentinels"]).report.meanAge, 34.33, 0.01);
    near(E.cleanMembers(all).report.meanAge, 35.14, 0.01);
  });

  await t.test("a ordem muda a quantidade de duplicatas removidas", () => {
    const total = E.DIRTY_MEMBERS.length;
    assert.equal(total, 12);
    assert.equal(total - E.cleanMembers(all, { dedupeFirst: true }).report.rows, 1);
    assert.equal(total - E.cleanMembers(all).report.rows, 3);
    assert.equal(E.cleanMembers(all).report.repeatedIds, 0);
    assert.equal(E.cleanMembers(all).report.cities, 3);
  });

  await t.test("regras de integridade e o valor que só o passo seguinte trataria", () => {
    const { flags, report } = E.cleanMembers(all);
    assert.deepEqual(flags.map(f => [f.matricula, f.field]), [["104", "fim"], ["106", "idade"]]);
    assert.equal(report.maxFee, 999);
  });

  await t.test("conversão de números", () => {
    assert.equal(E.parseDecimal("1.234,56"), 1234.56);
    assert.equal(E.parseDecimal("89.90"), 89.9);
    assert.equal(E.parseDecimal(""), null);
    assert.equal(parseFloat("1.234,56"), 1.234);
  });
});

test("Valores ausentes em 200 sorteios", () => {
  const totals = {};
  for (const mechanism of E.MISSING_MECHANISMS.map(m => m.id)) {
    const acc = totals[mechanism] = {};
    for (const seed of seeds(200)) {
      const people = E.incomeSurvey(mechanism, seed);
      for (const { id } of E.IMPUTATION_STRATEGIES) {
        const { stats, truth } = E.imputationReport(people, id);
        const a = acc[id] ??= { bias: 0, stdDown: 0, corrDown: 0, corrUp: 0, under: 0 };
        a.bias += (stats.mean - truth.mean) / 200;
        a.stdDown += stats.std < truth.std;
        a.corrDown += stats.correlation < truth.correlation;
        a.corrUp += stats.correlation > truth.correlation;
        a.under += stats.mean < truth.mean;
      }
    }
  }
  for (const acc of Object.values(totals)) {
    for (const id of ["mean", "median"]) assert.deepEqual([acc[id].stdDown, acc[id].corrDown], [200, 200], id);
    assert.equal(acc.regression.corrUp, 200);
    near(acc.manual.bias, 0);
  }
  assert.ok(Math.abs(totals.random.drop.bias) < 10 && Math.abs(totals.random.mean.bias) < 10);
  for (const mechanism of ["observed", "value"]) {
    for (const id of ["drop", "mean"]) {
      assert.equal(totals[mechanism][id].under, 200, `${mechanism} ${id}`);
      assert.ok(totals[mechanism][id].bias < -360 && totals[mechanism][id].bias > -440, String(totals[mechanism][id].bias));
    }
  }
  assert.ok(Math.abs(totals.observed.regression.bias) < 10);
  assert.ok(Math.abs(totals.value.regression.bias + 100) < 15);
});

test("Valores fora do padrão e suavização", async (t) => {
  await t.test("as regras apontam conjuntos diferentes e o escore z sofre mascaramento", () => {
    assert.equal(E.ROOM_PRICES.length, 24);
    assert.deepEqual(E.flagOutliers(E.ROOM_PRICES, "z"), [2100]);
    assert.deepEqual(E.flagOutliers(E.ROOM_PRICES, "tukey"), [19, 75, 960, 2100]);
    assert.deepEqual(E.flagOutliers(E.ROOM_PRICES, "mad"), [19, 960, 2100]);
    assert.deepEqual(E.flagOutliers(E.ROOM_PRICES, "cluster"), [19, 75, 960, 2100]);
    const fixed = E.applyDecisions(E.ROOM_PRICES, { 2100: "corrigir" });
    assert.deepEqual(E.flagOutliers(fixed, "z"), [960]);
    assert.equal(E.applyDecisions(E.ROOM_PRICES, { 19: "remover" }).length, 23);
  });

  await t.test("faixas de mesma largura e de mesma quantidade", () => {
    assert.deepEqual(E.binValues(E.ROOM_PRICES, 4, "width").map(b => b.values.length), [22, 1, 0, 1]);
    assert.deepEqual(E.binValues(E.ROOM_PRICES, 4, "frequency").map(b => b.values.length), [6, 6, 6, 6]);
    assert.deepEqual(E.smoothBin([9, 20], "mean"), [14.5, 14.5]);
    assert.deepEqual(E.smoothBin([1, 2, 9], "boundaries"), [1, 1, 9]);
    assert.deepEqual(E.smoothBin([1, 2, 9], "median"), [2, 2, 2]);
  });

  await t.test("a regressão refeita sem os dois lançamentos errados", () => {
    const r = E.regressionSmoothing(E.RENTALS);
    assert.deepEqual(r.flagged.map(p => p.x), [58, 95]);
    near(r.all.slope, 15.9, 0.05);
    near(r.robust.slope, 28.3, 0.06);
  });
});

test("Integração", () => {
  assert.equal(E.integrate({ matchKeys: false }).matched, 0);
  const inflated = E.integrate({});
  assert.equal(inflated.contracted, 1030);
  assert.equal(inflated.rows.length, 10);
  const right = E.integrate({ aggregate: true });
  assert.deepEqual([right.contracted, right.rows.length, right.paid], [500, 5, 940]);
  assert.equal(E.integrate({ aggregate: true, join: "inner" }).members, 4);
  assert.equal(E.integrate({ aggregate: true, join: "outer" }).members, 6);
  assert.equal(E.integrate({ aggregate: true, convertUnit: false }).paid, 94000);
  assert.deepEqual(right.conflicts, [15]);
  near(E.redundancyCheck(), 1);
});

test("Exploração: sinal das correlações e média por grupo", () => {
  const rows = E.studentSurvey();
  assert.equal(rows.length, 300);
  const absolute = E.targetCorrelations(rows, "absolute");
  assert.deepEqual(absolute.slice(0, 2).map(v => v.id), ["autoestima", "sono"]);
  near(absolute[0].r, -0.80, 0.005);
  near(absolute[1].r, -0.73, 0.005);
  for (const seed of seeds(100)) {
    const survey = E.studentSurvey(seed);
    const signedTop = E.targetCorrelations(survey).slice(0, 5).map(v => v.id);
    assert.ok(E.targetCorrelations(survey, "absolute").slice(0, 3).some(v => v.r < 0 && !signedTop.includes(v.id)), `seed ${seed}`);
    assert.equal(E.groupScores(survey, "raw")[0].group, "Psicológicos");
    assert.equal(E.groupScores(survey, "aligned")[0].group, "Acadêmicos");
  }
  const description = E.describeColumn(rows.map(r => r.sono));
  assert.equal(description.count + description.nulls, 300);
});

test("Transformação", async (t) => {
  await t.test("fevereiro tem total menor e média diária maior que janeiro", () => {
    const [january, february] = E.aggregateSales(E.dailySales(), "month");
    assert.ok(february.total < january.total && february.mean > january.mean);
    assert.equal(E.dailySales().length, 90);
  });

  await t.test("generalizar preserva as contagens", () => {
    const members = E.gymAges();
    for (const scheme of E.AGE_SCHEMES) assert.equal(E.generalizeAges(members, scheme.id).reduce((s, b) => s + b.count, 0), members.length);
    for (const level of ["bairro", "cidade", "estado"]) assert.equal(E.rollUp(E.LOCATIONS, level).reduce((s, b) => s + b.alunos, 0), 198);
    assert.equal(E.LOCATIONS.filter(l => l.bairro === "Centro").length, 3);
  });

  await t.test("o vizinho mais parecido depende da escala", () => {
    const nearest = (method, extreme) => E.neighbourByScale(extreme ? [...E.CUSTOMERS, E.EXTREME_CUSTOMER] : E.CUSTOMERS, E.QUERY_CUSTOMER, method).nearest;
    assert.equal(nearest("none", false).age, 58);
    for (const method of ["minmax", "symmetric", "z", "robust"]) assert.equal(nearest(method, false).name, "A", method);
    for (const method of ["minmax", "symmetric", "z"]) assert.notEqual(nearest(method, true).name, "A", method);
    assert.equal(nearest("robust", true).name, "A");
  });

  await t.test("min-max, escore z e one-hot", () => {
    const values = [4, 6, 8, 10, 52];
    near(E.fitScaling(values, "minmax")(10), 0.125);
    near(E.fitScaling(values, "symmetric")(28), 0);
    near(E.fitScaling([1, 3], "z")(3), 1);
    const encoded = E.oneHot([{ c: "b" }, { c: "a" }], "c");
    assert.deepEqual(encoded.rows, [{ c_a: 0, c_b: 1 }, { c_a: 1, c_b: 0 }]);
    assert.deepEqual(E.oneHot([{ c: "b" }, { c: "a" }], "c", { dropFirst: true }).columns, ["c_b"]);
  });
});

test("Atributos", () => {
  const rows = E.loanBook();
  const r = Object.fromEntries(E.attributeRelevance(rows).map(a => [a.id, a.r]));
  assert.equal(E.attributeRelevance(rows)[0].id, "dias_cobranca");
  near(r.renda, 0, 0.01);
  near(r.parcela, 0.45, 0.005);
  near(r.comprometimento, 0.71, 0.005);
  near(r.dias_cobranca, 0.83, 0.005);
  const pca = E.principalComponents(rows, "renda", "limite");
  near(pca.r, 0.93, 0.005);
  near(pca.explained, 0.965, 0.002);
});

test("Dados de viagens", () => {
  const prepared = E.travelFeatures(E.travelTyped(E.travelRaw()));
  assert.equal(prepared.length, 240);
  assert.equal(E.normalizeColumnName("Período - Data de início"), "periodo_data_de_inicio");
  assert.equal(E.parseBrDate("31/02/2019"), null);
  assert.equal(prepared.filter(r => !r.data).length, 2);
  assert.equal(prepared.find(r => !r.data).ano_mes, null);
  const all = E.travelSummary(E.travelFilter(prepared));
  const ranged = E.travelSummary(E.travelFilter(prepared, { range: true }));
  assert.deepEqual([all.trips, ranged.trips], [219, 166]);
  near(all.median, 806, 1);
  near(ranged.median, 1081, 1);
  near(all.total, 251000, 500);
  near(ranged.total, 229000, 500);
  near(all.byAgency.reduce((s, a) => s + a.total, 0), all.total, 1e-6);
});

test("Diagnóstico das passagens: describe, ausentes e situação", () => {
  const p = E.travelProfile(E.travelFeatures(E.travelTyped(E.travelRaw())));
  assert.equal(p.describe.count, 240);
  near(p.describe.mean, 1052, 1);
  near(p.describe.median, 753, 1);
  near(p.describe.std, 1234, 1);
  assert.equal(p.describe.q1, 0);
  assert.deepEqual(p.nulls.filter(n => n.count).map(n => [n.column, n.count]), [["data", 2]]);
  assert.deepEqual(p.status.map(s => [s.label, s.count]), [["Realizada", 221], ["Não realizada", 19]]);
  assert.equal(E.histogramCounts(p.values, 0, p.describe.max, 30).reduce((a, b) => a + b, 0), 240);
});

test("Vazamento na seleção de atributos", () => {
  const summary = E.summarizeSelection(E.LEAK_SEEDS);
  near(summary.leaked.test, 0.86, 0.0006);
  near(summary.honest.test, 0.505, 0.0006);
  near(summary.leaked.fresh, 0.498, 0.001);
  assert.ok(summary.runs.every(run => run.leaked.test > run.honest.test));
  const fewer = E.summarizeSelection(E.LEAK_SEEDS.slice(0, 40), { ...E.NOISE_SETUP, columns: 100 });
  near(fewer.leaked.test, 0.75, 0.005);
  near(fewer.honest.test, 0.48, 0.005);
});

test("Vazamento de mediana e escala não tem vantagem consistente neste cenário", () => {
  const first = E.summarizePreprocessing(E.LEAK_SEEDS);
  near(first.leaked, 0.712, 0.0006);
  near(first.honest, 0.708, 0.0006);
  assert.deepEqual([first.higher, first.lower, first.equal], [24, 21, 55]);
  near(first.maxGap, 0.2);
  const more = E.summarizePreprocessing(Array.from({ length: 1000 }, (_, i) => i + 101));
  near(more.leaked, 0.719, 0.0006);
  near(more.honest, 0.722, 0.0006);
});

test("Avaliação de padrões", () => {
  const patterns = Object.fromEntries(E.candidatePatterns().map(p => [p.id, p]));
  assert.deepEqual(Object.values(patterns).filter(p => Object.values(p.checks).every(Boolean)).map(p => p.id), ["visits"]);
  near(patterns.trivia.found.lift, 1.61, 0.005);
  near(patterns.trivia.confirmed.lift, 0.94, 0.005);
  let noise = 0, planted = 0;
  for (const seed of seeds(100)) {
    const byId = Object.fromEntries(E.candidatePatterns(E.gymHistory(seed)).map(p => [p.id, p]));
    noise += byId.trivia.checks.valid;
    planted += byId.visits.checks.valid;
  }
  assert.deepEqual([noise, planted], [16, 100]);
});

test("Composição, ids e exercícios", () => {
  const { stations } = kddSpec();
  const stageIds = stations.map(s => s.stage.match(/id="([a-z0-9-]+-stage)"/)?.[1]);
  assert.equal(new Set(stageIds).size, stations.length);
  assert.ok(stageIds.every(id => id?.startsWith("kdd-")));
  assert.ok(stations.every(s => s.id.startsWith("kdd-")));

  const markup = stations.map(s => `<section id="${s.id}">${s.intro}${s.stage}</section>`).join("") + THEORY_HTML;
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, "ids repetidos");
  assert.ok(ids.every(id => /^(kdd-|sec-kdd-)/.test(id)), ids.filter(id => !/^(kdd-|sec-kdd-)/.test(id)).join());

  for (const questions of [SITUATIONS, EXERCISES]) {
    for (const q of questions) {
      assert.ok(Number.isInteger(q.answer) && q.options[q.answer] && q.explanation, q.prompt);
      assert.equal(new Set(q.options).size, q.options.length, q.prompt);
    }
    assert.equal(new Set(questions.map(q => q.answer)).size, 4, "posições variadas");
  }
});

test("Teoria: delimitadores e comandos do KaTeX", () => {
  const prose = THEORY_HTML.replace(/<pre[\s\S]*?<\/pre>/g, "").replace(/<code>[\s\S]*?<\/code>/g, "");
  const blocks = prose.split("$$");
  assert.equal(blocks.length % 2, 1, "$$ sem par");
  assert.equal(prose.replace(/\$\$[\s\S]*?\$\$/g, "").split("$").length % 2, 1, "$ sem par");
  // Uma barra simples viraria caractere de controle ou sumiria.
  assert.ok(!/[\f\t\v\b\r]/.test(THEORY_HTML.replace(/\r\n/g, "\n")), "caractere de controle");
  for (const [, math] of prose.matchAll(/\$\$?([^$]+)\$\$?/g)) {
    assert.ok(!/(^|[^\\a-zA-Z])(frac|sqrt|sum|bar|tilde|text|approx|qquad|times|mu|sigma|min|max)(?![a-zA-Z])/.test(math.replace(/_\{\\(min|max)\}/g, "")), math);
  }
  // Vale para a string final: duas barras seguidas viram quebra de linha no KaTeX, sem erro visível.
  const markup = THEORY_HTML + kddSpec().stations.map(s => s.intro + s.stage).join("") + JSON.stringify([SITUATIONS, EXERCISES]);
  assert.ok(!markup.includes("\\\\"), "barra dupla em tempo de execução");
  const sections = [...THEORY_HTML.matchAll(/<h3[^>]*>(\d+)\./g)].map(m => Number(m[1]));
  assert.deepEqual(sections, sections.map((_, i) => i + 1));
});

// DOM falso como o de tests/render.node.test.js.
class MockElement {
  constructor() { this.innerHTML = ""; this.textContent = ""; this.className = ""; this.style = {}; this.attributes = {}; }
  querySelector() { return new MockElement(); }
  querySelectorAll() { return [new MockElement()]; }
  addEventListener() {}
  setAttribute(k, v) { this.attributes[k] = v; }
  getAttribute(k) { return this.attributes[k] || ""; }
  appendChild(child) { return child; }
  classList = { add() {}, remove() {}, toggle: () => false, contains: () => false };
  closest() { return null; }
  getContext() { return {}; }
}

test("Cada estação monta e redesenha com um DOM falso", () => {
  globalThis.window ??= { renderMathInElement() {} };
  globalThis.document ??= { createElement: () => new MockElement(), body: new MockElement(), addEventListener() {} };
  for (const station of kddSpec().stations) {
    const render = station.setup(new MockElement(), {});
    assert.doesNotThrow(() => { render(); render(); }, station.id);
  }
});

// Guarda os elementos e os ouvintes para percorrer as opções de cada estação.
function interactiveRoot(stationHtml) {
  const elements = new Map();
  const buttons = new Map();
  const track = element => {
    element.listeners = {};
    element.addEventListener = (type, handler) => { element.listeners[type] = handler; };
    return element;
  };
  const root = new MockElement();
  root.querySelector = selector => {
    if (!elements.has(selector)) elements.set(selector, track(new MockElement()));
    return elements.get(selector);
  };
  root.querySelectorAll = selector => {
    const attribute = selector.match(/^\[([a-z0-9-]+)\]$/)?.[1];
    if (!attribute) return [];
    if (!buttons.has(attribute)) {
      buttons.set(attribute, [...stationHtml.matchAll(new RegExp(`${attribute}="([^"]*)"`, "g"))].map(([, value]) => {
        const button = track(new MockElement());
        button.attributes[attribute] = value;
        return button;
      }));
    }
    return buttons.get(attribute);
  };
  return { root, elements, buttons };
}

test("Todas as opções dos botões e caixas desenham sem valores inválidos", () => {
  for (const station of kddSpec().stations) {
    const { root, elements, buttons } = interactiveRoot(station.stage);
    const render = station.setup(root, {});
    render();
    const check = where => {
      for (const [selector, element] of elements) {
        assert.ok(!/NaN(?!T|”)|undefined|Infinity|\[object/.test(element.innerHTML), `${station.id} ${where} ${selector}: ${element.innerHTML.match(/.{0,80}(NaN|undefined|Infinity|\[object).{0,40}/)?.[0]}`);
      }
    };
    check("inicial");
    // Duas voltas, para cruzar as escolhas de grupos diferentes.
    for (let round = 0; round < 2; round++) {
      for (const [attribute, list] of [...buttons]) {
        for (const button of list) {
          button.listeners.click?.();
          check(`${attribute}=${button.getAttribute(attribute)}`);
          for (const [selector, element] of [...elements]) {
            element.listeners.change?.({ target: { checked: round === 0 } });
            if (selector === "#kdd-leak-draw" || selector === "#kdd-out-reset") element.listeners.click?.();
            check(selector);
          }
        }
      }
    }
  }
});
