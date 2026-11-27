// Trechos de HTML e ligações de botões repetidos pelas estações.

export const intro = text => `<p class="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">${text}</p>`;

export const STAGE_CLASS = "p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4";
export const BAR_CLASS = "flex flex-wrap items-center gap-x-4 gap-y-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs";

export const chipGroup = (label, attribute, options) => `
  <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="${label}">
    <span class="text-slate-500">${label}</span>
    ${options.map(([value, text]) => `<button type="button" class="chip" ${attribute}="${value}" aria-pressed="false">${text}</button>`).join("")}
  </div>
`;

// O estado fica em variáveis da estação, não no DOM.
export function onChips(root, attribute, handler) {
  root.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.addEventListener("click", () => handler(button.getAttribute(attribute)));
  });
}

export function pressChips(root, attribute, selected) {
  root.querySelectorAll(`[${attribute}]`).forEach(button => {
    button.setAttribute("aria-pressed", String(button.getAttribute(attribute) === String(selected)));
  });
}

export const card = (title, value, detail = "") => `
  <div class="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
    <span class="block text-slate-500">${title}</span>
    <span class="block font-mono font-bold text-base text-slate-900 dark:text-white">${value}</span>
    ${detail ? `<span class="block text-[11px] text-slate-500">${detail}</span>` : ""}
  </div>
`;

export const note = html => `<p class="text-xs text-slate-600 dark:text-slate-300">${html}</p>`;
