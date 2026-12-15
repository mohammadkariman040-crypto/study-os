/* Study OS v191 — Prism experience, theme palette and embedded Test Center. */
(() => {
  "use strict";
  if (window.StudyOSPrismV191) return;

  const THEME_KEY = "study-os.theme.v191";
  const THEMES = [
    { id: "navy", fa: "سرمه‌ای", en: "Navy", faDesc: "شیک و عمیق", enDesc: "Elegant and deep", swatch: "linear-gradient(135deg,#07142f 0 48%,#61e3d0 49% 100%)" },
    { id: "emerald", fa: "زمردی", en: "Emerald", faDesc: "سبز آرامش‌بخش", enDesc: "Calm emerald", swatch: "linear-gradient(135deg,#061b1b 0 48%,#83e0b7 49% 100%)" },
    { id: "forest", fa: "جنگلی", en: "Forest", faDesc: "طبیعی و متعادل", enDesc: "Natural and balanced", swatch: "linear-gradient(135deg,#102018 0 48%,#b4dc8a 49% 100%)" },
    { id: "ocean", fa: "اقیانوسی", en: "Ocean", faDesc: "آبی و خنک", enDesc: "Cool ocean blue", swatch: "linear-gradient(135deg,#061a2c 0 48%,#79caff 49% 100%)" },
    { id: "lavender", fa: "یاسی", en: "Lavender", faDesc: "بنفش ملایم", enDesc: "Soft violet", swatch: "linear-gradient(135deg,#17132e 0 48%,#c5a7ff 49% 100%)" },
    { id: "rose", fa: "رز", en: "Rose", faDesc: "گرم و لطیف", enDesc: "Warm and gentle", swatch: "linear-gradient(135deg,#281525 0 48%,#e1a9df 49% 100%)" },
    { id: "amber", fa: "کهربایی", en: "Amber", faDesc: "گرم و کلاسیک", enDesc: "Warm and classic", swatch: "linear-gradient(135deg,#261b12 0 48%,#ffd18a 49% 100%)" },
    { id: "pearl", fa: "مرواریدی", en: "Pearl", faDesc: "روشن و خلوت", enDesc: "Bright and minimal", swatch: "linear-gradient(135deg,#edf2f9 0 48%,#2678c7 49% 100%)" }
  ];

  const MAIN_MODULES = [
    { id: "test-center", fa: "مرکز آزمون", en: "Test Center", faDesc: "آزمون‌ها و پاسخ‌برگ", enDesc: "Exams and answer sheet", tone: "blue", image: "assets-v106/tile-test-center-v108.svg" },
    { id: "library", fa: "کتابخانه", en: "Library", faDesc: "منابع و فصل‌های تو", enDesc: "Your books and chapters", tone: "violet", image: "assets-v106/tile-library-v108.svg" },
    { id: "timer", fa: "زمان‌سنج", en: "Timer", faDesc: "تمرکز و زمان مطالعه", enDesc: "Focus and study time", tone: "cyan", image: "assets-v106/tile-timer.svg" },
    { id: "planning", fa: "برنامه‌ریزی", en: "Planner", faDesc: "نقشهٔ روز و هفته", enDesc: "Plan your day and week", tone: "amber", image: "assets-v106/tile-planner.svg" },
    { id: "calendar", fa: "تقویم", en: "Calendar", faDesc: "تاریخ‌ها و رویدادها", enDesc: "Dates and events", tone: "mint", image: "assets-v106/tile-calendar.svg" },
    { id: "tasks", fa: "کارها", en: "Tasks", faDesc: "پیگیری و انجام کارها", enDesc: "Your daily checklist", tone: "indigo", image: "assets-v106/tile-tasks.svg" }
  ];

  const EXTRA_MODULES = [
    { id: "review", fa: "مرور", en: "Review", icon: "↻" },
    { id: "study-assistant", fa: "دستیار مطالعه", en: "Study assistant", icon: "✧" },
    { id: "reports", fa: "گزارش‌ها", en: "Reports", icon: "▥" },
    { id: "music", fa: "موسیقی", en: "Music", icon: "♫" },
    { id: "cloud-space", fa: "فضای ابری", en: "Cloud Space", icon: "☁" },
    { id: "management", fa: "مدیریت", en: "Management", icon: "⛨" },
    { id: "settings", fa: "تنظیمات", en: "Settings", icon: "⚙" }
  ];

  const isFa = () => String(document.documentElement.lang || "fa").toLowerCase().startsWith("fa");
  const label = (item) => isFa() ? item.fa : item.en;
  const description = (item) => isFa() ? item.faDesc : item.enDesc;
  const shell = () => window.StudyOSAppShellV148 || null;

  function readTheme() {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return THEMES.some(item => item.id === value) ? value : "navy";
    } catch (_) {
      return "navy";
    }
  }

  let currentTheme = readTheme();

  function applyTheme(themeId, persist) {
    if (!THEMES.some(item => item.id === themeId)) return;
    currentTheme = themeId;
    document.documentElement.setAttribute("data-sos-theme", themeId);
    document.body.setAttribute("data-sos-theme", themeId);
    if (persist) {
      try { localStorage.setItem(THEME_KEY, themeId); } catch (_) {}
    }
    updateThemeButtons();
  }

  function updateThemeButtons() {
    document.querySelectorAll("[data-v191-theme]").forEach(button => {
      const active = button.getAttribute("data-v191-theme") === currentTheme;
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function mountThemeCard() {
    const grid = document.querySelector("#sPanel .v108-settings-grid");
    if (!grid || grid.querySelector(".v191-theme-card")) return;
    const card = document.createElement("section");
    card.className = "v108-settings-card v191-theme-card";
    const title = isFa() ? "انتخاب فضای رنگی" : "Choose a color theme";
    const subtitle = isFa() ? "رنگ‌بندی را مطابق حال‌وهوای مطالعه انتخاب کن. این انتخاب فقط روی همین دستگاه ذخیره می‌شود." : "Choose the visual mood for your workspace. This preference is stored on this device.";
    const options = THEMES.map(item => {
      return '<button type="button" class="v191-theme-option" data-v191-theme="' + item.id + '" aria-pressed="' + (item.id === currentTheme ? "true" : "false") + '">' +
        '<span class="v191-theme-swatch" style="background:' + item.swatch + '"></span>' +
        '<span><b>' + label(item) + '</b><small>' + (isFa() ? item.faDesc : item.enDesc) + '</small></span></button>';
    }).join("");
    card.innerHTML =
      '<div class="v191-theme-card-head"><span aria-hidden="true">◈</span><div><b>' + title + '</b><small>' + subtitle + '</small></div></div>' +
      '<div class="v191-theme-list" role="group" aria-label="' + title + '">' + options + '</div>';
    grid.appendChild(card);
    const legacyThemeButton = document.querySelector('#sPanel [data-v108-setting="theme"]');
    if (legacyThemeButton && !legacyThemeButton.hasAttribute("data-v191-theme-entry")) {
      legacyThemeButton.setAttribute("data-v108-setting", "palette");
      legacyThemeButton.setAttribute("data-v191-theme-entry", "");
      legacyThemeButton.addEventListener("click", () => card.scrollIntoView({ behavior: "smooth", block: "center" }));
    }
  }

  function buildHero() {
    const hero = document.createElement("section");
    hero.className = "v191-home-hero";
    hero.setAttribute("aria-label", isFa() ? "خوش‌آمدگویی و نمای امروز" : "Welcome and daily overview");

    const greeting = isFa() ? "عصر بخیر!" : "Good evening!";
    const subtitle = isFa() ? "یک روز تازه، یک قدم نزدیک‌تر به رؤیاهایت." : "A new day, one step closer to your dreams.";
    const quote = isFa() ? "قدم‌های کوچک و پیوسته، مسیرهای بزرگ می‌سازند." : "Small, steady steps can build remarkable journeys.";
    const clockHint = isFa() ? "زمان محلی" : "LOCAL TIME";

    hero.innerHTML =
      '<div class="v191-hero-copy">' +
        '<span class="v191-hero-kicker">STUDY OS · DREAM · STUDY · ACHIEVE</span>' +
        '<h1>' + greeting + ' <span aria-hidden="true">✦</span></h1>' +
        '<p>' + subtitle + '</p>' +
        '<div class="v191-hero-quote"><span aria-hidden="true">“</span><p>' + quote + '</p></div>' +
      '</div>' +
      '<div class="v191-hero-art" aria-hidden="true">' +
        '<div class="v191-book-glow"></div>' +
        '<img class="v191-orbit-mark" src="./assets-v187/study-orbit.svg?v=187" alt="" decoding="async">' +
        '<svg class="v191-open-book" viewBox="0 0 440 170" xmlns="http://www.w3.org/2000/svg">' +
          '<defs>' +
            '<linearGradient id="v191BookLeft" x1="40" y1="30" x2="208" y2="142" gradientUnits="userSpaceOnUse"><stop stop-color="#fff2c7"/><stop offset=".45" stop-color="#f4c879"/><stop offset="1" stop-color="#99602d"/></linearGradient>' +
            '<linearGradient id="v191BookRight" x1="220" y1="32" x2="410" y2="138" gradientUnits="userSpaceOnUse"><stop stop-color="#fff4d2"/><stop offset=".48" stop-color="#eab86c"/><stop offset="1" stop-color="#8c552b"/></linearGradient>' +
            '<linearGradient id="v191BookSpine" x1="215" y1="80" x2="223" y2="153"><stop stop-color="#fff4cd"/><stop offset="1" stop-color="#9c642e"/></linearGradient>' +
          '</defs>' +
          '<path d="M20 61C87 42 151 42 218 83V151C148 113 86 115 20 135V61Z" fill="#b07a3e" opacity=".38"/>' +
          '<path d="M20 48C86 29 151 33 218 75V139C151 103 85 104 20 123V48Z" fill="url(#v191BookLeft)" stroke="#ffe5ae" stroke-width="2"/>' +
          '<path d="M420 48C354 29 289 33 222 75V139C289 103 355 104 420 123V48Z" fill="url(#v191BookRight)" stroke="#ffe5ae" stroke-width="2"/>' +
          '<path d="M20 48C87 34 152 38 218 75M20 62C85 48 151 53 218 87M20 77C87 64 150 69 218 99M420 48C353 34 288 38 222 75M420 62C355 48 289 53 222 87M420 77C353 64 290 69 222 99" stroke="#fff8df" stroke-opacity=".68" stroke-width="2"/>' +
          '<path d="M218 75C220 100 221 123 220 149C219 124 220 100 222 75" stroke="url(#v191BookSpine)" stroke-width="7"/>' +
          '<path d="M34 137C95 121 153 123 218 155C283 123 341 121 406 137" stroke="#ffcf7b" stroke-width="5" stroke-linecap="round"/>' +
          '<path d="M68 145C112 137 164 143 218 163C273 143 327 137 371 145" stroke="#e7a74e" stroke-opacity=".72" stroke-width="3"/>' +
        '</svg>' +
      '</div>' +
      '<div class="v191-hero-clock"><strong data-v191-clock>--:--</strong><span data-v191-date>' + clockHint + '</span></div>';
    return hero;
  }

  function moduleCard(item) {
    return '<button type="button" class="v191-module-card" data-tone="' + item.tone + '" data-v191-route="' + item.id + '" aria-label="' + label(item) + '">' +
      '<span class="v191-module-art"><img src="./' + item.image + '" alt="" loading="lazy" decoding="async"></span>' +
      '<span class="v191-module-bottom"><span class="v191-module-label"><strong>' + label(item) + '</strong><small>' + description(item) + '</small></span><span class="v191-module-arrow" aria-hidden="true">›</span></span>' +
    '</button>';
  }

  function extraCard(item, index) {
    return '<button type="button" class="v191-tool-card" data-v191-route="' + item.id + '">' +
      '<span class="v191-tool-icon" aria-hidden="true">' + item.icon + '</span><strong>' + label(item) + '</strong></button>';
  }

  function buildLaunchSection() {
    const section = document.createElement("section");
    section.className = "v191-launch-section";
    section.innerHTML =
      '<header class="v191-section-heading"><div><small>YOUR STUDY WORKSPACE</small><h2>' + (isFa() ? "فضای کار تو" : "Your workspace") + '</h2></div></header>' +
      '<div class="v191-module-grid">' + MAIN_MODULES.map(moduleCard).join("") + '</div>' +
      '<button type="button" class="v191-tools-toggle" data-v191-toggle-tools aria-expanded="false">' + (isFa() ? "ابزارهای بیشتر" : "More tools") + '</button>' +
      '<div class="v191-tools-grid" data-v191-tools hidden>' + EXTRA_MODULES.map(extraCard).join("") + '</div>';
    return section;
  }

  function decorateHome() {
    const home = document.querySelector("#sPanel .study-home-v170");
    if (!home) return;
    if (!home.querySelector(".v191-home-hero")) {
      home.insertBefore(buildHero(), home.firstChild);
    }
    if (!home.querySelector(".v191-launch-section")) {
      const section = buildLaunchSection();
      const anchor = home.querySelector(".v170-hero-grid") || home.querySelector(".v170-stat-grid");
      if (anchor) home.insertBefore(section, anchor);
      else home.appendChild(section);
    }

    const oldHead = home.querySelector(".v170-home-head");
    if (oldHead) oldHead.classList.add("v191-superseded");
    home.querySelectorAll("[data-v170-route]").forEach(button => {
      button.removeAttribute("data-v170-route");
      button.classList.add("v191-inert-card");
      button.setAttribute("aria-disabled", "true");
      button.setAttribute("tabindex", "-1");
    });
    home.querySelectorAll(".v170-link-button").forEach(button => {
      button.removeAttribute("data-v170-route");
      button.hidden = true;
      button.setAttribute("tabindex", "-1");
    });
    updateClock();
  }

  function updateClock() {
    const timeText = new Date().toLocaleTimeString(isFa() ? "fa-IR" : "en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
    const dateText = new Date().toLocaleDateString(isFa() ? "fa-IR" : "en-US", { weekday: "short", month: "short", day: "numeric" });
    document.querySelectorAll("[data-v191-clock]").forEach(node => {
      if (node.textContent !== timeText) node.textContent = timeText;
    });
    document.querySelectorAll("[data-v191-date]").forEach(node => {
      if (node.textContent !== dateText) node.textContent = dateText;
    });
  }

  function mountTestCenter() {
    const panel = document.getElementById("sPanel");
    const sidebar = document.getElementById("sidebarPanel");
    const main = sidebar && sidebar.closest("main");
    if (!panel || !main) return false;
    if (main.parentElement !== panel) {
      panel.replaceChildren(main);
    }
    main.classList.add("v191-test-center-workspace");
    main.setAttribute("aria-label", isFa() ? "مرکز آزمون در Study OS" : "Test Center in Study OS");
    document.body.classList.add("v191-test-embedded");
    return true;
  }

  let originalMainParent = null;
  let originalMainNext = null;

  function parkTestCenter() {
    const sidebar = document.getElementById("sidebarPanel");
    const main = sidebar && sidebar.closest("main");
    if (!main || main.classList.contains("v191-test-center-workspace")) return;
    originalMainParent = main.parentNode;
    originalMainNext = main.nextSibling;
    mountTestCenter();
  }

  function restoreTestCenter() {
    const panel = document.getElementById("sPanel");
    const main = panel && panel.querySelector(":scope > main.v191-test-center-workspace");
    if (!main) return;
    main.classList.remove("v191-test-center-workspace");
    main.removeAttribute("aria-label");
    if (originalMainParent && originalMainParent.isConnected) {
      const before = originalMainNext && originalMainNext.parentNode === originalMainParent ? originalMainNext : null;
      originalMainParent.insertBefore(main, before);
    } else {
      document.body.appendChild(main);
    }
    document.body.classList.remove("v191-test-embedded");
    originalMainParent = null;
    originalMainNext = null;
  }

  function handleRouteChange(detail) {
    const id = detail && detail.module && detail.module.id;
    if (id === "test-center") {
      window.requestAnimationFrame(() => window.requestAnimationFrame(parkTestCenter));
    } else {
      restoreTestCenter();
    }
  }

  function installNavigationBehavior() {
    const app = shell();
    if (app && typeof app.on === "function") app.on("routechange", handleRouteChange);

    const originalClose = window.closeStudyOSV63;
    if (typeof originalClose === "function") {
      window.closeStudyOSV63 = function () {
        const active = app && app.getCurrentModule && app.getCurrentModule();
        if (active && active.id === "test-center") return;
        return originalClose.apply(this, arguments);
      };
    }

    const panel = document.getElementById("sPanel");
    if (panel) {
      panel.addEventListener("click", event => {
        const toggle = event.target && event.target.closest && event.target.closest("[data-v191-toggle-tools]");
        if (toggle) {
          const tools = panel.querySelector("[data-v191-tools]");
          if (!tools) return;
          const expanded = toggle.getAttribute("aria-expanded") !== "true";
          toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
          tools.hidden = !expanded;
          return;
        }
        const button = event.target && event.target.closest && event.target.closest("[data-v191-route]");
        if (!button) return;
        const route = button.getAttribute("data-v191-route");
        if (route && app && app.canResolve(route)) {
          event.preventDefault();
          app.navigate(route, { source: "home-launcher" });
        }
      });
    }
  }

  function observeWorkspace() {
    const panel = document.getElementById("sPanel");
    if (panel) {
      const observer = new MutationObserver(() => {
        decorateHome();
        mountThemeCard();
      });
      observer.observe(panel, { childList: true, subtree: true });
    }
    document.addEventListener("studyos:language-changed", () => {
      decorateHome();
      mountThemeCard();
    });
  }

  applyTheme(currentTheme, false);
  installNavigationBehavior();
  observeWorkspace();
  window.setInterval(updateClock, 30000);

  const app = shell();
  if (app && app.getCurrentModule && app.getCurrentModule().id === "test-center") {
    window.requestAnimationFrame(() => window.requestAnimationFrame(parkTestCenter));
  }

  window.StudyOSPrismV191 = Object.freeze({
    version: "191.0.0",
    applyTheme: themeId => applyTheme(themeId, true),
    mountTestCenter,
    restoreTestCenter
  });
})();