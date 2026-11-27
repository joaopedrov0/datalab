// Ponto de entrada principal da SPA do DataLab (Menu superior de Eixos + Sidebar de Capítulos + Palco Amplo)

import { initTheme } from "./theme.js";
import { getAxisForRoute, isRouteEnabled, ENABLED_AXES } from "./data/curriculum.js";
import { renderHeader } from "./components/Header.js";
import { renderSidebar, renderMobileChapterSelector } from "./components/Sidebar.js";

import { renderOverviewView } from "./modules/overview/OverviewView.js";
import { renderLabsCatalogView } from "./modules/labs/LabsCatalogView.js";
import { renderAxisDetailView } from "./modules/axis/AxisDetailView.js";
import { renderChapterView } from "./modules/chapter/ChapterView.js";
import { renderMyLabView } from "./modules/mylab/MyLabView.js";
import { renderQuizzesView } from "./modules/quizzes/QuizzesView.js";
import { renderTrackingView } from "./modules/tracking/TrackingView.js";

// Módulos legados (para compatibilidade transparente com rotas antigas)
import { renderKddView } from "./modules/kdd/KddView.js";
import { renderEdaView } from "./modules/eda/EdaView.js";
import { renderPreprocessingView } from "./modules/preprocessing/PreprocessingView.js";
import { renderSupervisedView } from "./modules/supervised/SupervisedView.js";
import { renderUnsupervisedView } from "./modules/unsupervised/UnsupervisedView.js";
import { renderEvaluationView } from "./modules/evaluation/EvaluationView.js";

// Estado da Aplicação
let currentRoute = "overview";
let isMobileSidebarOpen = false;

// Inicialização
function init() {
  initTheme();

  const hash = window.location.hash.replace("#", "");
  if (hash) {
    currentRoute = hash;
  }

  renderApp();

  window.addEventListener("hashchange", () => {
    const newHash = window.location.hash.replace("#", "");
    if (newHash && newHash !== currentRoute) {
      currentRoute = newHash;
      renderApp();
    }
  });
}

function navigateTo(route) {
  currentRoute = route;
  window.location.hash = route;
  window.scrollTo({ top: 0, behavior: "smooth" });
  renderApp();
}

function renderApp() {
  const appRoot = document.getElementById("app");
  if (!appRoot) return;
  appRoot.innerHTML = "";
  // Rota de módulo desativado volta ao início antes de montar cabeçalho e barra lateral.
  if (!isRouteEnabled(currentRoute)) {
    currentRoute = "overview";
    window.history?.replaceState(null, "", "#overview");
  }
  // O modo de apresentação pertence ao capítulo que o ativa; cada rota começa sem ele.
  document.documentElement.classList.remove("is-presenting");

  // 1. Cabeçalho de faixa única (não sticky)
  const header = renderHeader(
    (route) => navigateTo(route),
    () => {
      isMobileSidebarOpen = !isMobileSidebarOpen;
      renderApp();
    },
    currentRoute
  );
  appRoot.appendChild(header);

  // 2. Container Principal (1480px para acomodar sidebar + palco interativo + TOC)
  const mainContainer = document.createElement("div");
  mainContainer.className = "app-main flex max-w-[1480px] mx-auto w-full px-4 sm:px-6 gap-6 items-start";

  const activeAxis = getAxisForRoute(currentRoute);

  // Sidebar Desktop: exibida apenas quando há um Eixo ativo (mostrando só seus capítulos)
  if (activeAxis) {
    const sidebarWrapper = document.createElement("div");
    sidebarWrapper.className = "app-sidebar hidden lg:block pt-6 shrink-0";
    const sidebar = renderSidebar(currentRoute, (route) => navigateTo(route));
    sidebarWrapper.appendChild(sidebar);
    mainContainer.appendChild(sidebarWrapper);
  }

  // Drawer Mobile (quando o menu hambúrguer é aberto)
  if (isMobileSidebarOpen) {
    const mobileOverlay = document.createElement("div");
    mobileOverlay.className = "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden flex";
    mobileOverlay.innerHTML = `<div id="mobile-sidebar-container" class="w-72 bg-white dark:bg-slate-900 h-full shadow-2xl p-3 overflow-y-auto"></div>`;
    const mobileSidebar = renderSidebar(currentRoute, (route) => {
      navigateTo(route);
      isMobileSidebarOpen = false;
    }, () => {
      isMobileSidebarOpen = false;
      renderApp();
    });
    mobileOverlay.querySelector("#mobile-sidebar-container").appendChild(mobileSidebar);
    mobileOverlay.addEventListener("click", (e) => {
      if (e.target === mobileOverlay) {
        isMobileSidebarOpen = false;
        renderApp();
      }
    });
    appRoot.appendChild(mobileOverlay);
  }

  // Área de Conteúdo Principal
  const contentArea = document.createElement("main");
  contentArea.className = "app-content flex-1 min-w-0 py-6 space-y-10";

  // Em telas < lg dentro de um eixo, mostra seletor recolhível inline de capítulos (estilo tutoriais.html)
  if (activeAxis) {
    const activeChapId = currentRoute.startsWith("chapter/")
      ? currentRoute.replace("chapter/", "")
      : null;
    const mobileChapSelector = renderMobileChapterSelector(
      activeAxis,
      activeChapId,
      (route) => navigateTo(route)
    );
    contentArea.appendChild(mobileChapSelector);
  }

  // Resolução de Rotas
  let view = null;

  // Com um único módulo ligado, a página inicial é a visão desse módulo.
  const showHome = currentRoute === "overview";

  if (showHome && ENABLED_AXES.length === 1) {
    view = renderAxisDetailView(ENABLED_AXES[0].id);
  } else if (showHome) {
    view = renderOverviewView((route) => navigateTo(route));
  } else if (currentRoute.startsWith("labs")) {
    const parts = currentRoute.split("/");
    const labId = parts[1] || null;
    view = renderLabsCatalogView(labId);
  } else if (currentRoute.startsWith("axis/")) {
    const axisId = currentRoute.replace("axis/", "");
    view = renderAxisDetailView(axisId);
  } else if (currentRoute.startsWith("chapter/")) {
    const chapterId = currentRoute.replace("chapter/", "");
    view = renderChapterView(chapterId);
  } else if (currentRoute === "mylab") {
    view = renderMyLabView();
  } else if (currentRoute === "quizzes") {
    view = renderQuizzesView();
  } else if (currentRoute === "tracking") {
    view = renderTrackingView();
  } else if (currentRoute === "kdd") {
    view = renderKddView();
  } else if (currentRoute === "eda") {
    view = renderEdaView();
  } else if (currentRoute === "preprocessing") {
    view = renderPreprocessingView();
  } else if (currentRoute === "supervised") {
    view = renderSupervisedView();
  } else if (currentRoute === "unsupervised") {
    view = renderUnsupervisedView();
  } else if (currentRoute === "evaluation") {
    view = renderEvaluationView();
  } else {
    view = renderOverviewView((route) => navigateTo(route));
  }

  contentArea.appendChild(view);

  mainContainer.appendChild(contentArea);
  appRoot.appendChild(mainContainer);
}

// Inicializar quando o DOM estiver pronto
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
