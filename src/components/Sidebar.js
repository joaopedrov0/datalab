// Barra Lateral Esquerda dedicada exclusivamente à hierarquia de Capítulos do Eixo ativo
// (Design limpo sem bordas/caixas pesadas no desktop, inspirado em emmas_librarian/tutoriais.html)

import { EXPERIMENTAL_AXES, getAxisForRoute, isRouteEnabled } from "../data/curriculum.js";
import { Icons } from "./Icons.js";

function getChapterIndicatorClass(chap, isActive) {
  if (isActive) return "bg-indigo-600 dark:bg-indigo-400";
  if (chap.status === "experimental" || chap.status === "complete" || chap.status === "pilot") {
    return "bg-emerald-500";
  }
  if (chap.hasLab || chap.status === "in_progress") {
    return "bg-indigo-400/70";
  }
  return "bg-slate-300 dark:bg-slate-700";
}

export function renderSidebar(activeRoute = "overview", onNavigate, onCloseMobile) {
  const sidebar = document.createElement("aside");
  sidebar.className = "w-64 xl:w-72 shrink-0 flex flex-col sticky top-6 max-h-[calc(100vh-3rem)] transition-colors";

  const activeAxis = getAxisForRoute(activeRoute);
  const activeChapterId = activeRoute.startsWith("chapter/")
    ? activeRoute.replace("chapter/", "")
    : null;

  if (activeAxis) {
    // Na trilha experimental a ordem do curso importa: uma lista só, sem separar por status.
    const keepOrder = Boolean(activeAxis.isExperimental);
    const readyChapters = activeAxis.chapters.filter(
      c => keepOrder || c.status !== "planned" || c.hasLab
    );
    const plannedChapters = activeAxis.chapters.filter(
      c => !readyChapters.includes(c)
    );

    const renderChapterItem = (chap) => {
      const isCurrent = activeChapterId === chap.id;
      const dotClass = getChapterIndicatorClass(chap, isCurrent);
      return `
        <li>
          <button type="button" data-route="chapter/${chap.id}" class="sidebar-nav-btn chapter-nav-item w-full flex items-start gap-2.5 px-3 py-2 text-left text-[13px] leading-snug ${
            isCurrent
              ? "active"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
          }">
            <span class="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${dotClass}"></span>
            <span class="flex-1 min-w-0">
              <span class="block font-mono text-[10px] opacity-65">Cap. ${chap.number}${keepOrder && chap.status === "planned" ? " &bull; em breve" : ""}</span>
              <span class="block truncate">${chap.title}</span>
            </span>
          </button>
        </li>
      `;
    };

    sidebar.innerHTML = `
      <div class="flex-1 overflow-y-auto px-2 py-2 space-y-5 custom-scrollbar">
        <div class="px-2 pb-3 border-b border-slate-200 dark:border-slate-800 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
              ${activeAxis.isExperimental ? "Eixo Experimental" : `Eixo ${activeAxis.number}`}
            </span>
            ${activeAxis.isExperimental ? `
              <span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                EXP
              </span>
            ` : ""}
          </div>
          <h2 class="text-sm font-bold text-slate-900 dark:text-white leading-snug">
            ${activeAxis.title}
          </h2>
          <button type="button" data-route="axis/${activeAxis.id}" class="sidebar-nav-btn inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors pt-0.5">
            ${Icons.arrowLeft("w-3 h-3")}
            <span>Visão geral do eixo</span>
          </button>
        </div>

        <nav class="space-y-4" aria-label="Capítulos do eixo">
          ${readyChapters.length > 0 ? `
            <div>
              <p class="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                ${keepOrder ? "Capítulos" : "Capítulos Disponíveis"}
              </p>
              <ul class="space-y-0.5">
                ${readyChapters.map(renderChapterItem).join("")}
              </ul>
            </div>
          ` : ""}

          ${plannedChapters.length > 0 ? `
            <div>
              <p class="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Planejados
              </p>
              <ul class="space-y-0.5">
                ${plannedChapters.map(renderChapterItem).join("")}
              </ul>
            </div>
          ` : ""}
        </nav>
      </div>

      <div class="pt-3 mt-2 px-2 border-t border-slate-200/80 dark:border-slate-800">
        <a href="https://mastrien.github.io/lab/" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-2 w-full py-2 px-3 rounded-md text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          ${Icons.arrowLeft("w-3.5 h-3.5")}
          <span>Menu do Lab</span>
        </a>
      </div>
    `;
  } else {
    // Fallback para drawer mobile ou chamada isolada em rotas globais (overview, labs, etc.)
    const expAxis = EXPERIMENTAL_AXES[0];
    sidebar.innerHTML = `
      <div class="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-scrollbar text-xs">
        <div class="space-y-1">
          <p class="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Navegação</p>
          <button type="button" data-route="overview" class="sidebar-nav-btn w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-semibold ${activeRoute === "overview" ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}">
            ${Icons.layers("w-4 h-4")}
            <span>Início</span>
          </button>
          <button type="button" data-route="labs" class="sidebar-nav-btn w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-semibold ${activeRoute.startsWith("labs") ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}">
            ${Icons.cpu("w-4 h-4")}
            <span>Hub de Laboratórios</span>
          </button>
          <button type="button" data-route="mylab" class="sidebar-nav-btn w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-semibold ${activeRoute === "mylab" ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}">
            ${Icons.table("w-4 h-4")}
            <span>Meu Laboratório (CSV)</span>
          </button>
          <button type="button" data-route="quizzes" class="sidebar-nav-btn w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-semibold ${activeRoute === "quizzes" ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}">
            ${Icons.bookOpen("w-4 h-4")}
            <span>Quizzes</span>
          </button>
          <button type="button" data-route="tracking" class="sidebar-nav-btn w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-semibold ${activeRoute === "tracking" ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}">
            ${Icons.list("w-4 h-4")}
            <span>Status do Currículo</span>
          </button>
        </div>

        ${expAxis ? `
          <div class="space-y-1">
            <p class="px-3 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Experimental</p>
            ${expAxis.chapters.map(chap => `
              <button type="button" data-route="chapter/${chap.id}" class="sidebar-nav-btn w-full flex items-center gap-2 px-3 py-2 rounded-md text-left text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                <span class="font-mono text-[10px] text-slate-400">${chap.number}.</span>
                <span class="truncate">${chap.title}</span>
              </button>
            `).join("")}
          </div>
        ` : ""}
      </div>
    `;
  }

  sidebar.querySelectorAll(".sidebar-nav-btn").forEach(btn => {
    if (!isRouteEnabled(btn.getAttribute("data-route") || "overview")) btn.hidden = true;
    btn.addEventListener("click", () => {
      const targetRoute = btn.getAttribute("data-route");
      if (onNavigate && targetRoute) onNavigate(targetRoute);
      if (onCloseMobile) onCloseMobile();
    });
  });

  return sidebar;
}

