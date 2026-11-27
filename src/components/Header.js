// Cabeçalho de faixa única (não sticky): marca, menu horizontal de Eixos e botão de menu.
// Rotas globais, dataset e tema ficam no menu expansível (Popover API: fecha no Esc e no clique fora).

import { toggleTheme, isDarkMode } from "../theme.js";
import { getActiveDataset, onDatasetChange } from "../data/datasetStore.js";
import { EXPERIMENTAL_AXES, CURRICULUM_AXES, ENABLED_MODULES, getAxisForRoute, isRouteEnabled } from "../data/curriculum.js";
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
    { route: "labs", label: "Hub de Labs" },
    { route: "mylab", label: "Meu Lab (CSV)" },
    { route: "quizzes", label: "Quizzes" },
    { route: "tracking", label: "Status" }
  ].filter(link => isRouteEnabled(link.route));

  const experimentalAxes = EXPERIMENTAL_AXES.filter(a => ENABLED_MODULES.includes(a.id));
  const canonicalAxes = CURRICULUM_AXES.filter(a => ENABLED_MODULES.includes(a.id));

  function isGlobalActive(route) {
    if (route === "labs") return activeRoute.startsWith("labs");
    return activeRoute === route;
  }

  header.innerHTML = `
    <div class="flex items-center gap-2 px-3 sm:px-4 h-10">
      <button id="mobile-sidebar-toggle" class="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="Abrir lista de capítulos">
        ${Icons.list("w-5 h-5")}
      </button>

      <a href="#overview" id="header-logo-btn" class="flex items-center gap-2 cursor-pointer shrink-0 pr-3 border-r border-slate-200 dark:border-slate-800" aria-label="DataLab — página inicial">
        <span class="w-6 h-6 rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 flex items-center justify-center font-mono font-bold text-[10px]">DL</span>
        <span class="hidden sm:inline text-sm font-bold text-slate-900 dark:text-white tracking-tight">DataLab</span>
      </a>

      <nav class="flex-1 min-w-0 h-full flex items-stretch gap-1 overflow-x-auto axis-ribbon text-xs" aria-label="Eixos de Conteúdo">
        ${experimentalAxes.map(axis => {
          const isAxisActive = activeAxis && activeAxis.id === axis.id;
          const firstChap = axis.chapters[0];
          const targetRoute = firstChap ? `chapter/${firstChap.id}` : `axis/${axis.id}`;
          return `
            <button type="button" data-nav-route="${targetRoute}" class="header-axis-btn inline-flex items-center gap-1.5 px-2.5 shrink-0 border-b-2 transition-colors whitespace-nowrap ${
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

        ${canonicalAxes.length ? `<span class="self-center h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1.5 shrink-0" aria-hidden="true"></span>` : ""}

        ${canonicalAxes.map(axis => {
          const isAxisActive = activeAxis && activeAxis.id === axis.id;
          return `
            <button type="button" data-nav-route="axis/${axis.id}" class="header-axis-btn inline-flex items-center gap-1.5 px-2.5 shrink-0 border-b-2 transition-colors whitespace-nowrap ${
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

      <button type="button" id="header-menu-btn" popovertarget="header-menu" class="shrink-0 p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="Menu">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
    </div>

    <div id="header-menu" popover class="header-menu rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-xl text-xs">
      <nav class="p-1.5 space-y-0.5 border-b border-slate-200 dark:border-slate-800" aria-label="Navegação Principal" ${globalLinks.length ? "" : "hidden"}>
        ${globalLinks.map(link => {
          const active = isGlobalActive(link.route);
          return `
            <button type="button" data-nav-route="${link.route}" class="header-nav-btn w-full text-left px-3 py-2 rounded-md font-medium transition-colors ${
              active
                ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold"
                : "hover:bg-slate-100 dark:hover:bg-slate-800"
            }">
              ${link.label}
            </button>
          `;
        }).join("")}
      </nav>

      <div class="p-1.5">
        <button type="button" id="header-dataset-btn" class="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" title="Gerenciar e trocar dataset">
          <span class="text-slate-500 dark:text-slate-400">${Icons.database("w-3.5 h-3.5")}</span>
          <span class="text-slate-500 dark:text-slate-400">Dataset:</span>
          <span id="header-dataset-name" class="font-semibold truncate">${getActiveDatasetText()}</span>
        </button>
      </div>

      <div class="p-1.5 border-t border-slate-200 dark:border-slate-800">
        <button type="button" id="theme-toggle-btn" role="switch" aria-checked="${isDarkMode()}" class="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <span>Modo escuro</span>
          <span class="theme-switch" aria-hidden="true"></span>
        </button>
      </div>
    </div>
  `;

  // Listeners
  const themeBtn = header.querySelector("#theme-toggle-btn");
  themeBtn.addEventListener("click", () => {
    themeBtn.setAttribute("aria-checked", String(toggleTheme()));
  });

  header.querySelector("#header-logo-btn").addEventListener("click", (e) => {
    e.preventDefault();
    if (onNavigate) onNavigate("overview");
  });

  header.querySelector("#header-dataset-btn").addEventListener("click", () => {
    header.querySelector("#header-menu").hidePopover?.();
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
