// Preparação de dados: limpeza, ausentes, valores fora do padrão, integração, transformação,
// exploração, atributos, vazamento e avaliação de padrões. Cálculos puros e determinísticos.

import { createSeededRng } from "./decisionTree.js";
import { shuffle } from "./validation.js";
import { mean, median, stdDev, quantile } from "./stats.js";

// ---------- Utilidades ----------

export function seededRandom(seed) {
  const rng = createSeededRng(seed);
  // As primeiras saídas do gerador ainda dependem pouco da semente.
  for (let i = 0; i < 5; i++) rng();
  const normal = (mu = 0, sigma = 1) => mu + sigma * Math.sqrt(-2 * Math.log(Math.max(1e-9, rng()))) * Math.cos(2 * Math.PI * rng());
  return {
    next: rng,
    normal,
    int: (min, max) => min + Math.floor(rng() * (max - min + 1)),
    pick: items => items[Math.floor(rng() * items.length)]
  };
}

const sum = values => values.reduce((total, v) => total + v, 0);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const isMissing = v => v === null || v === undefined;

// Pearson sem arredondamento (a versão de stats.js arredonda para três casas).
export function correlation(x, y) {
  const mx = mean(x);
  const my = mean(y);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < x.length; i++) {
    num += (x[i] - mx) * (y[i] - my);
    dx += (x[i] - mx) ** 2;
    dy += (y[i] - my) ** 2;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0;
}

export function linearFit(points) {
  const mx = mean(points.map(p => p.x));
  const my = mean(points.map(p => p.y));
  const den = sum(points.map(p => (p.x - mx) ** 2));
  const slope = den ? sum(points.map(p => (p.x - mx) * (p.y - my))) / den : 0;
  return { slope, intercept: my - slope * mx, predict: x => my + slope * (x - mx) };
}

// ---------- 1. Base suja: diagnóstico e limpeza ----------

export const REFERENCE_YEAR = 2025;

const member = (matricula, nome, cidade, nascimento, idade, mensalidade, plano, inicio, fim = "") =>
  ({ matricula, nome, cidade, nascimento, idade, mensalidade, plano, inicio, fim });

// Cadastro fictício de uma rede de academias, com os defeitos plantados.
export const DIRTY_MEMBERS = [
  member("101", "Ana Lima", "Campinas", "1997", "28", "99,90", "Mensal", "2024-03-10"),
  member("102", "Bruno Reis", "campinas ", "1990", "35", "89,90", "anual", "2023-08-01"),
  member("103", "Carla Dias", "Sorocaba", "1985", "999", "99,90", "Mensal", "2024-01-15"),
  member("104", "Davi Alves", "SOROCABA", "2002", "23", "99,90", "mensal", "2024-06-02", "2024-02-20"),
  member("101", "Ana Lima", "Campinas", "1997", "28", "99,90", "Mensal", "2024-03-10"),
  member("105", "Elisa Prado", "Jundiaí", "1979", "46", "N/A", "Anual", "2022-11-05"),
  member("106", "Fábio Nunes", "Jundiai", "2000", "52", "89,90", "Anual", "2023-02-18"),
  member("102", "Bruno Reis", "Campinas", "1990", "35", "89.90", "Anual", "2023-08-01"),
  member("107", "Gisele Rocha", "", "1993", "32", "99,90", "M", "2024-09-09"),
  member("108", "Hugo Matos", "Sorocaba", "1968", "", "89,90", "Anual", "2021-05-30"),
  member("103", "Carla Dias", "sorocaba", "1985", "999", "99,90", "mensal", "2024-01-15"),
  member("109", "Iara Souza", "Campinas", "1995", "30", "999,00", "Mensal", "2025-01-07")
];

export const MEMBER_FIELDS = ["matricula", "nome", "cidade", "nascimento", "idade", "mensalidade", "plano", "inicio", "fim"];

export const CLEANING_STEPS = [
  { id: "sentinels", label: "Códigos de ausência viram ausente", detail: "999, N/A e campo vazio passam a ser o mesmo “sem valor”." },
  { id: "types", label: "Converter texto em número", detail: "“99,90” e “89.90” viram números." },
  { id: "categories", label: "Padronizar categorias", detail: "Um nome único para cada cidade e cada plano." },
  { id: "duplicates", label: "Remover duplicatas", detail: "Apaga linhas iguais em todos os campos." },
  { id: "rules", label: "Aplicar regras de integridade", detail: "Idade coerente com o nascimento; fim depois do início." }
];

const CITY_NAMES = { campinas: "Campinas", sorocaba: "Sorocaba", jundiai: "Jundiaí" };
const PLAN_NAMES = { mensal: "Mensal", m: "Mensal", anual: "Anual" };
const MISSING_CODES = new Set(["", "N/A", "999"]);

export const stripAccents = text => String(text).normalize("NFD").replace(/[̀-ͯ]/g, "");

