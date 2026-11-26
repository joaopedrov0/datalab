// Utilidades puras compartilhadas pelas variantes de árvore (sem DOM e sem dependências).

export function isLeafNode(node) {
  return node.isLeaf || (!node.left && !node.right);
}

export function ruleLabel(node, featureNames, classNames) {
  if (isLeafNode(node)) return classNames[node.prediction] || `C${node.prediction}`;
  return `${featureNames[node.feature === "x" ? 0 : 1]} ≤ ${node.threshold.toFixed(2)}`;
}

export function countsLabel(node) {
  return `n=${node.counts.total} (${node.counts.c0}/${node.counts.c1})`;
}

// Rola um contêiner estreito para que a fração dada do conteúdo (a raiz) fique no centro.
export function centerScroll(el, fraction, contentWidth) {
  const overflow = contentWidth - el.clientWidth;
  if (overflow > 0) el.scrollLeft = fraction * contentWidth - el.clientWidth / 2;
}

// Estimativa, em unidades de separação (1 entre folhas irmãs, 2 entre primas), da largura
// da árvore e da posição da raiz. Segue as regras do Reingold-Tilford usado pelo ECharts.
export function layoutUnits(root) {
  let cursor = 0;
  let previousParent;
  function place(node, parent) {
    if (!isLeafNode(node)) return (place(node.left, node) + place(node.right, node)) / 2;
    if (previousParent !== undefined) cursor += parent === previousParent ? 1 : 2;
    previousParent = parent;
    return cursor;
  }
  const rootUnit = place(root, null);
  return { units: cursor, rootFraction: cursor ? rootUnit / cursor : 0.5 };
}

// Os ids do motor (n0, n1...) seguem a pré-ordem e mudam quando a árvore cresce.
// A chave por caminho ("r", "rL", "rLR") identifica a mesma posição entre dois treinos.
export function toKeyedHierarchy(node, key = "r") {
  return {
    key,
    node,
    children: isLeafNode(node)
      ? []
      : [toKeyedHierarchy(node.left, `${key}L`), toKeyedHierarchy(node.right, `${key}R`)]
  };
}
