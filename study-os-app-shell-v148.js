/* Study OS v148 — shared application shell, route registry and navigation contract.
 * This layer deliberately does not own or migrate study data. Existing modules keep
 * their storage, cloud and authentication contracts until a later isolated migration.
 */
(() => {
  "use strict";
  if (window.StudyOSAppShellV148) return;

  const VERSION = "148.0.0";
  const MODULES = [
    { id: "home", path: "/", legacyId: "home", fa: "خانه", en: "Home", group: "core" },
    { id: "test-center", path: "/test-center", legacyId: "test", fa: "مرکز آزمون", en: "Test Center", group: "study", critical: true },
    { id: "library", path: "/library", legacyId: "library", fa: "کتابخانه", en: "Library", group: "study" },
    { id: "timer", path: "/timer", legacyId: "stopwatch", fa: "زمان‌سنج", en: "Timer", group: "study" },
    { id: "planning", path: "/planning", legacyId: "planner", fa: "برنامه‌ریزی", en: "Planning", group: "study" },
    { id: "calendar", path: "/calendar", legacyId: "calendar", fa: "تقویم", en: "Calendar", group: "study" },
    { id: "tasks", path: "/tasks", legacyId: "tasks", fa: "کارها", en: "Tasks", group: "study" },
    { id: "review", path: "/review", legacyId: "review", fa: "مرور", en: "Review", group: "study" },
    { id: "study-assistant", path: "/study-assistant", legacyId: "assistant", fa: "دستیار مطالعه", en: "Study Assistant", group: "tools" },
    { id: "reports", path: "/reports", legacyId: "reports", fa: "گزارش‌ها", en: "Reports", group: "tools" },
    { id: "music", path: "/music", legacyId: "music", fa: "موسیقی", en: "Music", group: "tools" },
    { id: "cloud-space", path: "/cloud", legacyId: "cloud", fa: "فضای ابری", en: "Cloud Space", group: "core" },
    { id: "management", path: "/management", legacyId: "admin", fa: "مدیریت", en: "Management", group: "core" },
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
  let navigationAdapter = null;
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
    emit("routechange", detail);

    const registered = modules.get(module.id);
    if (registered && typeof registered.onNavigate === "function") {
      try { registered.onNavigate(detail); }
      catch (error) { emit("moduleerror", { module, error, phase: "navigate" }); }
    }

    if (navigationAdapter) {
      try { navigationAdapter(module, detail); }
      catch (error) { emit("navigationerror", { module, error, detail }); }
    }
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
    try { navigationAdapter(module, detail); }
    catch (error) { emit("navigationerror", { module, error, detail }); return false; }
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
      const value = Object.assign({}, definition || {});
      modules.set(module.id, value);
      emit("moduleregistered", { module, definition: value });
      return () => modules.delete(module.id);
    },
    getModuleDefinition: id => modules.get(resolve(id)?.id) || null,
    on,
    emit,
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

  window.StudyOSAppShellV148 = Object.freeze(api);
  emit("ready", { version: VERSION, module: activeModule });
})();
