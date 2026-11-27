// Estação interativa: como K muda a fronteira de decisão e a distância entre treino e teste.

import { makeCrescents, fitScaler, classify, pipelineAccuracy } from "../../../../../engine/knn.js";
import { pct, STAGE_CLASS, BAR_CLASS, PANEL_CLASS, BOX_CLASS, BLUE, GREEN, GRAY, introText, chips, bindChips, pressChips, drawMark, svgText } from "./shared.js";

export const FRONTIER_KS = [1, 3, 5, 7, 9, 11, 15, 21, 31, 61, 90];
export const FRONTIER_SEEDS = [4, 1, 2, 3, 5, 6];
const KEYS = ["x", "y"];
const W = 460;
const H = 330;
const CELL = 8;
const BOX = { x0: -1.8, x1: 2.8, y0: -1.3, y1: 1.9 };

export function frontierData(seed) {
  const rows = makeCrescents({ size: 240, noise: 0.28, seed });
  return { train: rows.slice(0, 90), test: rows.slice(90) };
}

export function frontierCurve(seed, weights) {
  const { train, test } = frontierData(seed);
  return FRONTIER_KS.map(k => {
    const options = { keys: KEYS, k, weights };
    return { k, train: pipelineAccuracy(train, train, options), test: pipelineAccuracy(train, test, options) };
  });
}

function curveSvg(curve, k) {
  const w = 460;
  const h = 200;
  const sx = i => 48 + (i / (curve.length - 1)) * (w - 66);
  const sy = v => h - 28 - ((v - 0.4) / 0.6) * (h - 44);
  const line = (key, color, dash) => `<polyline points="${curve.map((c, i) => `${sx(i)},${sy(c[key])}`).join(" ")}" fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="${dash}" />`;
  const at = curve.findIndex(c => c.k === k);
  return `
    <svg viewBox="0 0 ${w} ${h}" class="w-full h-auto block" role="img" aria-label="Acurácia de treino e de teste para cada K">
      ${[0.4, 0.6, 0.8, 1].map(v => `<line x1="48" x2="${w - 18}" y1="${sy(v)}" y2="${sy(v)}" stroke="${GRAY}" stroke-opacity="0.3" />${svgText(42, sy(v) + 4, `${Math.round(v * 100)}%`, { anchor: "end" })}`).join("")}
      ${curve.map((c, i) => svgText(sx(i), h - 10, c.k)).join("")}
      <line x1="${sx(at)}" x2="${sx(at)}" y1="${sy(0.4)}" y2="${sy(1)}" stroke="${GREEN}" stroke-width="1.6" stroke-dasharray="4 3" />
      ${line("train", GRAY, "6 4")}${line("test", BLUE, "")}
      ${curve.map((c, i) => `<circle cx="${sx(i)}" cy="${sy(c.test)}" r="3.5" fill="${BLUE}" />`).join("")}
    </svg>
  `;
}

