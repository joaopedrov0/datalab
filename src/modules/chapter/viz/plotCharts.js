// Observable Plot: curvas de impureza, perfil de ganho e curva treino vs. teste.

import { binaryImpurity } from "../../../engine/decisionTree.js";

const PLOT_URL = "https://esm.sh/@observablehq/plot@0.6.19";

export async function createAdapter() {
  const Plot = await import(PLOT_URL);

  function mount(el, options) {
    const chart = Plot.plot({
      ...options,
      style: { background: "transparent", color: "currentColor", fontFamily: "JetBrains Mono, monospace", fontSize: "10px", overflow: "visible" }
    });
    chart.setAttribute("data-viz", "plot");
    chart.style.maxWidth = "100%";
    chart.style.height = "auto";
    el.classList.add("text-slate-500", "dark:text-slate-400");
    el.replaceChildren(chart);
  }

  // O fundo do tooltip precisa contrastar com currentColor nos dois temas.
  const tipStyle = () => ({
    fill: document.documentElement.classList.contains("dark") ? "#0f172a" : "#ffffff"
  });

  function impurityCurve(el, { markers, criterion }) {
    const curves = [];
    for (let i = 0; i <= 100; i++) {
      const p = i / 100;
      curves.push({ p, value: binaryImpurity(p, "gini"), name: "Gini" });
      curves.push({ p, value: binaryImpurity(p, "entropy"), name: "Entropia" });
    }
    const points = markers.map(m => ({ ...m, value: binaryImpurity(m.p, criterion) }));
    mount(el, {
      width: 380,
      height: 200,
      marginLeft: 36,
      x: { domain: [0, 1], label: "p" },
      y: { domain: [0, 1.08], label: "impureza", ticks: 5 },
      color: { domain: ["Gini", "Entropia"], range: ["#4f46e5", "#94a3b8"], legend: false },
      marks: [
        Plot.ruleY([0]),
        Plot.line(curves, { x: "p", y: "value", stroke: "name", strokeWidth: 2 }),
        Plot.text(curves.filter(d => d.p === 0.85), { x: "p", y: "value", text: "name", fill: "name", dy: -9 }),
        Plot.dot(points, { x: "p", y: "value", fill: "color", r: 5, stroke: "white" }),
        Plot.text(points, { x: "p", y: "value", text: "label", fill: "color", dy: -11, fontWeight: 700 }),
        Plot.tip(points, Plot.pointer({
          x: "p",
          y: "value",
          title: d => `${d.label}: p = ${d.p.toFixed(2)}\nimpureza = ${d.value.toFixed(3)}`,
          ...tipStyle()
        }))
      ]
    });
  }

  function gainChart(el, { gains, cut, bestCut, bestGain }) {
    const fillOf = d => (d.k === cut ? "#10b981" : d.k === bestCut ? "#4f46e5" : "rgba(148,163,184,0.5)");
    mount(el, {
      width: 380,
      height: 200,
      marginLeft: 40,
      x: { type: "band", label: "corte após a amostra #", padding: 0.15, ticks: [1, 4, 7, 10, 13, 16, 19] },
      y: { domain: [0, Math.max(0.05, bestGain * 1.15)], label: "ganho ΔI", ticks: 5 },
      color: { type: "identity" },
      marks: [
        Plot.ruleY([0]),
        Plot.barY(gains, { x: "k", y: "gain", fill: fillOf, rx: 2 }),
        Plot.tip(gains, Plot.pointerX({ x: "k", y: "gain", title: d => `corte #${d.k}\nΔI = ${d.gain.toFixed(3)}`, ...tipStyle() }))
      ]
    });
  }

  function depthCurve(el, { curve, depth }) {
    const rows = curve.flatMap(c => [
      { depth: c.depth, acc: c.trainAcc, name: "Treino", leaves: c.leafCount },
      { depth: c.depth, acc: c.testAcc, name: "Teste", leaves: c.leafCount }
    ]);
    // O eixo começa em 40% como no baseline, mas desce se alguma acurácia ficar abaixo disso.
    const floor = Math.min(0.4, ...rows.map(r => r.acc));
    mount(el, {
      width: 720,
      height: 190,
      marginLeft: 44,
      x: { domain: [1, 7], ticks: 7, tickFormat: d => `d=${d}`, label: null, inset: 8 },
      y: { domain: [floor, 1], tickFormat: "%", label: "acurácia", grid: true },
      color: { domain: ["Treino", "Teste"], range: ["#94a3b8", "#4f46e5"], legend: false },
      marks: [
        Plot.ruleX([depth], { stroke: "#10b981", strokeWidth: 1.6, strokeDasharray: "4 3" }),
        Plot.line(rows, { x: "depth", y: "acc", stroke: "name", strokeWidth: 2.2 }),
        Plot.dot(rows, { x: "depth", y: "acc", fill: "name", r: 3.5 }),
        Plot.text(rows.filter(r => r.depth === 7), { x: "depth", y: "acc", text: "name", fill: "name", dx: 8, textAnchor: "start" }),
        Plot.tip(rows, Plot.pointer({
          x: "depth",
          y: "acc",
          title: d => `${d.name}, profundidade ${d.depth}\nacurácia ${(d.acc * 100).toFixed(1)}%\n${d.leaves} folhas`,
          ...tipStyle()
        }))
      ],
      marginRight: 52
    });
  }

  function regressionChart(el, { train, curves, models }) {
    mount(el, {
      width: 760,
      height: 320,
      marginLeft: 40,
      x: { label: "x" },
      y: { label: "y", grid: true },
      color: { domain: models.map(m => m.name), range: models.map(m => m.color), legend: false },
      marks: [
        Plot.ruleY([0], { strokeOpacity: 0.4 }),
        Plot.dot(train.filter(p => !p.isOutlier), { x: "x", y: "y", r: 3, fill: "#94a3b8" }),
        Plot.dot(train.filter(p => p.isOutlier), { x: "x", y: "y", r: 5, fill: "#dc2626" }),
        Plot.line(curves, { x: "x", y: "y", stroke: "name", strokeWidth: 2.2, curve: "step-after" }),
        Plot.tip(train, Plot.pointer({
          x: "x",
          y: "y",
          title: d => `${d.isOutlier ? "outlier\n" : ""}x = ${d.x.toFixed(2)}\ny = ${d.y.toFixed(2)}`,
          ...tipStyle()
        }))
      ]
    });
  }

  return { impurityCurve, gainChart, depthCurve, regressionChart };
}
