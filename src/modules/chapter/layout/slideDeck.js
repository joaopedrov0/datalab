// Modo "passagem de slides" para o painel interativo de um capítulo: uma seção por tela.
// Teste A/B contra o layout empilhado, ativado por ?layout=slides.

export const LAYOUTS = [
  { id: "stack", label: "Empilhado" },
  { id: "slides", label: "Slides" }
];

export function resolveLayout(search = "") {
  const requested = new URLSearchParams(search).get("layout");
  return LAYOUTS.find(l => l.id === requested) || LAYOUTS[0];
}

// A query vem antes do hash: trocar de layout recarrega a página com o capítulo limpo.
export function layoutHref(layoutId, chapterId) {
  return `?layout=${layoutId}#chapter/${chapterId}`;
}

export function renderLayoutSwitcher(active, chapterId) {
  const links = LAYOUTS.map(l => {
    const isActive = l.id === active.id;
    const cls = isActive
      ? "bg-indigo-600 text-white font-semibold"
      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800";
    return `<a href="${layoutHref(l.id, chapterId)}" ${isActive ? 'aria-current="true"' : ""} class="px-2 py-1 rounded-md transition-colors ${cls}">${l.label}</a>`;
  }).join("");

  return `
    <nav aria-label="Teste A/B de layout" class="inline-flex flex-wrap items-center gap-1 text-[11px]">
      <span class="font-mono uppercase tracking-wider text-slate-400 mr-1">Layout (A/B)</span>
      ${links}
    </nav>
  `;
}

export function clampSlide(index, total) {
  return Math.max(0, Math.min(total - 1, index));
}

// Dentro destes elementos as setas têm função própria (mover slider, trocar opção).
const KEYBOARD_OWNERS = "input, select, textarea, [contenteditable='true'], dialog[open]";
const KEY_STEPS = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 };

export function createSlideDeck(panel, { navSlot, nextChapter, onShow } = {}) {
  const slides = Array.from(panel.querySelectorAll(":scope > section"));
  if (slides.length === 0) return null;

  const titles = slides.map(s => s.querySelector("h3")?.textContent.trim().replace(/^\d+\.\s*/, "") || "");

  panel.classList.remove("space-y-14");
  panel.classList.add("slide-deck");

  const bar = document.createElement("div");
  bar.className = "slide-bar";
  bar.innerHTML = `
    <button type="button" data-slide-step="-1" class="slide-arrow" aria-label="Seção anterior">←</button>
    <ol class="slide-dots">
      ${titles.map((title, i) => `
        <li><button type="button" data-slide-index="${i}" class="slide-dot" title="${title}" aria-label="Seção ${i + 1}: ${title}">${i + 1}</button></li>
      `).join("")}
    </ol>
    <button type="button" data-slide-step="1" class="slide-arrow" aria-label="Próxima seção">→</button>
    ${nextChapter ? `
      <a href="${nextChapter.href}" class="slide-next-chapter" title="${nextChapter.label}" hidden>Próximo capítulo →</a>
    ` : ""}
  `;

  const viewport = document.createElement("div");
  viewport.className = "slide-viewport";
  slides.forEach(slide => {
    slide.classList.add("slide");
    viewport.appendChild(slide);
  });
  panel.appendChild(viewport);
  if (navSlot) navSlot.appendChild(bar);
  else panel.prepend(bar);

  let current = 0;

  function goTo(index) {
    current = clampSlide(index, slides.length);
    slides.forEach((slide, i) => slide.classList.toggle("is-current", i === current));
    bar.querySelectorAll("[data-slide-index]").forEach((dot, i) => {
      if (i === current) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });
    bar.querySelector('[data-slide-step="-1"]').disabled = current === 0;
    const isLast = current === slides.length - 1;
    const forward = bar.querySelector('[data-slide-step="1"]');
    const chapterLink = bar.querySelector(".slide-next-chapter");
    forward.disabled = isLast;
    // No último slide, o avanço passa a levar ao capítulo seguinte.
    if (chapterLink) {
      chapterLink.hidden = !isLast;
      forward.hidden = isLast;
    }
    viewport.scrollTop = 0;
    // Visualizações que medem a própria largura precisam redesenhar já visíveis.
    onShow?.(current);
  }

  bar.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-slide-index")) goTo(Number(button.getAttribute("data-slide-index")));
    else goTo(current + Number(button.getAttribute("data-slide-step")));
  });

  function onKeydown(e) {
    const step = KEY_STEPS[e.key];
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
    // offsetParent nulo: o painel está oculto (aba de teoria).
    if (panel.offsetParent === null || e.target.closest?.(KEYBOARD_OWNERS)) return;
    if (document.querySelector("dialog[open]")) return;
    e.preventDefault();
    goTo(current + step);
  }

  // A SPA troca de rota sem desmontar componentes; o atalho global precisa ser removido à mão.
  function cleanup() {
    if (panel.isConnected) return;
    document.removeEventListener("keydown", onKeydown);
    window.removeEventListener("hashchange", scheduleCleanup);
  }
  const scheduleCleanup = () => setTimeout(cleanup, 0);

  document.addEventListener("keydown", onKeydown);
  window.addEventListener("hashchange", scheduleCleanup);

  goTo(0);

  return { goTo, get current() { return current; } };
}
