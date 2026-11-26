// Variante ECharts: árvore colapsável com zoom, arraste e tooltips.

import { toKeyedHierarchy, isLeafNode, ruleLabel, countsLabel, centerScroll, layoutUnits } from "./treeShared.js";

const ECHARTS_URL = "https://esm.sh/echarts@6.1.0";

export async function createAdapter() {
  const echarts = await import(ECHARTS_URL);
  let chart = null;
  let handlers = {};

  function ensureChart(el) {
    if (chart && chart.getDom().isConnected) return chart;

    el.innerHTML = "";
    const box = document.createElement("div");
    box.setAttribute("data-viz", "echarts");
    box.style.width = "100%";
    box.style.height = "330px";
    el.appendChild(box);

    const instance = echarts.init(box, null, { renderer: "svg" });
    instance.on("mouseover", p => p.data?.nodeId && handlers.onHover(p.data.nodeId));
    instance.on("mouseout", () => handlers.onHover(null));
    instance.on("click", p => p.data?.nodeId && handlers.onToggle(p.data.nodeId));

    const resizer = new ResizeObserver(() => instance.resize());
    resizer.observe(box);

    // A SPA troca de rota sem desmontar componentes; a instância precisa ser liberada à mão.
    const cleanup = () => {
      if (box.isConnected) return;
      resizer.disconnect();
      instance.dispose();
      window.removeEventListener("hashchange", cleanup);
    };
    window.addEventListener("hashchange", () => setTimeout(cleanup, 0));

    chart = instance;
    return chart;
  }

  function renderS3Tree(el, { tree, featureNames, classNames, onHover, onToggle }) {
    handlers = { onHover, onToggle };
    const instance = ensureChart(el);
    // Os símbolos têm tamanho fixo: sem largura mínima por folha eles se sobrepõem.
    const { units, rootFraction } = layoutUnits(tree);
    const minWidth = (units + 1) * 96 + 112;
    instance.getDom().style.minWidth = `${minWidth}px`;
    el.classList.add("overflow-x-auto");
    instance.resize();
    // 56 px é a margem lateral da série.
    centerScroll(el, (56 + rootFraction * (minWidth - 112)) / minWidth, minWidth);

    function toData({ node, children }) {
      const leaf = isLeafNode(node);
      return {
        name: `${ruleLabel(node, featureNames, classNames)}\n${countsLabel(node)}`,
        nodeId: node.id,
        impurity: node.impurity,
        gain: node.gain,
        itemStyle: {
          color: leaf ? (node.prediction === 0 ? "#eef2ff" : "#fef3c7") : "#ffffff",
          borderColor: leaf ? (node.prediction === 0 ? "#6366f1" : "#d97706") : "#94a3b8",
          borderWidth: 1.4
        },
        children: children.map(toData)
      };
    }

    instance.setOption({
      tooltip: {
        confine: true,
        formatter: p => [
          `<strong>${echarts.format.encodeHTML(p.data.name).replace("\n", "</strong><br>")}`,
          `Impureza: ${p.data.impurity.toFixed(3)}`,
          p.data.gain === undefined ? "Folha" : `Ganho: ${p.data.gain.toFixed(3)}`
        ].join("<br>")
      },
      series: [{
        type: "tree",
        orient: "TB",
        data: [toData(toKeyedHierarchy(tree))],
        left: 56,
        right: 56,
        top: 28,
        bottom: 28,
        roam: true,
        expandAndCollapse: true,
        initialTreeDepth: -1,
        symbol: "roundRect",
        symbolSize: [92, 34],
        edgeShape: "curve",
        lineStyle: { color: "rgba(148,163,184,0.65)", width: 1.6 },
        label: { position: "inside", color: "#0f172a", fontSize: 9.5, lineHeight: 13, fontFamily: "JetBrains Mono, monospace" },
        leaves: { label: { position: "inside" } },
        emphasis: { itemStyle: { borderColor: "#10b981", borderWidth: 3 } },
        animationDuration: 450,
        animationDurationUpdate: 550
      }]
    }, true);
  }

  return { s3Tree: renderS3Tree };
}
