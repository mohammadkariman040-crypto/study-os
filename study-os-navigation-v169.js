/* Study OS v169 — persistent global navigation and compact quick access.
 * Uses the existing v148 route registry and dashboard adapters; it does not own study data.
 */
(() => {
  'use strict';
  if (window.StudyOSNavigationV169) return;

  const VERSION = '169.0.0';
  const ROUTES = Object.freeze([
    { id: 'home', fa: 'خانه', en: 'Home', icon: 'home' },
    { id: 'test-center', fa: 'مرکز آزمون', en: 'Test Center', icon: 'target' },
    { id: 'library', fa: 'کتابخانه', en: 'Library', icon: 'book-open' },
    { id: 'timer', fa: 'زمان‌سنج', en: 'Timer', icon: 'timer' },
    { id: 'planning', fa: 'برنامه‌ریزی', en: 'Planning', icon: 'calendar-clock' },
    { id: 'calendar', fa: 'تقویم', en: 'Calendar', icon: 'calendar-days' },
    { id: 'tasks', fa: 'کارها', en: 'Tasks', icon: 'list-checks' },
    { id: 'review', fa: 'مرور', en: 'Review', icon: 'refresh-ccw' },
    { id: 'study-assistant', fa: 'دستیار مطالعه', en: 'Study assistant', icon: 'sparkles' },
    { id: 'reports', fa: 'گزارش‌ها', en: 'Reports', icon: 'chart-no-axes-combined' },
    { id: 'cloud-space', fa: 'فضای ابری', en: 'Cloud space', icon: 'cloud' },
    { id: 'management', fa: 'مدیریت', en: 'Management', icon: 'shield-check' },
    { id: 'settings', fa: 'تنظیمات', en: 'Settings', icon: 'settings' }
  ]);

  const ICONS = Object.freeze({
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="m12 12 6-6"/>',
    'book-open': '<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v17H5.5A2.5 2.5 0 0 0 3 22zM21 5.5A2.5 2.5 0 0 0 18.5 3H12v17h6.5A2.5 2.5 0 0 1 21 22z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6M12 2v3"/>',
    'calendar-clock': '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M8 2v5M16 2v5M3 9h18M12 13v3l2 1"/><circle cx="12" cy="15" r="4"/>',
    'calendar-days': '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M8 2v5M16 2v5M3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01"/>',
    'list-checks': '<path d="m3 6 2 2 3-3M11 7h10M3 14l2 2 3-3M11 15h10M3 21h18"/>',
    'refresh-ccw': '<path d="M3 11a9 9 0 0 1 15.4-6.4L21 7M21 3v4h-4M21 13a9 9 0 0 1-15.4 6.4L3 17m0 4v-4h4"/>',
    sparkles: '<path d="m12 3 1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8zM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z"/>',
    'chart-no-axes-combined': '<path d="M3 3v18h18M7 14l4-4 4 3 6-7"/><path d="M17 6h4v4"/>',
    cloud: '<path d="M7.2 18h9.6a4.4 4.4 0 0 0 .7-8.75 5.7 5.7 0 0 0-11.1 1.2A3.8 3.8 0 0 0 7.2 18Z"/>',
    'shield-check': '<path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="m9 12 2 2 4-4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.1 1.9-1.8 1.8-1.9-1.1-.1-.1a8 8 0 0 1-1.7.7l-.5 2.2h-2.6l-.5-2.2a8 8 0 0 1-1.7-.7l-2 1.1-1.8-1.8 1.1-1.9a8 8 0 0 1-.7-1.7L4.1 13v-2.6l2.2-.5A8 8 0 0 1 7 8.2L5.9 6.3l1.8-1.8 1.9 1.1a8 8 0 0 1 1.7-.7l.5-2.2h2.6l.5 2.2a8 8 0 0 1 1.7.7l1.9-1.1 1.8 1.8-1.1 1.9a8 8 0 0 1 .7 1.7l2.2.5V13l-2.2.5a8 8 0 0 1-.5 1.5z"/>'
  });

  const shell = () => window.StudyOSAppShellV148 || null;
  const isFa = () => (document.documentElement.lang || 'fa').toLowerCase().startsWith('fa');
  const labelFor = item => isFa() ? item.fa : item.en;
  let navElement = null;
  let activeId = 'home';

  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  function setActive(id, keepVisible = false) {
    activeId = id || 'home';
    if (!navElement) return;
    const active = navElement.querySelector('[data-studyos-route="' + CSS.escape(activeId) + '"]');
    navElement.querySelectorAll('[data-studyos-route]').forEach(button => {
      const selected = button === active;
      button.classList.toggle('is-active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    if (keepVisible && active) {
      const scroller = navElement.querySelector('.v169-nav-scroller');
      const a = active.getBoundingClientRect();
      const s = scroller.getBoundingClientRect();
      if (a.left < s.left) scroller.scrollBy({ left: a.left - s.left - 12, behavior: 'smooth' });
      else if (a.right > s.right) scroller.scrollBy({ left: a.right - s.right + 12, behavior: 'smooth' });
    }
  }

  function updateLabels() {
    if (!navElement) return;
    navElement.setAttribute('aria-label', isFa() ? 'ناوبری اصلی Study OS' : 'Study OS main navigation');
    const scroller = navElement.querySelector('.v169-nav-scroller');
    if (scroller) scroller.setAttribute('aria-label', isFa() ? 'بخش‌های اصلی؛ برای دیدن همه پیمایش افقی کن' : 'Main sections; scroll horizontally to see all');
    navElement.querySelectorAll('[data-studyos-route]').forEach(button => {
      const item = ROUTES.find(x => x.id === button.dataset.studyosRoute);
      if (!item) return;
      const label = labelFor(item);
      button.title = label;
      button.setAttribute('aria-label', label);
      const text = button.querySelector('.v169-nav-label');
      if (text) text.textContent = label;
    });
    const music = document.getElementById('v169MusicQuickAccess');
    if (music) {
      const label = isFa() ? 'موسیقی' : 'Music';
      music.title = label;
      music.setAttribute('aria-label', isFa() ? 'بازکردن موسیقی' : 'Open music');
      const span = music.querySelector('.v169-quick-label');
      if (span) span.textContent = label;
    }
  }

  function ensureQuickAccess(actions) {
    if (!actions || document.getElementById('v169MusicQuickAccess')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'v169MusicQuickAccess';
    button.className = 'v169-quick-music';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg><span class="v169-quick-label"></span>';
    button.addEventListener('click', () => {
      const api = shell();
      if (api?.canResolve('music')) api.navigate('music', { source: 'quick-access' });
      else window.StudyOSDashboardV106?.go?.('music');
    });
    const anchor = actions.querySelector('#v106Notifications') || actions.querySelector('#v106Profile');
    actions.insertBefore(button, anchor || actions.firstChild);
  }

  function buildNavigation(topbar) {
    if (!topbar) return false;
    if (navElement && navElement.isConnected) return true;
    navElement = document.getElementById('studyOSMainNavigationV169');
    if (!navElement) {
      navElement = document.createElement('nav');
      navElement.id = 'studyOSMainNavigationV169';
      navElement.className = 'v169-main-navigation';
      navElement.setAttribute('aria-label', isFa() ? 'ناوبری اصلی Study OS' : 'Study OS main navigation');
      navElement.innerHTML = '<div class="v169-nav-scroller" tabindex="0" aria-label="' + (isFa() ? 'بخش‌های اصلی؛ برای دیدن همه پیمایش افقی کن' : 'Main sections; scroll horizontally to see all') + '"><div class="v169-nav-list">' + ROUTES.map(item => {
        const label = labelFor(item);
        return '<button type="button" class="v169-nav-item" data-studyos-route="' + item.id + '" title="' + label + '" aria-label="' + label + '">' + icon(item.icon) + '<span class="v169-nav-label">' + label + '</span></button>';
      }).join('') + '</div></div>';
      topbar.appendChild(navElement);
    }
    const scroller = navElement.querySelector('.v169-nav-scroller');
    scroller?.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      scroller.scrollBy({ left: event.key === 'ArrowRight' ? 220 : -220, behavior: 'smooth' });
    });
    navElement.addEventListener('click', event => {
      const button = event.target.closest('[data-studyos-route]');
      if (!button) return;
      const target = button.dataset.studyosRoute;
      const api = shell();
      if (api?.canResolve(target)) api.navigate(target, { source: 'main-navigation' });
      else window.StudyOSDashboardV106?.go?.(target);
    });
    setActive(shell()?.getCurrentModule?.()?.id || 'home');
    return true;
  }

  function mount() {
    const topbar = document.querySelector('body > .v134-global-topbar') || document.querySelector('.v134-global-topbar');
    if (!topbar) return false;
    const actions = topbar.querySelector('.os-top-actions');
    buildNavigation(topbar);
    ensureQuickAccess(actions);
    // The old side rail and edge-dock controls remain in the DOM only for legacy API compatibility.
    // They are visually retired by v169 CSS; all visible navigation now uses the canonical route registry.
    updateLabels();
    const current = shell()?.getCurrentModule?.();
    if (current) setActive(current.id);
    return true;
  }

  const api = Object.freeze({ version: VERSION, routes: ROUTES, mount, setActive, updateLabels });
  window.StudyOSNavigationV169 = api;

  function boot() {
    if (!mount()) {
      const observer = new MutationObserver(() => { if (mount()) observer.disconnect(); });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    const apiShell = shell();
    apiShell?.on?.('routechange', detail => {
      const id = detail?.module?.id;
      if (id) setActive(id, true);
    });
    apiShell?.on?.('navigationreuse', detail => {
      const id = detail?.module?.id;
      if (id) setActive(id, true);
    });
    const legacyNav = document.getElementById('sTabs');
    if (legacyNav) new MutationObserver(() => {
      const active = legacyNav.querySelector('[data-tab].activeTab')?.dataset.tab;
      const map = { dash: 'home', test: 'test-center', library: 'library', stopwatch: 'timer', planner: 'planning', assistant: 'study-assistant', admin: 'management' };
      if (active && map[active]) setActive(map[active]);
      else if (active && ROUTES.some(item => item.id === active)) setActive(active);
    }).observe(legacyNav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    document.addEventListener('studyos:language-changed', updateLabels);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
