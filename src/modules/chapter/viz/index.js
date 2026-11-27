// Camada de visualização do Cap. 1: D3 (árvore da Estação 3) e Observable Plot (gráficos).
// Os renderizadores SVG do próprio capítulo continuam como fallback se o CDN falhar.

const ADAPTERS = [
  { name: "D3", load: () => import("./d3Tree.js") },
  { name: "Observable Plot", load: () => import("./plotCharts.js") }
];

// Cada biblioteca carrega de forma independente: a falha de uma não derruba a outra.
export async function loadVizHooks(adapters = ADAPTERS) {
  const results = await Promise.allSettled(
    adapters.map(async adapter => (await adapter.load()).createAdapter())
  );

  const hooks = {};
  const failed = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      Object.assign(hooks, result.value);
    } else {
      console.error(`[Visualização] Falha ao carregar ${adapters[i].name}`, result.reason);
      failed.push(adapters[i].name);
    }
  });

  return { hooks, failed };
}
