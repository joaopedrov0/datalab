// Registro do Teste A/B de visualizações do Cap. 1 (Árvores de Decisão).
// Cada adaptador substitui apenas a camada de renderização; o motor matemático é compartilhado.
// As bibliotecas externas só são baixadas quando a variante correspondente é escolhida.

export const VARIANTS = [
  { id: "vanilla", label: "Vanilla", scope: "SVG e Canvas escritos à mão (baseline)", load: null },
  { id: "d3", label: "D3", scope: "Estação 3: árvore com transições ao crescer e podar", load: () => import("./d3Tree.js") },
  { id: "plot", label: "Observable Plot", scope: "Estações 2 e 3: curvas e gráfico de ganho com tooltips", load: () => import("./plotCharts.js") },
  { id: "echarts", label: "ECharts", scope: "Estação 3: árvore colapsável com zoom, arraste e tooltips", load: () => import("./echartsTree.js") },
  { id: "rough", label: "Rough.js", scope: "Estação 1: plano e árvore em traço desenhado à mão", load: () => import("./roughStation1.js") },
  { id: "scrolly", label: "Scrollama", scope: "Capítulo inteiro: passos de leitura que comandam um palco fixo", load: () => import("./scrolly.js") }
];

export function resolveVariant(search = "") {
  const requested = new URLSearchParams(search).get("variant");
  return VARIANTS.find(v => v.id === requested) || VARIANTS[0];
}

// A query vem antes do hash: trocar de variante recarrega a página e descarta instâncias antigas.
export function variantHref(variantId, chapterId) {
  return `?variant=${variantId}#chapter/${chapterId}`;
}

export function renderVariantSwitcher(active, chapterId) {
  const links = VARIANTS.map(v => {
    const isActive = v.id === active.id;
    const cls = isActive
      ? "bg-indigo-600 text-white font-semibold"
      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800";
    return `<a href="${variantHref(v.id, chapterId)}" ${isActive ? 'aria-current="true"' : ""} class="px-2 py-1 rounded-md transition-colors ${cls}">${v.label}</a>`;
  }).join("");

  return `
    <nav aria-label="Variantes do Teste A/B" class="p-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 space-y-1.5 text-[11px]">
      <div class="flex flex-wrap items-center gap-1">
        <span class="font-mono uppercase tracking-wider text-slate-400 mr-1">Teste A/B</span>
        ${links}
      </div>
      <p class="text-slate-500">
        ${active.scope}
        <span id="dt-variant-status" role="status" class="font-mono ml-1"></span>
      </p>
    </nav>
  `;
}