// Seletor recolhível inline para telas pequenas (< lg), inspirado em .nav-toggle do tutoriais.html
export function renderMobileChapterSelector(axis, activeChapterId, onNavigate) {
  const wrapper = document.createElement("div");
  wrapper.className = "lg:hidden mb-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden";

  if (!axis) return wrapper;

  const activeChap = axis.chapters.find(c => c.id === activeChapterId) || axis.chapters[0];
  let isOpen = false;

  wrapper.innerHTML = `
    <button type="button" id="mobile-chapter-toggle" aria-expanded="false" class="w-full flex items-center justify-between px-4 py-3 text-left">
      <div class="min-w-0">
        <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
          ${axis.isExperimental ? "Mineração de Dados (Exp.)" : `Eixo ${axis.number}`} &bull; Capítulos
        </span>
        <span class="block text-sm font-semibold text-indigo-600 dark:text-indigo-400 truncate">
          ${activeChap ? `Cap. ${activeChap.number}: ${activeChap.title}` : axis.title}
        </span>
      </div>
      <span id="mobile-chapter-chevron" class="text-indigo-600 dark:text-indigo-400 transition-transform">
        ${Icons.chevronDown("w-4 h-4")}
      </span>
    </button>
    <div id="mobile-chapter-list" class="hidden border-t border-slate-200 dark:border-slate-800 px-2 py-2 space-y-1">
      ${axis.chapters.map(chap => {
        const isCurrent = chap.id === activeChapterId;
        return `
          <button type="button" data-mobile-route="chapter/${chap.id}" class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs ${
            isCurrent
              ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }">
            <span class="font-mono text-[10px] opacity-70">${chap.number}.</span>
            <span class="truncate">${chap.title}</span>
          </button>
        `;
      }).join("")}
    </div>
  `;

  const toggleBtn = wrapper.querySelector("#mobile-chapter-toggle");
  const listEl = wrapper.querySelector("#mobile-chapter-list");
  const chevronEl = wrapper.querySelector("#mobile-chapter-chevron");

  toggleBtn.addEventListener("click", () => {
    isOpen = !isOpen;
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      listEl.classList.remove("hidden");
      if (chevronEl && chevronEl.style) chevronEl.style.transform = "rotate(180deg)";
    } else {
      listEl.classList.add("hidden");
      if (chevronEl && chevronEl.style) chevronEl.style.transform = "rotate(0deg)";
    }
  });

  wrapper.querySelectorAll("[data-mobile-route]").forEach(btn => {
    btn.addEventListener("click", () => {
      const route = btn.getAttribute("data-mobile-route");
      if (onNavigate && route) onNavigate(route);
    });
  });

  return wrapper;
}
