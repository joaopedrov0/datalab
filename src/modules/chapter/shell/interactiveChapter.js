// Estrutura comum dos capítulos interativos: slides, aba de teoria, sumário, paginação,
// ampliação de estação e carregamento das bibliotecas de visualização.
//
// Cada capítulo entrega um "spec":
//   { stations: [{ id, title, intro, stage, setup(root, viz) => render }], theory, loadViz? }
// "stage" é o HTML de um único elemento com id terminado em "-stage".

import { getAdjacentChapters } from "../../../data/curriculum.js";
import { renderAutoChapterToc } from "../../../components/ChapterToc.js";
import { renderMath } from "../../../utils/mathRenderer.js";
import { initGlossaryTooltips } from "../../../components/GlossaryTooltip.js";
import { Icons } from "../../../components/Icons.js";
import { createSlideDeck } from "./slideDeck.js";
import { keepChartsLegible } from "./legibleCharts.js";

const TAB_BASE = "px-3.5 py-1.5 rounded-md text-xs transition-colors";
const TAB_ACTIVE = `${TAB_BASE} font-semibold bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm`;
const TAB_IDLE = `${TAB_BASE} font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white`;

function paginationHtml(chapterId) {
  const { prev, next } = getAdjacentChapters(chapterId);
  if (!prev && !next) return "";
  const link = (chap, label, icon, alignment) => `
    <a href="#chapter/${chap.id}" class="inline-flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors ${alignment === "right" ? "ml-auto flex-row-reverse text-right" : "text-left"}">
      ${icon}
      <span class="flex flex-col">
        <span class="text-[11px] text-slate-400">${label}</span>
        <span class="text-sm font-semibold">Cap. ${chap.number} — ${chap.title}</span>
      </span>
    </a>
  `;
  return `
    <nav class="flex flex-wrap items-center justify-between gap-4 pt-8 mt-10 border-t border-slate-200 dark:border-slate-800" aria-label="Paginação de Capítulos">
      ${prev ? link(prev, "Anterior", Icons.arrowLeft("w-4 h-4 shrink-0"), "left") : "<span></span>"}
      ${next ? link(next, "Próximo", Icons.arrowRight("w-4 h-4 shrink-0"), "right") : ""}
    </nav>
  `;
}

function stationHtml(station, index) {
  return `
    <section id="${station.id}" class="space-y-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <h3 class="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">${index + 1}. ${station.title}</h3>
        <button type="button" data-expand-station="${index}" class="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
          Ampliar estação
        </button>
      </div>
      ${station.intro}
      ${station.stage}
    </section>
  `;
}

function shellHtml(axis, chapter, spec) {
  return `
    <div class="chapter-root space-y-6">
      <div class="chapter-breadcrumbs flex flex-wrap items-center gap-1.5 pb-3 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
        <a href="#overview" class="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Início</a>
        <span>/</span>
        <span class="text-slate-900 dark:text-slate-100 font-semibold truncate">Capítulo ${chapter.number}</span>
      </div>

      <div class="chapter-columns flex gap-8 items-start relative">
        <div id="chapter-main" class="flex-1 min-w-0 max-w-4xl space-y-8">
          <header class="chapter-header space-y-4">
            <div>
              <span class="chapter-kicker text-[11px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
                ${axis.title} &bull; Capítulo ${chapter.number}
              </span>
              <h1 class="chapter-title-accent text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">${chapter.title}</h1>
            </div>

            <div role="tablist" aria-label="Modo de visualização do capítulo" class="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button type="button" role="tab" id="tab-btn-demos" aria-selected="true" aria-controls="tab-panel-demos" class="${TAB_ACTIVE}">
                Demonstrações <span class="ml-1 font-mono text-[10px] opacity-75">${spec.stations.length}</span>
              </button>
              <button type="button" role="tab" id="tab-btn-theory" aria-selected="false" aria-controls="tab-panel-theory" class="${TAB_IDLE}">
                Texto &amp; Teoria
              </button>
            </div>

            <div id="chapter-slide-nav" class="chapter-slide-nav"></div>
            <span id="chapter-viz-status" role="status" class="text-[11px] font-mono text-amber-700 dark:text-amber-400"></span>
          </header>

          <div id="tab-panel-demos" role="tabpanel" aria-labelledby="tab-btn-demos">
            ${spec.stations.map(stationHtml).join("")}
          </div>

          <article id="tab-panel-theory" role="tabpanel" aria-labelledby="tab-btn-theory" class="hidden editorial-prose space-y-10 text-slate-700 dark:text-slate-300">
            ${spec.theory}
          </article>

          <div class="chapter-pagination">${paginationHtml(chapter.id)}</div>
        </div>

        <aside id="chapter-toc-slot" class="hidden xl:block w-56 shrink-0 sticky top-6 self-start"></aside>
      </div>
    </div>

    <dialog id="chapter-expand-dialog" class="chapter-fullscreen" data-slide-fullscreen tabindex="-1" aria-labelledby="chapter-expand-title">
      <div class="chapter-fullscreen-bar">
        <h2 id="chapter-expand-title" class="chapter-fullscreen-title"></h2>
        <div id="chapter-expand-nav" class="chapter-fullscreen-nav"></div>
        <button type="button" class="chapter-fullscreen-close">Sair da tela cheia (Esc)</button>
      </div>
      <div id="chapter-expand-body" class="chapter-fullscreen-body fit-scope"></div>
    </dialog>
  `;
}