// Aceita "1.234,56", "99,90" e "89.90".
export function parseDecimal(text) {
  const value = String(text).trim();
  if (!value) return null;
  const normalized = value.includes(",") ? value.replace(/\./g, "").replace(",", ".") : value;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function standardizeCategories(row) {
  const city = stripAccents(row.cidade || "").trim().toLowerCase();
  const plan = String(row.plano || "").trim().toLowerCase();
  return { ...row, cidade: CITY_NAMES[city] ?? row.cidade, plano: PLAN_NAMES[plan] ?? row.plano };
}

const rowKey = row => JSON.stringify(MEMBER_FIELDS.map(f => row[f]));

export function removeDuplicates(rows) {
  const seen = new Set();
  return rows.filter(row => {
    const key = rowKey(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function ruleViolations(row) {
  const issues = [];
  const age = parseDecimal(row.idade ?? "");
  const missingCode = MISSING_CODES.has(String(row.idade ?? ""));
  if (age !== null && !missingCode && Math.abs(REFERENCE_YEAR - Number(row.nascimento) - age) > 1) {
    issues.push({ field: "idade", message: "idade não combina com o ano de nascimento" });
  }
  if (row.fim && row.fim < row.inicio) issues.push({ field: "fim", message: "fim antes do início" });
  return issues;
}

// Aplica os passos escolhidos na ordem canônica. "dedupeFirst" antecipa a remoção de duplicatas.
export function cleanMembers(enabled, { dedupeFirst = false } = {}) {
  const on = new Set(enabled);
  let rows = DIRTY_MEMBERS.map(row => ({ ...row }));
  const flags = [];
  const dedupe = () => {
    if (on.has("duplicates")) rows = removeDuplicates(rows);
  };
  if (dedupeFirst) dedupe();
  if (on.has("sentinels")) {
    rows = rows.map(row => Object.fromEntries(Object.entries(row).map(([k, v]) =>
      [k, k !== "fim" && MISSING_CODES.has(String(v).trim()) ? null : v])));
  }
  if (on.has("types")) {
    rows = rows.map(row => ({
      ...row,
      idade: isMissing(row.idade) ? null : parseDecimal(row.idade),
      mensalidade: isMissing(row.mensalidade) || row.mensalidade === "N/A" ? null : parseDecimal(row.mensalidade)
    }));
  }
  if (on.has("categories")) rows = rows.map(standardizeCategories);
  if (!dedupeFirst) dedupe();
  if (on.has("rules")) {
    rows.forEach(row => ruleViolations(row).forEach(issue => flags.push({ matricula: row.matricula, ...issue })));
  }
  return { rows, flags, report: memberReport(rows) };
}

// Um resumo no estilo de info() e describe(): o que é número, o que falta, o que se repete.
export function memberReport(rows) {
  const numericAges = rows.map(r => r.idade).filter(v => typeof v === "number");
  const numericFees = rows.map(r => r.mensalidade).filter(v => typeof v === "number");
  const nonNull = Object.fromEntries(MEMBER_FIELDS.map(f => [f, rows.filter(r => !isMissing(r[f])).length]));
  const ages = rows.map(r => parseDecimal(r.idade ?? "")).filter(v => v !== null);
  return {
    rows: rows.length,
    nonNull,
    cities: new Set(rows.map(r => r.cidade).filter(v => !isMissing(v))).size,
    plans: new Set(rows.map(r => r.plano).filter(v => !isMissing(v))).size,
    repeatedIds: rows.length - new Set(rows.map(r => r.matricula)).size,
    meanAge: ages.length ? mean(ages) : null,
    agesAreNumbers: numericAges.length > 0 && numericAges.length === rows.filter(r => !isMissing(r.idade)).length,
    meanFee: numericFees.length ? mean(numericFees) : null,
    maxFee: numericFees.length ? Math.max(...numericFees) : null
  };
}

// ---------- 2. Valores ausentes ----------

export const MISSING_MECHANISMS = [
  { id: "random", label: "Ao acaso", detail: "qualquer pessoa pode deixar a renda em branco, com a mesma chance" },
  { id: "observed", label: "Depende da experiência", detail: "quem tem mais anos de experiência omite mais; a experiência está registrada" },
  { id: "value", label: "Depende da própria renda", detail: "quanto maior a renda, maior a chance de omiti-la" }
];

export function incomeSurvey(mechanism = "random", seed = 7, n = 150) {
  const r = seededRandom(seed);
  const people = Array.from({ length: n }, (_, id) => {
    const years = Math.round(r.next() * 25);
    const income = Math.round((2500 + 220 * years + r.normal(0, 900)) / 10) * 10;
    return { id, years, income, group: years < 5 ? "Júnior" : years < 12 ? "Pleno" : "Sênior" };
  });
  const rank = new Map([...people].sort((a, b) => a.income - b.income).map((p, i) => [p.id, i / (n - 1)]));
  return people.map(p => {
    const chance = mechanism === "observed" ? 0.05 + 0.55 * (p.years / 25)
      : mechanism === "value" ? 0.05 + 0.55 * rank.get(p.id)
        : 0.3;
    return { ...p, missing: r.next() < chance };
  });
}

export const IMPUTATION_STRATEGIES = [
  { id: "drop", label: "Ignorar registros" },
  { id: "manual", label: "Preencher manualmente" },
  { id: "constant", label: "Constante global (0)" },
  { id: "mean", label: "Média" },
  { id: "median", label: "Mediana" },
  { id: "group", label: "Média do grupo" },
  { id: "regression", label: "Valor mais provável" }
];

export function impute(people, strategy) {
  const known = people.filter(p => !p.missing);
  const incomes = known.map(p => p.income);
  const fit = linearFit(known.map(p => ({ x: p.years, y: p.income })));
  const groupMeans = Object.fromEntries(["Júnior", "Pleno", "Sênior"].map(g => {
    const members = known.filter(p => p.group === g).map(p => p.income);
    return [g, members.length ? mean(members) : mean(incomes)];
  }));
  const overallMean = mean(incomes);
  const overallMedian = median(incomes);
  const filler = {
    manual: p => p.income,
    constant: () => 0,
    mean: () => overallMean,
    median: () => overallMedian,
    group: p => groupMeans[p.group],
    regression: p => fit.predict(p.years)
  }[strategy];
  if (strategy === "drop") return known.map(p => ({ ...p, value: p.income, filled: false }));
  if (!filler) throw new Error(`Estratégia desconhecida: ${strategy}`);
  return people.map(p => ({ ...p, value: p.missing ? filler(p) : p.income, filled: p.missing }));
}

export function describePairs(rows) {
  const y = rows.map(p => p.value);
  return { n: rows.length, mean: mean(y), std: stdDev(y), correlation: correlation(rows.map(p => p.years), y) };
}

export function imputationReport(people, strategy) {
  const rows = impute(people, strategy);
  const truth = describePairs(people.map(p => ({ ...p, value: p.income })));
  const filled = rows.filter(p => p.filled);
  return {
    rows,
    truth,
    stats: describePairs(rows),
    missing: people.filter(p => p.missing).length,
    meanError: filled.length ? mean(filled.map(p => Math.abs(p.value - p.income))) : null
  };
}

// ---------- 3. Valores fora do padrão ----------

// Diárias fictícias (em reais) anunciadas para quartos de uma mesma região.
export const ROOM_PRICES = [
  182, 196, 205, 214, 188, 229, 241, 19, 233, 252, 199, 268,
  221, 2100, 247, 275, 288, 209, 960, 262, 301, 238, 315, 75
];

export const PRICE_FACTS = {
  2100: { verdict: "erro", fix: 210, note: "O anúncio original diz 210. Um zero foi digitado a mais." },
  19: { verdict: "erro", fix: 190, note: "O anúncio original diz 190. Faltou um zero." },
  960: { verdict: "legítimo", fix: 960, note: "Suíte com sala e vista: o preço está certo. É outro tipo de produto." },
  75: { verdict: "legítimo", fix: 75, note: "Cama em quarto coletivo: o preço está certo." }
};

export function boxStats(values, factor = 1.5) {
  const q1 = quantile(values, 0.25);
  const q3 = quantile(values, 0.75);
  const iqr = q3 - q1;
  const low = q1 - factor * iqr;
  const high = q3 + factor * iqr;
  const inside = values.filter(v => v >= low && v <= high);
  return {
    q1, median: median(values), q3, iqr, low, high,
    whiskerLow: Math.min(...inside),
    whiskerHigh: Math.max(...inside),
    outliers: values.filter(v => v < low || v > high).sort((a, b) => a - b)
  };
}

export function describeColumn(values) {
  const present = values.filter(v => !isMissing(v));
  return {
    count: present.length,
    nulls: values.length - present.length,
    mean: mean(present),
    std: stdDev(present),
    min: Math.min(...present),
    q1: quantile(present, 0.25),
    median: median(present),
    q3: quantile(present, 0.75),
    max: Math.max(...present)
  };
}

// Agrupamento em uma dimensão: um novo grupo começa quando o salto entre vizinhos passa de maxGap.
export function gapClusters(values, maxGap) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.reduce((groups, v) => {
    const last = groups[groups.length - 1];
    if (last && v - last[last.length - 1] <= maxGap) last.push(v);
    else groups.push([v]);
    return groups;
  }, []);
}

export const OUTLIER_METHODS = [
  { id: "z", label: "Escore z", rule: "|z| acima de 3, com média e desvio padrão" },
  { id: "tukey", label: "Quartis (boxplot)", rule: "além de 1,5 × IQR a partir dos quartis" },
  { id: "mad", label: "Escore robusto", rule: "|z modificado| acima de 3,5, com mediana e MAD" },
  { id: "cluster", label: "Agrupar", rule: "grupos com até 2 valores; salto maior que 50 separa grupos" }
];

export function flagOutliers(values, method) {
  if (method === "tukey") return boxStats(values).outliers;
  let flagged = [];
  if (method === "z") {
    const mu = mean(values);
    const sigma = stdDev(values);
    flagged = values.filter(v => Math.abs(v - mu) / sigma > 3);
  } else if (method === "mad") {
    const med = median(values);
    const mad = median(values.map(v => Math.abs(v - med)));
    flagged = values.filter(v => Math.abs(0.6745 * (v - med) / mad) > 3.5);
  } else if (method === "cluster") {
    flagged = gapClusters(values, 50).filter(g => g.length <= 2).flat();
  }
  return [...flagged].sort((a, b) => a - b);
}

// decisions: { [valor]: "corrigir" | "manter" | "remover" }
export function applyDecisions(values, decisions) {
  return values.flatMap(v => {
    if (decisions[v] === "remover") return [];
    if (decisions[v] === "corrigir") return [PRICE_FACTS[v]?.fix ?? v];
    return [v];
  });
}

// ---------- 4. Suavização por faixas (binning) e por regressão ----------

export function binValues(values, bins, method = "frequency") {
  const sorted = [...values].sort((a, b) => a - b);
  if (method === "width") {
    const min = sorted[0];
    const width = (sorted[sorted.length - 1] - min) / bins;
    return Array.from({ length: bins }, (_, i) => ({
      from: min + i * width,
      to: min + (i + 1) * width,
      values: sorted.filter(v => Math.min(bins - 1, Math.floor((v - min) / width)) === i)
    }));
  }
  const base = Math.floor(sorted.length / bins);
  const extra = sorted.length % bins;
  let start = 0;
  return Array.from({ length: bins }, (_, i) => {
    const part = sorted.slice(start, start + base + (i < extra ? 1 : 0));
    start += part.length;
    return { from: part[0], to: part[part.length - 1], values: part };
  });
}

export function smoothBin(values, by) {
  if (!values.length) return [];
  if (by === "boundaries") {
    const min = values[0];
    const max = values[values.length - 1];
    return values.map(v => (v - min <= max - v ? min : max));
  }
  const center = by === "median" ? median(values) : mean(values);
  return values.map(() => center);
}

// Área (m²) e aluguel (reais) de imóveis fictícios; dois lançamentos estão errados.
export const RENTALS = [
  [30, 1150], [34, 1230], [38, 1370], [42, 1420], [45, 1580], [48, 1610],
  [52, 1790], [55, 1760], [58, 4950], [62, 2030], [65, 2090], [70, 2240],
  [74, 2390], [78, 2420], [82, 2630], [88, 2760], [95, 520], [100, 3120]
].map(([x, y]) => ({ x, y }));

export function regressionSmoothing(points, limit = 3) {
  const fit = linearFit(points);
  // Um ajuste resistente identifica quem destoa: ele repete o cálculo sem os resíduos extremos.
  let trusted = points;
  let current = fit;
  for (let round = 0; round < 5; round++) {
    const residuals = points.map(p => p.y - current.predict(p.x));
    const center = median(residuals);
    const spread = 1.4826 * median(residuals.map(v => Math.abs(v - center))) || 1;
    trusted = points.filter((_, i) => Math.abs(residuals[i] - center) <= limit * spread);
    current = linearFit(trusted);
  }
  const flagged = points.filter(p => !trusted.includes(p));
  return {
    all: fit,
    robust: current,
    flagged,
    adjusted: points.map(p => (flagged.includes(p) ? { x: p.x, y: current.predict(p.x), was: p.y } : { ...p }))
  };
}

// ---------- 5. Integração ----------

export const REGISTRY = [
  { matricula: 7, nome: "Ana Lima", cidade: "Campinas", mensalidade: 100, total_anual: 1200 },
  { matricula: 12, nome: "Bruno Reis", cidade: "Campinas", mensalidade: 90, total_anual: 1080 },
  { matricula: 15, nome: "Carla Dias", cidade: "Sorocaba", mensalidade: 120, total_anual: 1440 },
  { matricula: 21, nome: "Davi Alves", cidade: "Sorocaba", mensalidade: 100, total_anual: 1200 },
  { matricula: 30, nome: "Elisa Prado", cidade: "Jundiaí", mensalidade: 90, total_anual: 1080 }
];

const payment = (cod_aluno, municipio, mes, valor_centavos) => ({ cod_aluno, municipio, mes, valor_centavos });
export const PAYMENTS = [
  payment("0007", "Campinas", "jan", 10000), payment("0007", "Campinas", "fev", 10000), payment("0007", "Campinas", "mar", 10000),
  payment("0012", "Campinas", "jan", 9000), payment("0012", "Campinas", "fev", 9000),
  payment("0015", "Valinhos", "jan", 12000), payment("0015", "Valinhos", "fev", 12000), payment("0015", "Valinhos", "mar", 12000),
  payment("0021", "Sorocaba", "jan", 10000),
  payment("0044", "Itu", "mar", 9000)
];

export const toKey = value => Number(value);

export function aggregatePayments(payments) {
  const byKey = new Map();
  payments.forEach(p => {
    const entry = byKey.get(p.cod_aluno) ?? { cod_aluno: p.cod_aluno, municipio: p.municipio, pagamentos: 0, valor_centavos: 0 };
    entry.pagamentos += 1;
    entry.valor_centavos += p.valor_centavos;
    byKey.set(p.cod_aluno, entry);
  });
  return [...byKey.values()];
}

export function integrate({ matchKeys = true, convertUnit = true, aggregate = false, join = "left" } = {}) {
  const source = aggregate ? aggregatePayments(PAYMENTS) : PAYMENTS;
  // Sem tratar a chave, o número 7 e o texto "0007" são valores diferentes.
  const same = (a, b) => (matchKeys ? toKey(a) === toKey(b) : String(a) === String(b));
  const used = new Set();
  const rows = [];
  const combine = (person, pay) => ({
    matricula: person?.matricula ?? toKey(pay.cod_aluno),
    nome: person?.nome ?? null,
    cidade: person?.cidade ?? null,
    municipio: pay?.municipio ?? null,
    mensalidade: person?.mensalidade ?? null,
    pagamentos: pay ? pay.pagamentos ?? 1 : 0,
    pago: pay ? pay.valor_centavos / (convertUnit ? 100 : 1) : null
  });
  REGISTRY.forEach(person => {
    const matches = source.filter(p => same(person.matricula, p.cod_aluno));
    matches.forEach(p => {
      used.add(p);
      rows.push(combine(person, p));
    });
    if (!matches.length && join !== "inner") rows.push(combine(person, null));
  });
  if (join === "outer") source.filter(p => !used.has(p)).forEach(p => rows.push(combine(null, p)));
  const conflicts = [...new Set(rows.filter(r => r.cidade && r.municipio && r.cidade !== r.municipio).map(r => r.matricula))];
  return {
    rows,
    matched: rows.filter(r => r.nome && r.municipio).length,
    members: new Set(rows.map(r => r.matricula)).size,
    contracted: sum(rows.map(r => r.mensalidade ?? 0)),
    paid: sum(rows.map(r => r.pago ?? 0)),
    conflicts
  };
}

export const redundancyCheck = () => correlation(REGISTRY.map(r => r.mensalidade), REGISTRY.map(r => r.total_anual));

// ---------- 6. Exploração ----------

// "direction" 1: valores altos indicam mais pressão; -1: valores altos protegem.
export const STUDENT_VARIABLES = [
  { id: "ansiedade", label: "Ansiedade", group: "Psicológicos", min: 0, max: 21, direction: 1, base: 9.5, effect: 3.4, noise: 3.6 },
  { id: "autoestima", label: "Autoestima", group: "Psicológicos", min: 0, max: 30, direction: -1, base: 18, effect: -6.4, noise: 4.2 },
  { id: "dor_cabeca", label: "Dor de cabeça", group: "Fisiológicos", min: 0, max: 5, direction: 1, base: 2.5, effect: 0.85, noise: 1 },
  { id: "sono", label: "Qualidade do sono", group: "Fisiológicos", min: 0, max: 5, direction: -1, base: 2.7, effect: -1.15, noise: 0.85 },
  { id: "carga", label: "Carga de estudos", group: "Acadêmicos", min: 0, max: 5, direction: 1, base: 3.4, effect: 0.6, noise: 1 },
  { id: "desempenho", label: "Desempenho acadêmico", group: "Acadêmicos", min: 0, max: 5, direction: -1, base: 3, effect: -0.8, noise: 1 },
  { id: "pressao_colegas", label: "Pressão dos colegas", group: "Sociais", min: 0, max: 5, direction: 1, base: 2.4, effect: 0.75, noise: 1.1 },
  { id: "bullying", label: "Bullying", group: "Sociais", min: 0, max: 5, direction: 1, base: 1.8, effect: 0.8, noise: 1.15 },
  { id: "ruido", label: "Nível de ruído", group: "Ambientais", min: 0, max: 5, direction: 1, base: 2.6, effect: 0.55, noise: 1.1 },
  { id: "seguranca", label: "Segurança", group: "Ambientais", min: 0, max: 5, direction: -1, base: 3, effect: -0.65, noise: 1.15 }
];

export const STRESS_LABELS = ["Baixo", "Médio", "Alto"];

// Base sintética: não são respostas de estudantes reais.
export function studentSurvey(seed = 11, n = 300) {
  const r = seededRandom(seed);
  return Array.from({ length: n }, (_, id) => {
    const estresse = r.int(0, 2);
    const row = { id, estresse, idade: r.int(18, 21), turno: r.next() < 0.55 ? "Noturno" : "Diurno" };
    STUDENT_VARIABLES.forEach(v => {
      row[v.id] = clamp(Math.round(v.base + v.effect * (estresse - 1) + r.normal(0, v.noise)), v.min, v.max);
    });
    if (r.next() < 0.04) row.sono = null;
    return row;
  });
}

export function groupSummary(rows, groupKey, valueKey) {
  const groups = [...new Set(rows.map(r => r[groupKey]))].sort((a, b) => (a > b ? 1 : -1));
  return groups.map(group => {
    const values = rows.filter(r => r[groupKey] === group).map(r => r[valueKey]).filter(v => !isMissing(v));
    return { group, values, count: values.length, mean: mean(values), median: median(values), box: boxStats(values) };
  });
}

export function histogramCounts(values, min, max, bins) {
  const counts = Array(bins).fill(0);
  const width = (max - min) / bins;
  values.forEach(v => { counts[clamp(Math.floor((v - min) / width), 0, bins - 1)] += 1; });
  return counts;
}

// Correlação com cada par completo (ignora a linha em que um dos dois falta).
export function pairCorrelation(rows, a, b) {
  const complete = rows.filter(r => !isMissing(r[a]) && !isMissing(r[b]));
  return correlation(complete.map(r => r[a]), complete.map(r => r[b]));
}

export function targetCorrelations(rows, order = "signed") {
  const list = STUDENT_VARIABLES.map(v => ({ ...v, r: pairCorrelation(rows, v.id, "estresse") }));
  return list.sort((a, b) => (order === "absolute" ? Math.abs(b.r) - Math.abs(a.r) : b.r - a.r));
}

// "raw": média das médias nas escalas originais. "aligned": cada variável vai para 0–1
// pela escala do questionário e as protetoras são invertidas, de modo que 1 é sempre o pior.
export function groupScores(rows, mode = "raw") {
  const groups = [...new Set(STUDENT_VARIABLES.map(v => v.group))];
  return groups.map(group => {
    const variables = STUDENT_VARIABLES.filter(v => v.group === group);
    const means = variables.map(v => {
      const raw = mean(rows.map(r => r[v.id]).filter(x => !isMissing(x)));
      if (mode === "raw") return raw;
      const scaled = (raw - v.min) / (v.max - v.min);
      return v.direction === 1 ? scaled : 1 - scaled;
    });
    return { group, score: mean(means), variables: variables.map(v => v.label) };
  }).sort((a, b) => b.score - a.score);
}

// ---------- 7. Transformação ----------

const MONTHS = [
  { id: "jan", label: "Janeiro", days: 31, firstWeekday: 3, factor: 1 },
  { id: "fev", label: "Fevereiro", days: 28, firstWeekday: 6, factor: 1.06 },
  { id: "mar", label: "Março", days: 31, firstWeekday: 6, factor: 0.98 }
];
export const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

// Vendas diárias fictícias de janeiro a março de 2025 (1º de janeiro foi uma quarta-feira).
export function dailySales(seed = 5) {
  const r = seededRandom(seed);
  const pattern = [82, 40, 42, 45, 50, 70, 100];
  return MONTHS.flatMap(m => Array.from({ length: m.days }, (_, i) => {
    const weekday = (m.firstWeekday + i) % 7;
    return { month: m.id, monthLabel: m.label, day: i + 1, weekday, sales: Math.round(pattern[weekday] * m.factor + r.normal(0, 4)) };
  }));
}

export function aggregateSales(days, level) {
  if (level === "day") return days.map(d => ({ label: `${d.day}/${d.month}`, total: d.sales, days: 1, mean: d.sales }));
  const keyOf = level === "month" ? d => d.monthLabel : d => WEEKDAYS[d.weekday];
  const keys = level === "month" ? MONTHS.map(m => m.label) : WEEKDAYS;
  return keys.map(label => {
    const values = days.filter(d => keyOf(d) === label).map(d => d.sales);
    return { label, total: sum(values), days: values.length, mean: mean(values) };
  });
}

export function gymAges(seed = 9, n = 800) {
  const r = seededRandom(seed);
  return Array.from({ length: n }, () => {
    const age = r.int(16, 75);
    const chance = age < 25 ? 0.45 : age < 60 ? 0.2 : 0.07;
    return { age, cancelled: r.next() < chance ? 1 : 0 };
  });
}

export const AGE_SCHEMES = [
  { id: "two", label: "2 faixas", bands: [[16, 44], [45, 75]] },
  { id: "three", label: "3 faixas", bands: [[16, 24], [25, 59], [60, 75]] },
  { id: "decades", label: "Por década", bands: [[16, 19], [20, 29], [30, 39], [40, 49], [50, 59], [60, 69], [70, 75]] }
];

export function generalizeAges(members, schemeId) {
  const scheme = AGE_SCHEMES.find(s => s.id === schemeId);
  return scheme.bands.map(([from, to]) => {
    const inside = members.filter(m => m.age >= from && m.age <= to);
    const cancelled = sum(inside.map(m => m.cancelled));
    return { label: `${from}–${to}`, count: inside.length, cancelled, rate: inside.length ? cancelled / inside.length : 0 };
  });
}

// Hierarquia de conceito: bairro → cidade → estado.
export const LOCATIONS = [
  ["Centro", "Campinas", "SP", 42], ["Cambuí", "Campinas", "SP", 31], ["Taquaral", "Campinas", "SP", 18],
  ["Centro", "Sorocaba", "SP", 27], ["Campolim", "Sorocaba", "SP", 22],
  ["Savassi", "Belo Horizonte", "MG", 25], ["Pampulha", "Belo Horizonte", "MG", 14],
  ["Centro", "Uberlândia", "MG", 19]
].map(([bairro, cidade, estado, alunos]) => ({ bairro, cidade, estado, alunos }));

export function rollUp(rows, level) {
  const labelOf = {
    bairro: r => `${r.bairro} (${r.cidade})`,
    cidade: r => `${r.cidade} (${r.estado})`,
    estado: r => r.estado
  }[level];
  const totals = new Map();
  rows.forEach(r => totals.set(labelOf(r), (totals.get(labelOf(r)) ?? 0) + r.alunos));
  return [...totals].map(([label, alunos]) => ({ label, alunos }));
}

export const SCALING_METHODS = [
  { id: "none", label: "Sem escala" },
  { id: "minmax", label: "Min-max [0, 1]" },
  { id: "symmetric", label: "Min-max [−1, 1]" },
  { id: "z", label: "Escore z" },
  { id: "robust", label: "Robusta (mediana e IQR)" }
];

// Ajusta os parâmetros em "values" e devolve a função que transforma qualquer valor.
export function fitScaling(values, method) {
  if (method === "none") return v => v;
  if (method === "minmax" || method === "symmetric") {
    const min = Math.min(...values);
    const range = Math.max(...values) - min || 1;
    return method === "minmax" ? v => (v - min) / range : v => 2 * (v - min) / range - 1;
  }
  if (method === "z") {
    const mu = mean(values);
    const sigma = Math.sqrt(mean(values.map(v => (v - mu) ** 2))) || 1;
    return v => (v - mu) / sigma;
  }
  const med = median(values);
  const iqr = quantile(values, 0.75) - quantile(values, 0.25) || 1;
  return v => (v - med) / iqr;
}

export const CUSTOMERS = [
  ["A", 36, 5000], ["B", 58, 5100], ["C", 33, 7900], ["D", 41, 3100],
  ["E", 27, 9500], ["F", 62, 11500], ["G", 47, 6400], ["H", 21, 2300], ["I", 52, 8600]
].map(([name, age, income]) => ({ name, age, income }));
export const QUERY_CUSTOMER = { name: "Novo", age: 26, income: 5200 };
export const EXTREME_CUSTOMER = { name: "J", age: 38, income: 90000 };

export function neighbourByScale(customers, query, method) {
  const age = fitScaling(customers.map(c => c.age), method);
  const income = fitScaling(customers.map(c => c.income), method);
  const point = c => ({ ...c, x: age(c.age), y: income(c.income) });
  const target = point(query);
  const ranking = customers.map(point)
    .map(c => ({ ...c, ageGap: Math.abs(c.x - target.x), incomeGap: Math.abs(c.y - target.y), distance: Math.hypot(c.x - target.x, c.y - target.y) }))
    .sort((a, b) => a.distance - b.distance);
  return { target, ranking, nearest: ranking[0] };
}

export function oneHot(rows, column, { dropFirst = false } = {}) {
  const categories = [...new Set(rows.map(r => r[column]))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const kept = dropFirst ? categories.slice(1) : categories;
  return {
    categories,
    columns: kept.map(c => `${column}_${c}`),
    rows: rows.map(row => {
      const { [column]: value, ...rest } = row;
      return { ...rest, ...Object.fromEntries(kept.map(c => [`${column}_${c}`, value === c ? 1 : 0])) };
    })
  };
}

// ---------- 8. Atributos: criar, escolher e resumir ----------

export function loanBook(seed = 21, n = 400) {
  const r = seededRandom(seed);
  return Array.from({ length: n }, (_, i) => {
    const renda = Math.round(r.int(1500, 12000) / 10) * 10;
    const parcela = Math.round(renda * (0.05 + 0.55 * r.next()) / 10) * 10;
    const share = parcela / renda;
    const atraso = r.next() < 1 / (1 + Math.exp(-(share - 0.36) * 16)) ? 1 : 0;
    return {
      contrato: 5000 + i,
      idade: r.int(19, 68),
      renda,
      renda_anual: renda * 12,
      parcela,
      comprometimento: share,
      limite: Math.round(Math.max(500, 0.9 * renda + r.normal(0, 1100)) / 10) * 10,
      // Só existe depois que o atraso acontece.
      dias_cobranca: atraso ? r.int(5, 90) : 0,
      atraso
    };
  });
}

export const LOAN_ATTRIBUTES = [
  { id: "contrato", label: "Número do contrato", note: "identificador" },
  { id: "idade", label: "Idade", note: "conhecida na concessão" },
  { id: "renda", label: "Renda mensal", note: "conhecida na concessão" },
  { id: "renda_anual", label: "Renda anual", note: "repete a renda mensal" },
  { id: "parcela", label: "Valor da parcela", note: "conhecido na concessão" },
  { id: "comprometimento", label: "Parcela ÷ renda", note: "atributo criado" },
  { id: "dias_cobranca", label: "Dias em cobrança", note: "só existe depois do atraso" }
];

export function attributeRelevance(rows) {
  const target = rows.map(r => r.atraso);
  return LOAN_ATTRIBUTES.map(a => ({ ...a, r: correlation(rows.map(row => row[a.id]), target) }))
    .sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}

// Componentes principais de duas variáveis padronizadas.
export function principalComponents(rows, a, b) {
  const sa = fitScaling(rows.map(r => r[a]), "z");
  const sb = fitScaling(rows.map(r => r[b]), "z");
  const points = rows.map(r => ({ x: sa(r[a]), y: sb(r[b]) }));
  const r = correlation(points.map(p => p.x), points.map(p => p.y));
  const sign = r < 0 ? -1 : 1;
  const scores = points.map(p => (p.x + sign * p.y) / Math.SQRT2);
  return {
    points,
    r,
    direction: { x: Math.SQRT1_2, y: sign * Math.SQRT1_2 },
    // Com duas variáveis padronizadas, os autovalores são 1 + |r| e 1 − |r|.
    explained: (1 + Math.abs(r)) / 2,
    projected: scores.map(t => ({ x: t * Math.SQRT1_2, y: sign * t * Math.SQRT1_2 }))
  };
}

// ---------- 9. Dados abertos de viagens ----------

export const TRAVEL_HEADERS = [
  "Identificador do processo de viagem", "Situação", "Nome do órgão superior",
  "Destinos", "Período - Data de início", "Valor passagens"
];

export function normalizeColumnName(name) {
  return stripAccents(name).replace(/\W+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "").toLowerCase();
}

export function formatBrNumber(value) {
  const [integer, cents] = value.toFixed(2).split(".");
  return `${integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${cents}`;
}

export function parseBrDate(text) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(text).trim());
  if (!match) return null;
  const [, day, month, year] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCDate() === day && date.getUTCMonth() === month - 1 ? { day, month, year } : null;
}

const AGENCIES = ["Ministério A", "Ministério B", "Ministério C"];
const CITIES = ["Brasília/DF", "Recife/PE", "Manaus/AM", "Curitiba/PR"];

// Linhas de texto fictícias no formato de um CSV separado por ponto e vírgula.
export function travelRaw(seed = 13, n = 240) {
  const r = seededRandom(seed);
  const fixed = [
    ["V001", "Realizada", AGENCIES[0], CITIES[1], "14/01/2019", "1.234,56"],
    ["V002", "Realizada", AGENCIES[1], CITIES[0], "03/02/2019", "689,90"],
    ["V003", "Não realizada", AGENCIES[0], CITIES[2], "11/02/2019", "0,00"],
    ["V004", "Realizada", AGENCIES[2], CITIES[3], "31/02/2019", "512,00"],
    ["V005", "Realizada", AGENCIES[1], CITIES[2], "08/07/2019", "7.842,10"],
    ["V006", "Realizada", AGENCIES[2], CITIES[0], "", "930,45"]
  ];
  const generated = Array.from({ length: n - fixed.length }, (_, i) => {
    const day = String(r.int(1, 28)).padStart(2, "0");
    const month = String(r.int(1, 12)).padStart(2, "0");
    const status = r.next() < 0.93 ? "Realizada" : "Não realizada";
    // Boa parte das viagens não tem passagem; os demais valores têm cauda longa.
    const value = status !== "Realizada" || r.next() < 0.18 ? 0 : Math.exp(r.normal(7, 0.75));
    return [`V${String(i + 7).padStart(3, "0")}`, status, r.pick(AGENCIES), r.pick(CITIES), `${day}/${month}/2019`, formatBrNumber(value)];
  });
  return [...fixed, ...generated];
}

export function travelTyped(raw) {
  const names = TRAVEL_HEADERS.map(normalizeColumnName);
  return raw.map(cells => {
    const row = Object.fromEntries(names.map((name, i) => [name, cells[i]]));
    return {
      id: row.identificador_do_processo_de_viagem,
      situacao: row.situacao,
      orgao: row.nome_do_orgao_superior,
      destino: row.destinos,
      data: parseBrDate(row.periodo_data_de_inicio),
      valor: parseDecimal(row.valor_passagens)
    };
  });
}

export function travelFeatures(rows) {
  return rows.map(row => ({
    ...row,
    mes: row.data?.month ?? null,
    ano_mes: row.data ? `${row.data.year}-${String(row.data.month).padStart(2, "0")}` : null,
    alta_temporada: row.data ? Number([1, 7, 12].includes(row.data.month)) : null
  }));
}

export function travelFilter(rows, { range = false } = {}) {
  return rows.filter(row => row.data && row.valor !== null && row.situacao === "Realizada"
    && (!range || (row.valor >= 200 && row.valor <= 5000)));
}

export function travelSummary(rows) {
  const values = rows.map(r => r.valor);
  const totalBy = key => [...new Set(rows.map(r => r[key]))]
    .map(label => ({ label, total: sum(rows.filter(r => r[key] === label).map(r => r.valor)), trips: rows.filter(r => r[key] === label).length }))
    .sort((a, b) => b.total - a.total);
  return {
    trips: rows.length,
    total: sum(values),
    mean: mean(values),
    median: median(values),
    byAgency: totalBy("orgao"),
    byCity: totalBy("destino"),
    byMonth: totalBy("ano_mes").sort((a, b) => String(a.label).localeCompare(String(b.label)))
  };
}

// Diagnóstico das linhas lidas: resumo das passagens, ausentes por coluna e situação das viagens.
export function travelProfile(rows) {
  const values = rows.map(r => r.valor);
  const present = values.filter(v => !isMissing(v));
  return {
    describe: describeColumn(values),
    box: boxStats(present),
    values: present,
    nulls: ["id", "situacao", "orgao", "destino", "data", "valor"].map(column => ({ column, count: rows.filter(r => isMissing(r[column])).length })),
    status: [...new Set(rows.map(r => r.situacao))].map(label => {
      const count = rows.filter(r => r.situacao === label).length;
      return { label, count, share: count / rows.length };
    }).sort((a, b) => b.count - a.count)
  };
}

// ---------- 10. Vazamento de dados ----------

function nearestCentroid(trainX, trainY, testX) {
  const dims = trainX[0].length;
  const centroid = label => {
    const members = trainX.filter((_, i) => trainY[i] === label);
    return Array.from({ length: dims }, (_, j) => mean(members.map(row => row[j])));
  };
  const centers = [centroid(0), centroid(1)];
  const squared = (a, b) => a.reduce((total, v, j) => total + (v - b[j]) ** 2, 0);
  return testX.map(row => (squared(row, centers[1]) < squared(row, centers[0]) ? 1 : 0));
}

const accuracy = (actual, predicted) => actual.filter((v, i) => v === predicted[i]).length / actual.length;

export const NOISE_SETUP = { rows: 60, columns: 1000, selected: 10, testSize: 20 };

// Atributos e rótulos sorteados de forma independente: não há nada a aprender.
export function noiseData(seed, { rows = NOISE_SETUP.rows, columns = NOISE_SETUP.columns } = {}) {
  const r = seededRandom(seed);
  const labels = shuffle(Array.from({ length: rows }, (_, i) => i % 2), seed + 1000);
  const draw = () => Array.from({ length: columns }, () => r.normal());
  const X = Array.from({ length: rows }, draw);
  const freshLabels = Array.from({ length: 200 }, (_, i) => i % 2);
  return { X, labels, freshX: freshLabels.map(draw), freshLabels };
}

export function selectColumns(X, labels, indices, count) {
  const target = indices.map(i => labels[i]);
  return Array.from({ length: X[0].length }, (_, j) => ({ j, score: Math.abs(correlation(indices.map(i => X[i][j]), target)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(c => c.j);
}

export function selectionExperiment(seed, setup = NOISE_SETUP) {
  const data = noiseData(seed, setup);
  const order = shuffle(data.labels.map((_, i) => i), seed);
  const testIdx = order.slice(0, setup.testSize);
  const trainIdx = order.slice(setup.testSize);
  const evaluate = selectionRows => {
    const columns = selectColumns(data.X, data.labels, selectionRows, setup.selected);
    const pick = row => columns.map(j => row[j]);
    const trainX = trainIdx.map(i => pick(data.X[i]));
    const trainY = trainIdx.map(i => data.labels[i]);
    return {
      columns,
      test: accuracy(testIdx.map(i => data.labels[i]), nearestCentroid(trainX, trainY, testIdx.map(i => pick(data.X[i])))),
      fresh: accuracy(data.freshLabels, nearestCentroid(trainX, trainY, data.freshX.map(pick)))
    };
  };
  return { leaked: evaluate(order), honest: evaluate(trainIdx) };
}

export function summarizeSelection(seeds, setup = NOISE_SETUP) {
  const runs = seeds.map(seed => selectionExperiment(seed, setup));
  const average = (kind, metric) => mean(runs.map(run => run[kind][metric]));
  return {
    runs,
    leaked: { test: average("leaked", "test"), fresh: average("leaked", "fresh") },
    honest: { test: average("honest", "test"), fresh: average("honest", "fresh") }
  };
}

// Duas medidas com sinal verdadeiro, escalas diferentes e valores ausentes na primeira.
function signalData(seed, n = 60) {
  const r = seededRandom(seed);
  return Array.from({ length: n }, (_, i) => {
    const label = i % 2;
    const first = r.normal(label * 1.4, 1);
    return { label, a: r.next() < 0.2 ? null : first, b: r.normal(label * 900, 1000) };
  });
}

function knnPredict(train, query, k) {
  const near = train.map(p => ({ label: p.label, d: Math.hypot(p.a - query.a, p.b - query.b) }))
    .sort((x, y) => x.d - y.d)
    .slice(0, k);
  return sum(near.map(p => p.label)) * 2 > k ? 1 : 0;
}

export function preprocessingLeakExperiment(seed, k = 5) {
  const rows = shuffle(signalData(seed), seed + 500);
  const test = rows.slice(0, 20);
  const train = rows.slice(20);
  const run = fitRows => {
    const fill = median(fitRows.map(p => p.a).filter(v => v !== null));
    const filled = p => ({ ...p, a: p.a ?? fill });
    const scaleA = fitScaling(fitRows.map(p => filled(p).a), "z");
    const scaleB = fitScaling(fitRows.map(p => p.b), "z");
    const prepare = p => ({ label: p.label, a: scaleA(filled(p).a), b: scaleB(p.b) });
    const prepared = train.map(prepare);
    const predictions = test.map(p => knnPredict(prepared, prepare(p), k));
    return { fill, predictions, test: accuracy(test.map(p => p.label), predictions) };
  };
  const leaked = run(rows);
  const honest = run(train);
  return { leaked, honest, changed: leaked.predictions.filter((v, i) => v !== honest.predictions[i]).length };
}

export function summarizePreprocessing(seeds) {
  const runs = seeds.map(seed => preprocessingLeakExperiment(seed));
  const gaps = runs.map(run => run.leaked.test - run.honest.test);
  return {
    runs,
    leaked: mean(runs.map(r => r.leaked.test)),
    honest: mean(runs.map(r => r.honest.test)),
    meanChanged: mean(runs.map(r => r.changed)),
    higher: gaps.filter(g => g > 1e-9).length,
    lower: gaps.filter(g => g < -1e-9).length,
    equal: gaps.filter(g => Math.abs(g) <= 1e-9).length,
    maxGap: Math.max(...gaps.map(Math.abs))
  };
}

export const LEAK_SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);

// ---------- 11. Avaliação de padrões ----------

export const TRIVIA_ATTRIBUTES = 40;

export function gymHistory(seed = 17, n = 800) {
  const r = seededRandom(seed);
  return Array.from({ length: n }, (_, i) => {
    const fewVisits = r.next() < 0.3;
    const monthly = r.next() < 0.55;
    const chance = 0.1 + (fewVisits ? 0.34 : 0) + (monthly ? 0.14 : 0);
    const cancelled = r.next() < chance;
    return {
      sample: i < n / 2 ? "discovery" : "holdout",
      fewVisits, monthly, cancelled,
      fine: cancelled && r.next() < 0.6,
      morning: r.next() < 0.4,
      trivia: Array.from({ length: TRIVIA_ATTRIBUTES }, () => r.next() < 0.12)
    };
  });
}

export function ruleStats(rows, condition) {
  const covered = rows.filter(condition);
  const base = rows.filter(m => m.cancelled).length / rows.length;
  const hits = covered.filter(m => m.cancelled).length;
  const confidence = covered.length ? hits / covered.length : 0;
  return { covered: covered.length, hits, support: hits / rows.length, confidence, base, lift: base ? confidence / base : 0 };
}

export const MIN_COVERAGE = 20;

export function candidatePatterns(rows = gymHistory()) {
  const discovery = rows.filter(r => r.sample === "discovery");
  const holdout = rows.filter(r => r.sample === "holdout");
  // O "achado curioso" é o melhor entre muitos atributos sem relação nenhuma com o cancelamento.
  const best = Array.from({ length: TRIVIA_ATTRIBUTES }, (_, j) => ({ j, ...ruleStats(discovery, m => m.trivia[j]) }))
    .filter(s => s.covered >= MIN_COVERAGE)
    .sort((a, b) => b.lift - a.lift)[0];
  const patterns = [
    { id: "visits", text: "Menos de 4 visitas no 1º mês → cancela", conditions: 1, novel: true, useful: true,
      why: "A equipe pode procurar o aluno ainda no primeiro mês.", condition: m => m.fewVisits },
    { id: "fine", text: "Pagou multa de rescisão → cancela", conditions: 1, novel: false, useful: false,
      why: "A multa só é cobrada de quem cancela: a regra repete a definição.", condition: m => m.fine },
    { id: "monthly", text: "Plano mensal → cancela", conditions: 1, novel: false, useful: true,
      why: "A gerência já sabia disso e tem uma política para o plano mensal.", condition: m => m.monthly },
    { id: "trivia", text: `Armário de final ${best.j} → cancela`, conditions: 1, novel: true, useful: false,
      why: `Foi o melhor entre ${TRIVIA_ATTRIBUTES} atributos sorteados sem relação com o cancelamento.`, condition: m => m.trivia[best.j] },
    { id: "long", text: "Plano mensal, poucas visitas, treina cedo, sem os armários 0 e 1 → cancela", conditions: 5, novel: true, useful: false,
      why: "Cinco condições juntas cobrem pouca gente e são difíceis de transformar em ação.", condition: m => m.monthly && m.fewVisits && m.morning && !m.trivia[0] && !m.trivia[1] }
  ];
  return patterns.map(({ condition, ...pattern }) => {
    const found = ruleStats(discovery, condition);
    const confirmed = ruleStats(holdout, condition);
    const checks = {
      valid: confirmed.covered >= MIN_COVERAGE && confirmed.lift >= 1.2,
      novel: pattern.novel,
      useful: pattern.useful,
      interpretable: pattern.conditions <= 2
    };
    return { ...pattern, found, confirmed, checks };
  });
}
