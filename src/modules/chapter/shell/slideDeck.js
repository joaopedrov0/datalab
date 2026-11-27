// Passagem de slides do painel interativo de um capítulo: uma seção por tela.

export function clampSlide(index, total) {
  return Math.max(0, Math.min(total - 1, index));
}

// Dentro destes elementos as setas têm função própria (mover slider, trocar opção).
const KEYBOARD_OWNERS = "input, select, textarea, [contenteditable='true']";
const KEY_STEPS = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 };

export function createSlideDeck(panel, { navSlot, nextChapter, onShow } = {}) {
  const slides = Array.from(panel.querySelectorAll(":scope > section"));
  if (slides.length === 0) return null;

  const titles = slides.map(s => (s.querySelector("h3")?.textContent || "").trim().replace(/^\d+\.\s*/, ""));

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
    <span class="slide-counter" aria-live="polite"></span>
    <button type="button" data-slide-step="1" class="slide-arrow" aria-label="Próxima seção">→</button>
    ${nextChapter ? `
      <a href="${nextChapter.href}" class="slide-next-chapter" title="${nextChapter.label}" hidden>Próximo capítulo →</a>
    ` : ""}
  `;

  const viewport = document.createElement("div");
  viewport.className = "slide-viewport";
  slides.forEach(slide => {
    slide.classList.add("slide", "fit-scope");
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
    const counter = bar.querySelector(".slide-counter");
    if (counter) counter.textContent = `${current + 1} / ${slides.length}`;
    viewport.scrollTop = 0;
    // Em telas estreitas a página rola: o novo slide precisa começar à vista.
    const top = panel.getBoundingClientRect?.().top;
    if (top < 0 && globalThis.window?.innerWidth < 1024) panel.scrollIntoView({ block: "start", behavior: "auto" });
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
    // Outros diálogos bloqueiam o atalho; a tela cheia dos slides, não.
    if (document.querySelector("dialog[open]:not([data-slide-fullscreen])")) return;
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

  return { bar, goTo, get current() { return current; } };
}
