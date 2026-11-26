// Componente de Cabeçalho do DataLab em duas faixas:
// 1. Barra superior limpa (Logo + Rotas Globais + Dataset + Tema) — não sticky para liberar altura útil
// 2. Menu horizontal de Eixos (Eixo Experimental + 10 Eixos Canônicos)

import { toggleTheme } from "../theme.js";
import { getActiveDataset, onDatasetChange } from "../data/datasetStore.js";
import { EXPERIMENTAL_AXES, CURRICULUM_AXES, getAxisForRoute } from "../data/curriculum.js";
import { renderDatasetSelectorModal } from "./DatasetSelectorModal.js";
import { Icons } from "./Icons.js";

export function renderHeader(onNavigate, onToggleMobileSidebar, activeRoute = "overview") {
  const header = document.createElement("header");
  header.className = "bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors";

  const activeAxis = getAxisForRoute(activeRoute);

  function getActiveDatasetText() {
    const active = getActiveDataset();
    return active.name;
  }

  const globalLinks = [
    { route: "overview", label: "Início" },
    { route: "labs", label: "Hub de Labs" },
    { route: "mylab", label: "Meu Lab (CSV)" },
    { route: "quizzes", label: "Quizzes" },
    { route: "tracking", label: "Status" }
  ];

  function isGlobalActive(route) {
    if (route === "labs") return activeRoute.startsWith("labs");
    return activeRoute === route;
  }

  header.innerHTML = `
    <!-- Faixa 1: Identidade, Rotas Globais, Dataset e Tema -->
    <div class="max-w-[1480px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
      <div class="flex items-center gap-3 min-w-0">
        <button id="mobile-sidebar-toggle" class="lg:hidden p-2 rounded-md text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="Abrir Menu">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>

        <a href="#overview" id="header-logo-btn" class="flex items-center gap-2.5 cursor-pointer shrink-0">
          <div class="w-8 h-8 rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 flex items-center justify-center font-mono font-bold text-sm">
            DL
          </div>
          <span class="text-base font-bold text-slate-900 dark:text-white tracking-tight">DataLab</span>
        </a>

        <nav class="hidden md:flex items-center gap-1 ml-4 pl-4 border-l border-slate-200 dark:border-slate-800" aria-label="Navegação Principal">
          ${globalLinks.map(link => {
            const active = isGlobalActive(link.route);
            return `
              <button type="button" data-nav-route="${link.route}" class="header-nav-btn px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                active
                  ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
              }">
                ${link.label}
              </button>
            `;
          }).join("")}
        </nav>
      </div>

      <div class="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <button id="header-dataset-btn" class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors" title="Gerenciar e trocar dataset">
          <span class="text-slate-500 dark:text-slate-400">${Icons.database("w-3.5 h-3.5")}</span>
          <span class="hidden sm:inline text-slate-500 dark:text-slate-400">Dataset:</span>
          <span id="header-dataset-name" class="font-semibold truncate max-w-[120px]">${getActiveDatasetText()}</span>
        </button>

        <button id="theme-toggle-btn" class="p-2 rounded-md bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-700" aria-label="Alternar Tema">
          <span id="theme-sun-icon" class="hidden dark:block text-slate-200">${Icons.sun("w-4 h-4")}</span>
          <span id="theme-moon-icon" class="block dark:hidden text-slate-700">${Icons.moon("w-4 h-4")}</span>
        </button>
      </div>
    </div>

    <!-- Faixa 2: Menu Horizontal de Eixos -->
    <div class="border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/60">
      <nav class="max-w-[1480px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto axis-ribbon text-xs" aria-label="Eixos de Conteúdo">
        ${EXPERIMENTAL_AXES.map(axis => {
          const isAxisActive = activeAxis && activeAxis.id === axis.id;
          const firstChap = axis.chapters[0];
          const targetRoute = firstChap ? `chapter/${firstChap.id}` : `axis/${axis.id}`;
          return `
            <button type="button" data-nav-route="${targetRoute}" class="header-axis-btn inline-flex items-center gap-1.5 px-2.5 py-2.5 shrink-0 border-b-2 transition-colors whitespace-nowrap ${
              isAxisActive
                ? "border-indigo-600 dark:border-indigo-400 text-indigo-700 dark:text-indigo-300 font-semibold"
                : "border-transparent text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium"
            }">
              <span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-indigo-600 text-white dark:bg-indigo-500">
                ${axis.badge || "EXP"}
              </span>
              <span>${axis.title}</span>
            </button>
          `;
        }).join("")}

        <span class="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1.5 shrink-0" aria-hidden="true"></span>

        ${CURRICULUM_AXES.map(axis => {
          const isAxisActive = activeAxis && activeAxis.id === axis.id;
          return `
            <button type="button" data-nav-route="axis/${axis.id}" class="header-axis-btn inline-flex items-center gap-1.5 px-2.5 py-2.5 shrink-0 border-b-2 transition-colors whitespace-nowrap ${
              isAxisActive
                ? "border-indigo-600 dark:border-indigo-400 text-indigo-700 dark:text-indigo-300 font-semibold"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }" title="${axis.title}">
              <span class="font-mono text-[10px] opacity-70">${axis.number}.</span>
              <span class="capitalize">${axis.slug.replace("-", " ")}</span>
            </button>
          `;
        }).join("")}
      </nav>
    </div>
  `;

  // Listeners
  header.querySelector("#theme-toggle-btn").addEventListener("click", () => {
    toggleTheme();
  });

  header.querySelector("#header-logo-btn").addEventListener("click", (e) => {
    e.preventDefault();
    if (onNavigate) onNavigate("overview");
  });

  header.querySelector("#header-dataset-btn").addEventListener("click", () => {
    renderDatasetSelectorModal();
  });

  header.querySelectorAll("[data-nav-route]").forEach(btn => {
    btn.addEventListener("click", () => {
      const route = btn.getAttribute("data-nav-route");
      if (onNavigate && route) onNavigate(route);
    });
  });

  const mobileToggle = header.querySelector("#mobile-sidebar-toggle");
  if (mobileToggle && onToggleMobileSidebar) {
    mobileToggle.addEventListener("click", onToggleMobileSidebar);
  }

  onDatasetChange((newActive) => {
    const nameEl = header.querySelector("#header-dataset-name");
    if (nameEl) nameEl.textContent = newActive.name;
  });

  return header;
}
