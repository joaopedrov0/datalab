// Árvore em D3: layout de Reingold-Tilford (d3.tree) e transições ao crescer ou podar a árvore.

import { toKeyedHierarchy, isLeafNode, ruleLabel, countsLabel, centerScroll } from "./treeShared.js";

const D3_URL = "https://esm.sh/d3@7.9.0";
const DURATION = 550;

export async function createAdapter() {
  const d3 = await import(D3_URL);

  function renderS3Tree(el, { tree, featureNames, classNames, selectedId, onHover, onToggle }) {
    const root = d3.hierarchy(toKeyedHierarchy(tree), d => d.children);
    // nodeSize garante o espaçamento mínimo entre vizinhos; o viewBox se ajusta ao resultado.
    d3.tree().nodeSize([112, 68])(root);
    const [minX, maxX] = d3.extent(root.descendants(), d => d.x);
    const width = Math.max(540, maxX - minX + 116);
    const height = Math.max(290, root.height * 68 + 64);
    const offsetX = (width - (maxX - minX)) / 2 - minX;

    let svg = d3.select(el).select("svg[data-viz='d3']");
    if (svg.empty()) {
      el.innerHTML = "";
      svg = d3.select(el).append("svg")
        .attr("data-viz", "d3")
        .attr("class", "w-full h-auto block select-none")
        .attr("role", "img")
        .attr("aria-label", "Diagrama da Árvore de Decisão (D3)");
      svg.append("g").attr("class", "d3-links");
      svg.append("g").attr("class", "d3-link-labels");
      svg.append("g").attr("class", "d3-nodes");
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduceMotion ? 0 : DURATION;
    const t = svg.transition().duration(duration);
    // Abaixo de 80% do tamanho natural o texto fica ilegível; a partir daí o contêiner rola.
    svg.style("min-width", `${Math.round(width * 0.8)}px`);
    svg.transition(t).attr("viewBox", `0 0 ${width} ${height}`);

    const posX = d => d.x + offsetX;
    const posY = d => d.y + 32;
    centerScroll(el, posX(root) / width, Math.round(width * 0.8));
    const link = d3.linkVertical().x(p => p[0]).y(p => p[1]);
    const linkPath = d => link({ source: [posX(d.source), posY(d.source)], target: [posX(d.target), posY(d.target)] });
    const collapsedPath = d => link({ source: [posX(d.source), posY(d.source)], target: [posX(d.source), posY(d.source)] });

    svg.select(".d3-links").selectAll("path")
      .data(root.links(), d => d.target.data.key)
      .join(
        enter => enter.append("path")
          .attr("fill", "none")
          .attr("stroke", "rgba(148,163,184,0.65)")
          .attr("stroke-width", 1.6)
          .attr("d", collapsedPath),
        update => update,
        exit => exit.transition(t).attr("d", collapsedPath).style("opacity", 0).remove()
      )
      .transition(t)
      .style("opacity", 1)
      .attr("d", linkPath);

    svg.select(".d3-link-labels").selectAll("text")
      .data(root.links(), d => d.target.data.key)
      .join(
        enter => enter.append("text")
          .attr("text-anchor", "middle")
          .attr("fill", "#94a3b8")
          .attr("font-size", 9)
          .attr("font-family", "JetBrains Mono, monospace")
          .attr("x", d => posX(d.source))
          .attr("y", d => posY(d.source))
          .style("opacity", 0),
        update => update,
        exit => exit.remove()
      )
      .text(d => (d.target.data.key.endsWith("L") ? "Sim" : "Não"))
      .transition(t)
      .style("opacity", 1)
      .attr("x", d => (posX(d.source) + posX(d.target)) / 2)
      .attr("y", d => (posY(d.source) + posY(d.target)) / 2 - 3);

    const nodes = svg.select(".d3-nodes").selectAll("g.d3-node")
      .data(root.descendants(), d => d.data.key)
      .join(
        enter => {
          // Nós novos brotam da posição do pai.
          const g = enter.append("g")
            .attr("class", "d3-node cursor-pointer")
            .attr("transform", d => `translate(${posX(d.parent || d)},${posY(d.parent || d)})`)
            .style("opacity", 0);
          g.append("rect").attr("rx", 7).attr("height", 38).attr("y", -19);
          g.append("text").attr("class", "d3-rule")
            .attr("y", -3).attr("text-anchor", "middle")
            .attr("fill", "#0f172a").attr("font-size", 10.5).attr("font-weight", 700)
            .attr("font-family", "JetBrains Mono, monospace");
          g.append("text").attr("class", "d3-counts")
            .attr("y", 11).attr("text-anchor", "middle")
            .attr("fill", "#475569").attr("font-size", 9)
            .attr("font-family", "JetBrains Mono, monospace");
          return g;
        },
        update => update,
        exit => exit.transition(t)
          .attr("transform", function (d) {
            const parent = d.parent || d;
            return `translate(${posX(parent)},${posY(parent)})`;
          })
          .style("opacity", 0)
          .remove()
      );

    nodes
      .attr("data-node-id", d => d.data.node.id)
      .on("mouseenter", (_, d) => onHover(d.data.node.id))
      .on("mouseleave", () => onHover(null))
      .on("click", (_, d) => onToggle(d.data.node.id));

    nodes.transition(t)
      .style("opacity", 1)
      .attr("transform", d => `translate(${posX(d)},${posY(d)})`);

    nodes.select("rect")
      .attr("x", d => (isLeafNode(d.data.node) ? -44 : -52))
      .attr("width", d => (isLeafNode(d.data.node) ? 88 : 104))
      .transition(t)
      .attr("fill", d => (isLeafNode(d.data.node) ? (d.data.node.prediction === 0 ? "#eef2ff" : "#fef3c7") : "#ffffff"))
      .attr("stroke", d => (isLeafNode(d.data.node) ? (d.data.node.prediction === 0 ? "#6366f1" : "#d97706") : "#cbd5e1"))
      .attr("stroke-width", 1.3);

    nodes.select(".d3-rule").text(d => ruleLabel(d.data.node, featureNames, classNames));
    nodes.select(".d3-counts").text(d => countsLabel(d.data.node));

    highlight(el, selectedId);
  }


  // Destaque via filtro CSS para não disputar com as transições de atributos.
  function highlight(el, nodeId) {
    d3.select(el).selectAll("g.d3-node").each(function () {
      const active = this.getAttribute("data-node-id") === nodeId;
      this.style.filter = active ? "drop-shadow(0 0 4px #10b981) drop-shadow(0 0 2px #10b981)" : "";
    });
  }

  return { s3Tree: renderS3Tree, s3Highlight: highlight };
}