// Tela cheia: a estação atual e a barra dos slides vão para o diálogo e voltam ao fechar.
function setupFullscreen(container, stations, renderers, getDeck) {
  const dialog = container.querySelector("#chapter-expand-dialog");
  const body = container.querySelector("#chapter-expand-body");
  const supported = Boolean(dialog) && typeof dialog.showModal === "function";
  let expanded = null;

  function restoreStage() {
    if (!expanded) return;
    expanded.parent.appendChild(expanded.element);
    renderers[expanded.index]?.();
    expanded = null;
  }

  function show(index) {
    restoreStage();
    const element = container.querySelectorAll("#tab-panel-demos section")[index]?.querySelector('[id$="-stage"]');
    if (!element) return;
    expanded = { element, parent: element.parentNode, index };
    body.appendChild(element);
    body.scrollTop = 0;
    container.querySelector("#chapter-expand-title").textContent = `${index + 1}. ${stations[index].title}`;
    renderers[index]?.();
    // O foco se perde quando o elemento focado sai da tela ou fica desabilitado.
    const focused = globalThis.document.activeElement;
    if (!dialog.contains(focused) || focused.disabled || focused.hidden) dialog.focus();
  }

  function close() {
    restoreStage();
    const bar = getDeck()?.bar;
    if (bar) container.querySelector("#chapter-slide-nav").appendChild(bar);
    if (dialog.open) dialog.close();
  }

  if (supported) {
    container.querySelectorAll("[data-expand-station]").forEach(button => {
      button.addEventListener("click", () => {
        const deck = getDeck();
        if (!deck) return;
        container.querySelector("#chapter-expand-nav").appendChild(deck.bar);
        dialog.showModal();
        show(Number(button.getAttribute("data-expand-station")));
      });
    });
    dialog.querySelector(".chapter-fullscreen-close")?.addEventListener("click", close);
    dialog.addEventListener("cancel", e => { e.preventDefault(); close(); });
  }

  return { isOpen: () => supported && dialog.open, show };
}

export function renderInteractiveChapter(container, axis, chapter, spec) {
  container.innerHTML = shellHtml(axis, chapter, spec);

  const demosPanel = container.querySelector("#tab-panel-demos");
  const theoryPanel = container.querySelector("#tab-panel-theory");
  const demosTab = container.querySelector("#tab-btn-demos");
  const theoryTab = container.querySelector("#tab-btn-theory");
  const tocSlot = container.querySelector("#chapter-toc-slot");

  // O sumário lateral acompanha só a leitura; nas demonstrações a navegação é a dos slides.
  const toc = renderAutoChapterToc(theoryPanel);
  if (tocSlot && toc?.element) tocSlot.appendChild(toc.element);

  function syncPresentation(presenting) {
    globalThis.document.documentElement.classList.toggle("is-presenting", presenting);
    if (tocSlot?.style) tocSlot.style.display = presenting ? "none" : "";
  }

  function switchTab(showDemos) {
    demosPanel.classList.toggle("hidden", !showDemos);
    theoryPanel.classList.toggle("hidden", showDemos);
    demosTab.setAttribute("aria-selected", String(showDemos));
    theoryTab.setAttribute("aria-selected", String(!showDemos));
    demosTab.className = showDemos ? TAB_ACTIVE : TAB_IDLE;
    theoryTab.className = showDemos ? TAB_IDLE : TAB_ACTIVE;
    syncPresentation(showDemos);
    if (!showDemos) toc.refresh(theoryPanel);
    const scope = showDemos ? demosPanel : theoryPanel;
    renderMath(scope);
    initGlossaryTooltips(scope);
  }

  demosTab.addEventListener("click", () => switchTab(true));
  theoryTab.addEventListener("click", () => switchTab(false));
  syncPresentation(true);

  // Hooks de D3 e Plot, preenchidos após o download; vazio significa renderização local.
  const viz = {};
  const renderers = spec.stations.map(station => station.setup(container, viz));
  const renderAll = () => renderers.forEach(render => render?.());

  // A renderização local aparece de imediato; D3 e Plot assumem depois do download.
  async function activateViz() {
    const status = container.querySelector("#chapter-viz-status");
    const { hooks, failed } = await spec.loadViz();
    if (container.isConnected === false) return;
    try {
      Object.assign(viz, hooks);
      renderAll();
    } catch (err) {
      console.error("[Visualização] Falha ao desenhar; voltando à renderização local", err);
      Object.keys(viz).forEach(key => delete viz[key]);
      renderAll();
      failed.push("desenho");
    }
    if (status && failed.length) status.textContent = `Versão simplificada em uso (falha: ${failed.join(", ")}).`;
  }

  let deck = null;
  const fullscreen = setupFullscreen(container, spec.stations, renderers, () => deck);
  renderAll();

  const { next } = getAdjacentChapters(chapter.id);
  deck = createSlideDeck(demosPanel, {
    navSlot: container.querySelector("#chapter-slide-nav"),
    nextChapter: next && { href: `#chapter/${next.id}`, label: `Cap. ${next.number} — ${next.title}` },
    onShow: index => {
      if (fullscreen.isOpen()) fullscreen.show(index);
      else renderers[index]?.();
    }
  });

  keepChartsLegible(demosPanel);
  // Na tela cheia o palco muda de pai e deixa de ser observado pelo painel.
  keepChartsLegible(container.querySelector("#chapter-expand-body"));

  // Sem navegador real (testes em Node) não há CDN para carregar.
  if (spec.loadViz && typeof globalThis.window?.location?.origin === "string") activateViz();

  setTimeout(() => {
    renderMath(container);
    initGlossaryTooltips(container);
  }, 10);
}
