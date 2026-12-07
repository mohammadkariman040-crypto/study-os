/* Study OS v183 — shared application shell, route registry and parallel route stylesheet loader.
 * This layer deliberately does not own or migrate study data. Existing modules keep
 * their storage, cloud and authentication contracts until a later isolated migration.
 */
(() => {
  "use strict";
  if (window.StudyOSAppShellV148) return;

  const VERSION = "183.0.0";
  const MODULES = [
    { id: "home", path: "/", legacyId: "home", fa: "خانه", en: "Home", group: "core" },
    { id: "test-center", path: "/test-center", legacyId: "test", fa: "مرکز آزمون", en: "Test Center", group: "study", critical: true, assets: { styles: ["./study-os-test-center-v146.css?v=167", "./study-os-test-center-v171.css?v=171", "./study-os-test-center-quiet-v179.css?v=179", "./study-os-test-center-map-v180.css?v=180"], scripts: ["./answer-sheet-core-v146.js?v=167", "./test-center-ux-v171.js?v=180", "./test-center-quiet-v179.js?v=179"] } },
    { id: "library", path: "/library", legacyId: "library", fa: "کتابخانه", en: "Library", group: "study", assets: { styles: ["./study-os-learning-workflow-v173.css?v=173"], scripts: ["./dashboard-library-v173.js?v=173"] } },
    { id: "timer", path: "/timer", legacyId: "stopwatch", fa: "زمان‌سنج", en: "Timer", group: "study", assets: { styles: ["./study-os-learning-workflow-v173.css?v=173"], scripts: ["./timer-module-v173.js?v=173"] } },
    { id: "planning", path: "/planning", legacyId: "planner", fa: "برنامه‌ریزی", en: "Planning", group: "study", assets: { styles: ["./study-os-learning-workflow-v173.css?v=173"], scripts: ["./planning-module-v173.js?v=173"] } },
    { id: "calendar", path: "/calendar", legacyId: "calendar", fa: "تقویم", en: "Calendar", group: "study", assets: { styles: ["./calendar-module-v160.css?v=160", "./study-os-learning-workflow-v173.css?v=173"], scripts: ["./calendar-module-v173.js?v=173"] } },
    { id: "tasks", path: "/tasks", legacyId: "tasks", fa: "کارها", en: "Tasks", group: "study", assets: { styles: ["./tasks-module-v159.css?v=181", "./study-os-learning-workflow-v173.css?v=173"], scripts: ["./tasks-module-v173.js?v=181"] } },
    { id: "review", path: "/review", legacyId: "review", fa: "مرور", en: "Review", group: "study", assets: { styles: ["./review-module-v155.css?v=155", "./study-os-analytics-review-v172.css?v=172"], scripts: ["./review-module-v172.js?v=172"] } },
    { id: "study-assistant", path: "/study-assistant", legacyId: "assistant", fa: "دستیار مطالعه", en: "Study Assistant", group: "tools", assets: { styles: ["./assistant-module-v174.css?v=174"], scripts: ["./assistant-module-v174.js?v=174"] } },
    { id: "reports", path: "/reports", legacyId: "reports", fa: "گزارش‌ها", en: "Reports", group: "tools", assets: { styles: ["./study-os-analytics-review-v172.css?v=172"], scripts: ["./reports-module-v172.js?v=172"] } },
    { id: "music", path: "/music", legacyId: "music", fa: "موسیقی", en: "Music", group: "tools", assets: { styles: ["./service-modules-v174.css?v=174"], scripts: ["./music-module-v174.js?v=174"] } },
    { id: "cloud-space", path: "/cloud", legacyId: "cloud", fa: "فضای ابری", en: "Cloud Space", group: "core", assets: { styles: ["./service-modules-v174.css?v=174"], scripts: ["./cloud-space-module-v174.js?v=174"] } },
    { id: "management", path: "/management", legacyId: "admin", fa: "مدیریت", en: "Management", group: "core", assets: { styles: ["./service-modules-v174.css?v=174"], scripts: ["./management-module-v174.js?v=174"] } },
    { id: "settings", path: "/settings", legacyId: "settings", fa: "تنظیمات", en: "Settings", group: "core" },
    { id: "manual-entry", path: "/manual-entry", legacyId: "manual", fa: "ثبت آزمون", en: "Manual Test Entry", group: "study", internal: true }
  ].map(item => Object.freeze(item));

  const byId = new Map();
  const byPath = new Map();
  const aliases = new Map();
  MODULES.forEach(module => {
    byId.set(module.id, module);
    byPath.set(module.path, module);
    aliases.set(module.legacyId, module.id);
    aliases.set(module.id, module.id);
  });
  [
    ["dash", "home"], ["test", "test-center"], ["planner", "planning"],
    ["stopwatch", "timer"], ["assistant", "study-assistant"],
    ["cloud", "cloud-space"], ["admin", "management"],
    ["manual", "manual-entry"]
  ].forEach(([alias, id]) => aliases.set(alias, id));

  const listeners = new Map();
  const modules = new Map();
  const state = new Map();
  const loadedStyles = new Map();
  const loadedScripts = new Map();
  const moduleLoads = new Map();
  const loadedModules = new Set();
  let navigationAdapter = null;
  let activeDispatchDetail = null;
  let activeModule = resolveFromLocation();
  let lastLocation = currentLocationKey();

  function currentLocationKey() {
    return String(window.location && window.location.hash || "");
  }

  function resolve(value) {
    const key = String(value == null ? "" : value).trim().replace(/^#?\/?/, "").toLowerCase();
    const id = aliases.get(key) || (key === "" ? "home" : null);
    return id ? byId.get(id) || null : null;
  }

  function resolveFromLocation() {
    const hash = currentLocationKey();
    if (!hash || hash === "#" || hash === "#/") return byId.get("home");
    const path = hash.startsWith("#") ? hash.slice(1) : hash;
    return byPath.get(path) || resolve(path.replace(/^\//, "")) || byId.get("home");
  }

  function emit(name, detail) {
    const key = String(name);
    const bucket = listeners.get(key);
    if (bucket) Array.from(bucket).forEach(listener => {
      try { listener(detail); } catch (error) { setTimeout(() => { throw error; }, 0); }
    });
    if (typeof window.dispatchEvent === "function" && typeof window.CustomEvent === "function") {
      window.dispatchEvent(new window.CustomEvent("studyos:" + key, { detail }));
    }
  }

  function on(name, listener) {
    if (typeof listener !== "function") throw new TypeError("Study OS event listener must be a function");
    const key = String(name);
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(listener);
    return () => listeners.get(key)?.delete(listener);
  }

  function moduleAssets(module) {
    const definition = modules.get(module.id) || {};
    const assets = definition.assets || module.assets || {};
    return {
      styles: Array.isArray(assets.styles) ? assets.styles.filter(Boolean) : [],
      scripts: Array.isArray(assets.scripts) ? assets.scripts.filter(Boolean) : []
    };
  }

  function appendStylesheet(href, moduleId) {
    if (loadedStyles.has(href)) return loadedStyles.get(href);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.setAttribute("data-studyos-module-asset", moduleId);
    link.setAttribute("data-studyos-asset-type", "style");
    const promise = new Promise((resolve, reject) => {
      link.onload = () => resolve(link);
      link.onerror = () => reject(new Error("Unable to load Study OS module stylesheet: " + href));
      document.head.appendChild(link);
    }).catch(error => {
      loadedStyles.delete(href);
      if (link.parentNode) link.parentNode.removeChild(link);
      throw error;
    });
    loadedStyles.set(href, promise);
    return promise;
  }

  function appendScript(src, moduleId) {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.setAttribute("data-studyos-module-asset", moduleId);
    script.setAttribute("data-studyos-asset-type", "script");
    const promise = new Promise((resolve, reject) => {
      script.onload = () => resolve(script);
      script.onerror = () => reject(new Error("Unable to load Study OS module script: " + src));
      document.head.appendChild(script);
    }).catch(error => {
      loadedScripts.delete(src);
      if (script.parentNode) script.parentNode.removeChild(script);
      throw error;
    });
    loadedScripts.set(src, promise);
    return promise;
  }

  function loadModule(target) {
    const module = resolve(target);
    if (!module) return Promise.reject(new Error("Unknown Study OS module: " + target));
    const assets = moduleAssets(module);
    if (!assets.styles.length && !assets.scripts.length) return Promise.resolve(module);
    if (moduleLoads.has(module.id)) return moduleLoads.get(module.id);

    const promise = (async () => {
      // Append every stylesheet synchronously in manifest order. The browser can fetch them
      // concurrently, while DOM order preserves the intended CSS cascade.
      // Wait for all styles before executing module scripts in manifest order.
      await Promise.all(assets.styles.map(href => appendStylesheet(href, module.id)));
      for (const src of assets.scripts) await appendScript(src, module.id);
      loadedModules.add(module.id);
      emit("moduleloaded", { module, assets });
      return module;
    })().catch(error => {
      moduleLoads.delete(module.id);
      loadedModules.delete(module.id);
      emit("moduleloaderror", { module, assets, error });
      throw error;
    });
    moduleLoads.set(module.id, promise);
    return promise;
  }

  function dispatchToModule(module, detail) {
    const invoke = () => {
      // Ignore a slow module load if the user has already navigated elsewhere.
      if (!activeModule || activeModule.id !== module.id || activeDispatchDetail !== detail) return;
      const registered = modules.get(module.id);
      if (registered && typeof registered.onNavigate === "function") {
        try { registered.onNavigate(detail); }
        catch (error) { emit("moduleerror", { module, error, phase: "navigate" }); }
      }
      if (navigationAdapter) {
        try { navigationAdapter(module, detail); }
        catch (error) { emit("navigationerror", { module, error, detail }); }
      }
    };
    const assets = moduleAssets(module);
    if (assets.styles.length || assets.scripts.length) loadModule(module.id).then(invoke).catch(() => {});
    else invoke();
  }

  function setActive(module, context) {
    const previous = activeModule;
    activeModule = module;
    const detail = Object.freeze({
      module,
      previous,
      path: module.path,
      url: buildUrl(module),
      source: context && context.source || "api",
      replace: !!(context && context.replace)
    });
    activeDispatchDetail = detail;
    emit("routechange", detail);
    dispatchToModule(module, detail);
    return detail;
  }

  function buildUrl(module) {
    const location = window.location || {};
    return String(location.pathname || "/") + String(location.search || "") + "#" + module.path;
  }

  function navigate(target, options) {
    const module = resolve(target);
    if (!module) {
      emit("navigationerror", { target, reason: "unknown-module" });
      return false;
    }
    const opts = options || {};
    const url = buildUrl(module);
    const current = currentLocationKey();
    const nextHash = "#" + module.path;
    const sameRoute = activeModule && activeModule.id === module.id;

    if (opts.replace) {
      window.history.replaceState({ studyOSRoute: module.id }, "", url);
    } else if (current !== nextHash || !sameRoute) {
      window.history.pushState({ studyOSRoute: module.id }, "", url);
    }
    lastLocation = nextHash;

    if (sameRoute && !opts.force) {
      emit("navigationreuse", { module, source: opts.source || "api" });
      return true;
    }
    setActive(module, { source: opts.source || "api", replace: opts.replace });
    return true;
  }

  function dispatchCurrent(options) {
    const module = activeModule || resolveFromLocation();
    if (!module || !navigationAdapter) return false;
    const opts = options || {};
    const detail = Object.freeze({ module, previous: null, path: module.path, url: buildUrl(module), source: opts.source || "restore", replace: true });
    activeDispatchDetail = detail;
    dispatchToModule(module, detail);
    return true;
  }

  function syncFromLocation(source) {
    const locationKey = currentLocationKey();
    if (locationKey === lastLocation) return;
    lastLocation = locationKey;
    const module = resolveFromLocation();
    if (!module) return;
    if (activeModule && activeModule.id === module.id) return;
    setActive(module, { source: source || "history", replace: true });
  }

  if (typeof window.addEventListener === "function") {
    window.addEventListener("popstate", () => syncFromLocation("history"));
    window.addEventListener("hashchange", () => syncFromLocation("hashchange"));
  }

  // Bridge the original rail's tab identifiers into the canonical router.
  const legacyTabs = Object.freeze({
    dash: "home", planner: "planning", tasks: "tasks", stopwatch: "timer",
    reports: "reports", review: "review", assistant: "study-assistant", calendar: "calendar"
  });
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("click", event => {
      const target = event.target && event.target.closest && event.target.closest("#sTabs [data-tab]");
      if (!target) return;
      const destination = legacyTabs[target.dataset && target.dataset.tab];
      if (!destination) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      navigate(destination, { source: "legacy-rail" });
    }, true);
  }

  const api = {
    version: VERSION,
    modules: Object.freeze(MODULES.slice()),
    resolve,
    canResolve: value => !!resolve(value),
    getCurrentModule: () => activeModule,
    getCurrent: () => Object.freeze({ id: activeModule.id, path: activeModule.path, legacyId: activeModule.legacyId }),
    getUrl: target => { const module = resolve(target); return module ? buildUrl(module) : null; },
    navigate,
    dispatchCurrent,
    setNavigationAdapter(adapter) {
      if (adapter != null && typeof adapter !== "function") throw new TypeError("Navigation adapter must be a function");
      navigationAdapter = adapter || null;
      return () => { if (navigationAdapter === adapter) navigationAdapter = null; };
    },
    registerModule(id, definition) {
      const module = resolve(id);
      if (!module) throw new Error("Unknown Study OS module: " + id);
      const value = Object.assign({}, modules.get(module.id) || {}, definition || {});
      modules.set(module.id, value);
      emit("moduleregistered", { module, definition: value });
      return () => modules.delete(module.id);
    },
    getModuleDefinition: id => modules.get(resolve(id)?.id) || null,
    on,
    emit,
    loadModule,
    isModuleLoaded: target => {
      const module = resolve(target);
      if (!module) return false;
      const assets = moduleAssets(module);
      return (!assets.styles.length && !assets.scripts.length) || loadedModules.has(module.id);
    },
    getState: key => state.get(String(key)),
    setState(key, value) {
      const name = String(key);
      const previous = state.get(name);
      state.set(name, value);
      emit("statechange", { key: name, value, previous });
      return value;
    },
    deleteState(key) {
      const name = String(key), previous = state.get(name);
      const deleted = state.delete(name);
      if (deleted) emit("statechange", { key: name, value: undefined, previous, deleted: true });
      return deleted;
    },
    // Resolve existing services lazily; this layer intentionally does not replace them.
    getServices() {
      return Object.freeze({
        study: window.StudyOSV93 || null,
        cloud: window.StudyOSCloudV108 || null,
        media: window.StudyOSMediaV93 || null,
        dashboard: window.StudyOSDashboardV106 || null
      });
    }
  };

  window.StudyOSAppShellV148 = Object.freeze(api); // Stable compatibility name retained for existing integrations.
  window.StudyOSAppShellV149 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV150 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV151 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV152 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV153 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV154 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV155 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV156 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV157 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV158 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV159 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV160 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV161 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV174 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV175 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV180 = window.StudyOSAppShellV148;
  window.StudyOSAppShellV181 = window.StudyOSAppShellV148;
  emit("ready", { version: VERSION, module: activeModule });
})();
