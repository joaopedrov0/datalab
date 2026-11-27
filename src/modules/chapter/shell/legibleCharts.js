// Em telas estreitas um SVG encolhido deixa o texto ilegível. Aqui o gráfico ganha uma
// largura mínima que preserva o texto e passa a rolar dentro do próprio contêiner.

export const MIN_TEXT_PX = 9;
const NARROW_QUERY = "(max-width: 1023px)";

// Largura que o SVG precisa ter para o menor texto chegar a MIN_TEXT_PX. Devolve 0
// quando o gráfico já está legível na largura disponível.
export function requiredWidth({ viewBoxWidth, smallestFont, availableWidth, minTextPx = MIN_TEXT_PX }) {
  if (!viewBoxWidth || !smallestFont || !availableWidth) return 0;
  const needed = Math.ceil((viewBoxWidth * minTextPx) / smallestFont);
  return needed > availableWidth + 1 ? needed : 0;
}

function fontSizeOf(text) {
  return parseFloat(globalThis.window.getComputedStyle(text).fontSize) || 0;
}

function adjust(svg) {
  const box = svg.viewBox?.baseVal;
  const parent = svg.parentElement;
  if (!box?.width || !parent?.clientWidth) return;

  const sizes = [...svg.querySelectorAll("text")].filter(t => t.textContent.trim()).map(fontSizeOf).filter(Boolean);
  if (!sizes.length) return;

  const width = requiredWidth({ viewBoxWidth: box.width, smallestFont: Math.min(...sizes), availableWidth: parent.clientWidth });
  if (!width) return;

  // !important: D3 e Observable Plot definem dimensões no próprio elemento.
  svg.style.setProperty("min-width", `${width}px`, "important");
  svg.style.setProperty("width", `${width}px`, "important");
  svg.style.setProperty("max-width", "none", "important");
  svg.style.setProperty("height", "auto", "important");
  parent.classList.add("chart-scroll");
}

// Observa os redesenhos: cada render() troca o SVG, e o ajuste precisa ser refeito.
export function keepChartsLegible(root) {
  const win = globalThis.window;
  if (!root || typeof win?.matchMedia !== "function" || typeof globalThis.MutationObserver !== "function") return null;
  if (!win.matchMedia(NARROW_QUERY).matches) return null;

  let scheduled = false;
  const apply = () => {
    scheduled = false;
    root.querySelectorAll("svg[viewBox]").forEach(adjust);
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    win.requestAnimationFrame(apply);
  };

  const observer = new MutationObserver(schedule);
  // "class" cobre a troca de slide: um gráfico oculto não tem largura para ser medido.
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  schedule();
  return { observer, apply: schedule };
}