export function frontierStation() {
  return {
    id: "demo-knn-fronteira",
    title: "K e a fronteira de decisão",
    intro: introText("São 90 exemplos de treino de duas classes que se misturam. O fundo mostra o que o modelo responderia em cada lugar, e a curva compara a nota no treino com a de 150 pontos que ele não guardou."),
    stage: `
      <div id="knn-fronteira-stage" class="${STAGE_CLASS}">
        <div class="${BAR_CLASS}">
          ${chips("frk", "K", FRONTIER_KS.map(k => [k, k]))}
          ${chips("frweight", "Voto", [["uniform", "Igual"], ["distance", "Por 1/distância"]])}
          <button type="button" id="knn-fr-seed" class="chip">Outro sorteio</button>
        </div>
        <div class="fit-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="fit-col lg:col-span-6 space-y-1">
            <p class="text-[11px] text-slate-500">Treino: ● classe 0, ■ classe 1. A cor do fundo é a classe prevista.</p>
            <div class="fit-canvas ${BOX_CLASS} overflow-hidden">
              <canvas id="knn-fronteira-canvas" width="${W}" height="${H}" class="w-full h-auto block" style="--ratio: ${(W / H).toFixed(3)}" role="img" aria-label="Fronteira de decisão do KNN"></canvas>
            </div>
          </div>
          <div class="fit-col lg:col-span-6 space-y-2">
            <p class="text-[11px] text-slate-500">Acurácia por K: tracejado cinza = treino, linha índigo = teste.</p>
            <div id="knn-fronteira-curve" class="fit-svg ${BOX_CLASS}"></div>
            <div id="knn-fronteira-result" class="${PANEL_CLASS}" aria-live="polite"></div>
          </div>
        </div>
      </div>
    `,
    setup(root) {
      const $ = selector => root.querySelector(selector);
      let k = 1;
      let weights = "uniform";
      let seedIndex = 0;
      const curves = new Map();

      function drawRegions(train) {
        const canvas = $("#knn-fronteira-canvas");
        if (!canvas || typeof canvas.getContext !== "function") return;
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, W, H);
        const scaler = fitScaler(train, KEYS, "zscore");
        const scaled = train.map(scaler.transform);
        for (let cx = 0; cx < W; cx += CELL) {
          for (let cy = 0; cy < H; cy += CELL) {
            const point = {
              x: BOX.x0 + ((cx + CELL / 2) / W) * (BOX.x1 - BOX.x0),
              y: BOX.y1 - ((cy + CELL / 2) / H) * (BOX.y1 - BOX.y0)
            };
            const label = classify(scaled, scaler.transform(point), { keys: KEYS, k, weights }).label;
            ctx.fillStyle = label === 0 ? "rgba(79,70,229,0.18)" : "rgba(217,119,6,0.28)";
            ctx.fillRect(cx, cy, CELL, CELL);
          }
        }
        train.forEach(p => drawMark(ctx,
          ((p.x - BOX.x0) / (BOX.x1 - BOX.x0)) * W,
          ((BOX.y1 - p.y) / (BOX.y1 - BOX.y0)) * H,
          p.label === 1, 3.5));
      }

      function render() {
        pressChips(root, "frk", k);
        pressChips(root, "frweight", weights);
        const seed = FRONTIER_SEEDS[seedIndex];
        const key = `${seed}-${weights}`;
        if (!curves.has(key)) curves.set(key, frontierCurve(seed, weights));
        const curve = curves.get(key);
        const now = curve.find(c => c.k === k);
        $("#knn-fronteira-curve").innerHTML = curveSvg(curve, k);
        const note = k === 90
          ? (weights === "uniform"
            ? "K = 90 usa o treino inteiro: os votos empatam em 45 a 45, o desempate dá a mesma classe a todo ponto."
            : "K = 90 usa o treino inteiro, mas os pesos ainda favorecem quem está perto.")
          : weights === "distance"
            ? "Com peso 1/distância, cada ponto de treino encontra a si mesmo a distância zero: os 100% no treino não informam nada."
            : k === 1
              ? "Com K = 1, cada ponto de treino é o próprio vizinho: acertar o treino é automático."
              : "Compare a distância entre as duas curvas e o desenho da fronteira.";
        $("#knn-fronteira-result").innerHTML = `
          <p>Sorteio ${seedIndex + 1} de ${FRONTIER_SEEDS.length} · K = ${k}: treino <strong>${pct(now.train)}</strong>, teste <strong>${pct(now.test)}</strong>.</p>
          <p>${note}</p>
          <p class="text-xs text-slate-500">Curva exploratória: escolher K olhando o teste deixa a nota final otimista.</p>
        `;
        drawRegions(frontierData(seed).train);
      }

      bindChips(root, "frk", v => { k = Number(v); render(); });
      bindChips(root, "frweight", v => { weights = v; render(); });
      $("#knn-fr-seed").addEventListener("click", () => {
        seedIndex = (seedIndex + 1) % FRONTIER_SEEDS.length;
        render();
      });
      return render;
    }
  };
}
