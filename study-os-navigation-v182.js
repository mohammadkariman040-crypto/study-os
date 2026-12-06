/* Study OS v169 — persistent global navigation and compact quick access.
 * Uses the existing v148 route registry and dashboard adapters; it does not own study data.
 */
(() => {
  'use strict';
  if (window.StudyOSNavigationV169) return;

  const VERSION = '182.0.0';
  const ROUTES = Object.freeze([
    { id: 'home', fa: 'خانه', en: 'Home', icon: 'home' },
    { id: 'test-center', fa: 'مرکز آزمون', en: 'Test Center', icon: 'target' },
    { id: 'library', fa: 'کتابخانه', en: 'Library', icon: 'book-open' },
    { id: 'timer', fa: 'زمان‌سنج', en: 'Timer', icon: 'timer' },
    { id: 'music', fa: 'موسیقی', en: 'Music', icon: 'music' },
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
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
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
  let topbarElement = null;
  let activeId = 'home';
  let moreOpen = false;
  const PRIMARY_ROUTES = new Set(['home','test-center','library','timer']);
  const routeButtons = new Map();
  let overflowPanel = null;
  let overflowList = null;
  let moreToggle = null;

  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  function setMoreOpen(open) {
    moreOpen=!!open;
    if(overflowPanel)overflowPanel.hidden=!moreOpen;
    if(moreToggle)moreToggle.setAttribute('aria-expanded',moreOpen?'true':'false');
  }
  function renderLayout() {
    if(!navElement||!overflowList)return;
    const mobile=!!(window.matchMedia&&window.matchMedia('(max-width: 900px)').matches);
    // A fixed descendant of the glass top bar is not viewport-fixed on several mobile browsers.
    // Keep the bottom navigation as a body-level sibling on phones; restore the desktop grid on wide screens.
    if(mobile&&navElement.parentElement!==document.body)document.body.appendChild(navElement);
    else if(!mobile&&topbarElement&&navElement.parentElement!==topbarElement)topbarElement.appendChild(navElement);
    const list=navElement.querySelector('.v169-nav-list');
    ROUTES.forEach(item=>{
      const button=routeButtons.get(item.id);if(!button)return;
      const target=mobile&&!PRIMARY_ROUTES.has(item.id)?overflowList:list;
      if(target&&button.parentElement!==target)target.appendChild(button);
      button.classList.toggle('v182-overflow-item',mobile&&!PRIMARY_ROUTES.has(item.id));
    });
    if(moreToggle){list.appendChild(moreToggle);moreToggle.hidden=!mobile;}
    if(overflowPanel)overflowPanel.hidden=!mobile||!moreOpen;
    navElement.classList.toggle('v182-mobile-layout',mobile);
    if(!mobile)setMoreOpen(false);
    setActive(activeId);
  }
  function setActive(id,keepVisible=false) {
    activeId=id||'home';
    const active=routeButtons.get(activeId)||null;
    routeButtons.forEach((button,routeId)=>{
      const selected=routeId===activeId;
      button.classList.toggle('is-active',selected);
      if(selected)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
    });
    const moreActive=!!(active&&!PRIMARY_ROUTES.has(activeId));
    if(moreToggle){
      moreToggle.classList.toggle('is-active',moreActive);
      if(moreActive)moreToggle.setAttribute('aria-current','page');else moreToggle.removeAttribute('aria-current');
    }
    if(keepVisible&&active&&!active.classList.contains('v182-overflow-item')){
      const scroller=navElement?.querySelector('.v169-nav-scroller');
      if(scroller&&active.scrollIntoView)active.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }

  function updateLabels() {
    if(!navElement)return;
    navElement.setAttribute('aria-label',isFa()?'ناوبری اصلی Study OS':'Study OS main navigation');
    const scroller=navElement.querySelector('.v169-nav-scroller');
    if(scroller)scroller.setAttribute('aria-label',isFa()?'بخش‌های اصلی Study OS':'Study OS main sections');
    routeButtons.forEach((button,id)=>{
      const item=ROUTES.find(x=>x.id===id);if(!item)return;
      const label=labelFor(item);button.title=label;button.setAttribute('aria-label',label);
      const text=button.querySelector('.v169-nav-label');if(text)text.textContent=label;
    });
    if(moreToggle){
      const label=isFa()?'بیشتر':'More';moreToggle.title=label;moreToggle.setAttribute('aria-label',label);
      const text=moreToggle.querySelector('.v182-more-label');if(text)text.textContent=label;
    }
    const heading=overflowPanel?.querySelector('.v182-more-heading');
    if(heading)heading.textContent=isFa()?'بخش‌های دیگر':'More sections';
    const install=document.getElementById('v182InstallApp');
    if(install){
      const label=isFa()?'نصب برنامه':'Install app';install.title=label;install.setAttribute('aria-label',label);
      const text=install.querySelector('.v182-install-label');if(text)text.textContent=label;
    }
    const music=document.getElementById('v169MusicQuickAccess');
    if(music){
      const label=isFa()?'موسیقی':'Music';music.title=label;
      music.setAttribute('aria-label',isFa()?'بازکردن موسیقی':'Open music');
      const span=music.querySelector('.v169-quick-label');if(span)span.textContent=label;
    }
  }

  function ensureQuickAccess(actions) {
    if(!actions)return;
    if(!document.getElementById('v182InstallApp')){
      const install=document.createElement('button');install.type='button';install.id='v182InstallApp';install.className='v182-install-app';
      install.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v11m0 0 4-4m-4 4-4-4M5 17v3h14v-3"/></svg><span class="v182-install-label"></span>';
      install.addEventListener('click',()=>window.StudyOSCloudV108?.installApp?.());
      const anchor=actions.querySelector('#v106Notifications')||actions.querySelector('#v106Profile');
      actions.insertBefore(install,anchor||actions.firstChild);
    }
    if(!document.getElementById('v169MusicQuickAccess')){
      const button=document.createElement('button');button.type='button';button.id='v169MusicQuickAccess';button.className='v169-quick-music';
      button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg><span class="v169-quick-label"></span>';
      button.addEventListener('click',()=>{
        const api=shell();
        if(api?.canResolve('music'))api.navigate('music',{source:'quick-access'});
        else window.StudyOSDashboardV106?.go?.('music');
      });
      const anchor=actions.querySelector('#v106Notifications')||actions.querySelector('#v106Profile');
      actions.insertBefore(button,anchor||actions.firstChild);
    }
    updateLabels();
    const standalone=!!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||!!(navigator&&navigator.standalone);
    const install=document.getElementById('v182InstallApp');if(install)install.hidden=standalone;
    window.addEventListener('beforeinstallprompt',()=>{if(install)install.classList.add('is-installable');});
    window.addEventListener('appinstalled',()=>{if(install)install.hidden=true;});
  }

  function buildNavigation(topbar) {
    if(!topbar)return false;
    topbarElement=topbar;
    if(navElement&&navElement.isConnected){renderLayout();return true;}
    navElement=document.getElementById('studyOSMainNavigationV169');
    if(!navElement){
      navElement=document.createElement('nav');navElement.id='studyOSMainNavigationV169';
      navElement.className='v169-main-navigation v182-native-navigation';
      navElement.setAttribute('aria-label',isFa()?'ناوبری اصلی Study OS':'Study OS main navigation');
      navElement.innerHTML='<div class="v169-nav-scroller" tabindex="0"><div class="v169-nav-list"></div></div><div class="v182-more-panel" hidden><div class="v182-more-heading"></div><div class="v182-more-list"></div></div>';
      topbar.appendChild(navElement);
    }
    const list=navElement.querySelector('.v169-nav-list');
    overflowPanel=navElement.querySelector('.v182-more-panel');
    overflowList=navElement.querySelector('.v182-more-list');
    ROUTES.forEach(item=>{
      let button=routeButtons.get(item.id);
      if(!button){
        button=document.createElement('button');button.type='button';button.className='v169-nav-item';button.dataset.studyosRoute=item.id;
        button.innerHTML=icon(item.icon)+'<span class="v169-nav-label">'+labelFor(item)+'</span>';
        routeButtons.set(item.id,button);
      }
    });
    moreToggle=navElement.querySelector('[data-v182-more-toggle]');
    if(!moreToggle){
      moreToggle=document.createElement('button');moreToggle.type='button';moreToggle.className='v169-nav-item v182-more-toggle';
      moreToggle.dataset.v182MoreToggle='true';moreToggle.setAttribute('aria-expanded','false');
      moreToggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg><span class="v182-more-label"></span>';
    }
    if(!moreToggle.isConnected)list.appendChild(moreToggle);
    navElement.addEventListener('click',event=>{
      const more=event.target.closest('[data-v182-more-toggle]');
      if(more){event.preventDefault();setMoreOpen(!moreOpen);return;}
      const button=event.target.closest('[data-studyos-route]');if(!button)return;
      const target=button.dataset.studyosRoute;setMoreOpen(false);
      const api=shell();
      if(api?.canResolve(target))api.navigate(target,{source:'main-navigation'});
      else window.StudyOSDashboardV106?.go?.(target);
    });
    document.addEventListener('click',event=>{if(navElement&&!navElement.contains(event.target))setMoreOpen(false);});
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&moreOpen){setMoreOpen(false);moreToggle?.focus?.();}
    });
    const media=window.matchMedia?window.matchMedia('(max-width: 900px)'):null;
    if(media){if(media.addEventListener)media.addEventListener('change',renderLayout);else if(media.addListener)media.addListener(renderLayout);}
    renderLayout();setActive(shell()?.getCurrentModule?.()?.id||'home');return true;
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

  const api = Object.freeze({ version: VERSION, routes: ROUTES, mount, setActive, updateLabels, setMoreOpen });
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
