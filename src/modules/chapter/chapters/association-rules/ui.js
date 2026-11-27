// Formatação e pedaços de HTML repetidos entre as estações deste capítulo.

export const decimal = (value, digits = 2) => value.toFixed(digits).replace(".", ",");
export const percent = (value, digits = 1) => `${decimal(value * 100, digits)}%`;
export const integer = value => value.toLocaleString("pt-BR");

export const STAGE_CLASS = "p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4";
export const BAR_CLASS = "flex flex-wrap items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs";
export const PANEL_CLASS = "p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800";

export const intro = text => `<p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">${text}</p>`;

export const card = (title, value, detail = "") => `
  <div class="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs">
    <span class="block text-slate-500">${title}</span>
    <span class="block font-mono font-bold text-base text-slate-900 dark:text-white">${value}</span>
    <span class="block text-[11px] text-slate-500">${detail}</span>
  </div>
`;

export const bar = (label, share, text, color = "#4f46e5") => `
  <div class="space-y-1">
    <div class="flex justify-between gap-2 text-xs"><span>${label}</span><span class="font-mono font-bold">${text}</span></div>
    <div class="h-3 rounded bg-slate-200 dark:bg-slate-700 overflow-hidden"><div class="h-full" style="width:${Math.min(100, Math.max(0, share * 100))}%;background:${color}"></div></div>
  </div>
`;

// Liga um grupo de botões a uma função, uma única vez, no setup da estação.
export function onChoice(root, attribute, handler) {
  root.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.addEventListener("click", () => handler(button.getAttribute(attribute)));
  });
}

export function markPressed(root, attribute, selected) {
  root.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.setAttribute("aria-pressed", String(button.getAttribute(attribute) === String(selected)));
  });
}
