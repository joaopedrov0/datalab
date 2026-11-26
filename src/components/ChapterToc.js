// Componente minimalista de Sumário Lateral Interativo (On-Page Sticky TOC Transparente)
// Inclui renderChapterToc (legado manual) e renderAutoChapterToc (automático a partir dos <h3> visíveis)

export function renderChapterToc(sections, contentContainer) {
  const nav = document.createElement("nav");
  nav.className = "w-56 shrink-0 text-xs select-none";

  nav.innerHTML = `
    <div class="space-y-3">
      <div class="text-slate-900 dark:text-white font-bold uppercase tracking-wider text-[11px] pb-1">
        Neste Capítulo
      </div>
      <ul class="border-l border-slate-200 dark:border-slate-800 space-y-1 text-slate-500 dark:text-slate-400">
        ${sections.map((sec, idx) => `
          <li>
            <a href="#${sec.id}" 
               data-toc-id="${sec.id}" 
               class="toc-link block py-1.5 pl-3 transition-colors hover:text-slate-900 dark:hover:text-white truncate ${sec.level === 3 ? 'pl-5 text-[11px]' : 'font-medium'} border-l-2 border-transparent -ml-[1px]">
              <span class="text-slate-400 dark:text-slate-500 mr-1 text-[10px] font-mono">${idx + 1}.</span>
              <span>${sec.title}</span>
            </a>
          </li>
        `).join("")}
      </ul>
    </div>
  `;

  nav.querySelectorAll(".toc-link").forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = link.getAttribute("data-toc-id");
      const targetEl = contentContainer ? contentContainer.querySelector(`#${targetId}`) : document.getElementById(targetId);
      if (targetEl && typeof targetEl.scrollIntoView === "function") {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        if (typeof history !== "undefined" && history.replaceState) {
          history.replaceState(null, "", `#${targetId}`);
        }
        setActiveToc(targetId);
      }
    });
  });

  function setActiveToc(activeId) {
    nav.querySelectorAll(".toc-link").forEach(link => {
      const id = link.getAttribute("data-toc-id");
      if (id === activeId) {
        link.classList.remove("text-slate-500", "dark:text-slate-400", "border-transparent");
        link.classList.add("text-slate-900", "dark:text-white", "font-bold", "border-slate-900", "dark:border-white");
      } else {
        link.classList.remove("text-slate-900", "dark:text-white", "font-bold", "border-slate-900", "dark:border-white");
        link.classList.add("text-slate-500", "dark:text-slate-400", "border-transparent");
      }
    });
  }

  if (contentContainer && typeof IntersectionObserver !== "undefined") {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter(e => e.isIntersecting);
      if (visible.length > 0) {
        setActiveToc(visible[0].target.id);
      }
    }, {
      rootMargin: "-10% 0px -70% 0px",
      threshold: 0
    });

    sections.forEach(sec => {
      const targetEl = contentContainer.querySelector(`#${sec.id}`);
      if (targetEl) observer.observe(targetEl);
    });
  }

  return nav;
}

function slugOf(text = "") {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "secao";
}

// Sumário automático inspirado em chapter-toc.js do Emma's Librarian
export function renderAutoChapterToc(initialScope) {
  const nav = document.createElement("nav");
  nav.className = "w-56 shrink-0 text-xs select-none";

  nav.innerHTML = `
    <div class="space-y-3">
      <div class="text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[10px] px-2">
        Neste Capítulo
      </div>
      <ul id="auto-toc-list" class="border-l border-slate-200 dark:border-slate-800 space-y-0.5 text-slate-500 dark:text-slate-400"></ul>
    </div>
  `;

  const listEl = nav.querySelector("#auto-toc-list");
  const READING_LINE = 140;
  let headings = [];

  function setActive(activeId) {
    listEl.querySelectorAll(".toc-auto-link").forEach(link => {
      if (link.getAttribute("data-toc-id") === activeId) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });
  }

  function markCurrent() {
    if (!headings || headings.length === 0) return;
    let current = headings[0]?.id || null;
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      if (typeof h.getBoundingClientRect === "function") {
        const rect = h.getBoundingClientRect();
        if (rect && rect.top <= READING_LINE) {
          current = h.id;
        }
      }
    }
    if (current) setActive(current);
  }

  function refresh(scopeEl) {
    if (!scopeEl || typeof scopeEl.querySelectorAll !== "function") return;
    const found = Array.from(scopeEl.querySelectorAll("h3[data-toc-include], h3"));
    headings = found.filter(h => !h.hasAttribute("data-toc-ignore"));

    if (headings.length < 2) {
      nav.style.display = "none";
      listEl.innerHTML = "";
      return;
    }

    nav.style.display = "";
    const usedIds = new Set();
    headings.forEach(h => {
      if (!h.id) {
        const base = slugOf(h.textContent || "");
        let candidate = base;
        let n = 2;
        while (usedIds.has(candidate) || (typeof document !== "undefined" && document.getElementById(candidate))) {
          candidate = `${base}-${n++}`;
        }
        h.id = candidate;
      }
      usedIds.add(h.id);
    });

    listEl.innerHTML = headings.map(h => `
      <li>
        <a href="#${h.id}" data-toc-id="${h.id}" class="toc-auto-link block py-1.5 pl-3 text-[12px] leading-snug text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
          ${h.textContent}
        </a>
      </li>
    `).join("");

    listEl.querySelectorAll(".toc-auto-link").forEach(link => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const targetId = link.getAttribute("data-toc-id");
        const targetEl = scopeEl.querySelector(`#${targetId}`) || document.getElementById(targetId);
        if (targetEl && typeof targetEl.scrollIntoView === "function") {
          targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
          setActive(targetId);
        }
      });
    });

    markCurrent();
  }

  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("scroll", markCurrent, { passive: true });
  }

  if (initialScope) {
    refresh(initialScope);
  }

  return { element: nav, refresh };
}
