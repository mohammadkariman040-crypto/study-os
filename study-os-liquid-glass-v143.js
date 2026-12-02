/* Study OS v143 — Liquid Glass preference and settings control */
(() => {
  "use strict";
  const KEY = "studyOS.liquidGlass.v143";
  const CLASS = "study-liquid-glass-v143";
  const root = document.documentElement;
  const read = () => {
    try { return localStorage.getItem(KEY) === "on"; } catch (_) { return false; }
  };
  const apply = enabled => {
    root.classList.toggle(CLASS, !!enabled);
    document.querySelectorAll("[data-v143-liquid-toggle]").forEach(button => {
      button.setAttribute("aria-pressed", enabled ? "true" : "false");
      button.setAttribute("aria-label", enabled ? "غیرفعال‌کردن ظاهر شیشه‌ای" : "فعال‌کردن ظاهر شیشه‌ای");
      const state = button.querySelector("[data-v143-liquid-state]");
      if (state) state.textContent = enabled ? "روشن" : "خاموش";
    });
  };
  const makeCard = () => {
    const grid = document.querySelector("#sPanel .v108-settings-grid");
    if (!grid || grid.querySelector("[data-v143-liquid-card]")) return;
    const card = document.createElement("section");
    card.className = "v108-settings-card v143-liquid-setting-card";
    card.setAttribute("data-v143-liquid-card", "");
    card.innerHTML =
      '<span class="v108-settings-icon" aria-hidden="true">◈</span>' +
      '<div><b>Liquid Glass</b><small>ظاهر شیشه‌ای و شفاف در سراسر Study OS</small></div>' +
      '<button type="button" class="v143-liquid-toggle" data-v143-liquid-toggle aria-pressed="false">' +
      '<span data-v143-liquid-state>خاموش</span></button>' +
      '<small class="v143-liquid-description">لایه‌های شفاف، محوشدگی پس‌زمینه و انعکاس‌های ظریف؛ بدون تغییر در داده‌ها یا چیدمان بخش‌ها.</small>';
    grid.insertBefore(card, grid.firstChild);
    apply(read());
  };
  const start = () => {
    apply(read());
    makeCard();
    const panel = document.getElementById("sPanel");
    if (panel) new MutationObserver(makeCard).observe(panel, {childList:true,subtree:true});
    document.addEventListener("click", event => {
      const button = event.target.closest("[data-v143-liquid-toggle]");
      if (!button) return;
      const enabled = !root.classList.contains(CLASS);
      try { localStorage.setItem(KEY, enabled ? "on" : "off"); } catch (_) {}
      apply(enabled);
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, {once:true});
  else start();
})();
