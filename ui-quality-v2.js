/* Study OS UI Quality Pass v2
 * Interaction polish and first-run guidance only. Does not touch study data or sync. */
(() => {
  'use strict';
  if (window.__studyOsUiQualityV2) return;
  window.__studyOsUiQualityV2 = true;

  const $ = (id) => document.getElementById(id);
  const ONBOARDING_KEY = 'studyOSOnboardingV2Done'; // device-local presentation preference

  function safeRead(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  function safeWrite(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (_) { return false; }
  }

  function setSemanticIcons(nav, morePanel) {
    const meanings = {
      dash: 'home', planner: 'calendar-days', tasks: 'list-checks', stopwatch: 'timer',
      reports: 'chart-no-axes-combined', review: 'sparkles', calendar: 'calendar-range',
      manual: 'clipboard-check', assistant: 'brain-circuit', admin: 'shield-check'
    };
    nav.querySelectorAll('button[data-tab]').forEach((button) => {
      const meaning = meanings[button.dataset.tab];
      if (!meaning) return;
      button.dataset.uiIcon = meaning;
      const icon = button.querySelector('svg.rail-svg');
      if (icon) icon.setAttribute('data-icon-name', meaning);
    });
    morePanel?.querySelectorAll('button[data-more-tab]').forEach((button) => {
      const meaning = meanings[button.dataset.moreTab];
      if (meaning) button.dataset.uiIcon = meaning;
    });
  }

  function syncCurrentPage(nav, morePanel) {
    const active = nav.querySelector('button[data-tab].activeTab')?.dataset.tab || '';
    nav.querySelectorAll('button[data-tab]').forEach((button) => {
      if (button.dataset.tab === active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    morePanel?.querySelectorAll('button[data-more-tab]').forEach((button) => {
      if (button.dataset.moreTab === active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }

  function attachPageMotion(nav) {
    const panel = $('sPanel');
    if (!panel) return;
    nav.addEventListener('click', (event) => {
      const tab = event.target.closest('button[data-tab]');
      if (!tab || tab.disabled) return;
      panel.classList.remove('ui-page-change');
      // Force a new animation cycle only for an explicit navigation action.
      void panel.offsetWidth;
      panel.classList.add('ui-page-change');
      window.clearTimeout(panel._uiPageMotionTimerV2);
      panel._uiPageMotionTimerV2 = window.setTimeout(() => panel.classList.remove('ui-page-change'), 420);
    }, true);
  }

  function compactPageIntro(panel) {
    const intro = panel?.querySelector('.page-head > div > p');
    if (!intro) return;
    const text = (intro.textContent || '').trim();
    // Keep useful date/context and local-history/privacy information; hide generic section blurbs.
    const retain = /[0-9۰-۹]/.test(text) || /تقویم شمسی|تاریخچه روی همین دستگاه|حریم خصوصی|اطلاعات شناسایی/i.test(text);
    intro.hidden = !retain;
    if (retain) intro.removeAttribute('aria-hidden');
    else intro.setAttribute('aria-hidden', 'true');
  }

  function mountFirstRunGuide(study) {
    if (safeRead(ONBOARDING_KEY) === '1' || $('studyOSFirstRunV2')) return;
    const guide = document.createElement('aside');
    guide.id = 'studyOSFirstRunV2';
    guide.setAttribute('role', 'region');
    guide.setAttribute('aria-label', 'معرفی کوتاه محیط مطالعه');
    guide.innerHTML = `
      <div class="ui-first-run-head">
        <span class="ui-first-run-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22zM4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 7h8M8 10h8"/></svg>
        </span>
        <strong>شروع سریع با Study OS</strong>
      </div>
      <p>بخش‌های اصلی از نوار کناری یا پایین صفحه در دسترس‌اند؛ کتاب‌ها از بالای صفحه باز می‌شوند و ابزارهای کم‌استفاده در «بیشتر» قرار دارند.</p>
      <div class="ui-first-run-actions">
        <button type="button" class="ui-first-run-close" id="uiFirstRunDismiss">رد کردن</button>
        <button type="button" class="ui-first-run-done" id="uiFirstRunDone">متوجه شدم</button>
      </div>`;
    study.appendChild(guide);
    const dismiss = () => {
      safeWrite(ONBOARDING_KEY, '1');
      guide.remove();
    };
    $('uiFirstRunDismiss')?.addEventListener('click', dismiss);
    $('uiFirstRunDone')?.addEventListener('click', dismiss);
    guide.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') dismiss();
    });
  }

  function init() {
    const study = $('studyOS');
    const nav = $('sTabs');
    const morePanel = $('studyOSMorePanel');
    if (!study || !nav) return;

    setSemanticIcons(nav, morePanel);
    syncCurrentPage(nav, morePanel);
    attachPageMotion(nav);
    const contentPanel = $('sPanel');
    compactPageIntro(contentPanel);
    if (contentPanel) {
      const introObserver = new MutationObserver(() => window.requestAnimationFrame(() => compactPageIntro(contentPanel)));
      introObserver.observe(contentPanel, { childList: true });
    }

    // Active-tab classes are owned by the existing app; this observer only mirrors state to ARIA.
    const stateObserver = new MutationObserver(() => {
      syncCurrentPage(nav, morePanel);
      setSemanticIcons(nav, morePanel);
    });
    stateObserver.observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });

    // The guide appears only after the user enters the Study OS workspace, never on the answer-sheet home.
    const launch = $('studyOSBtn');
    const reveal = () => {
      if (!document.body.classList.contains('study-os-active-v63')) return;
      window.setTimeout(() => {
        if (document.body.classList.contains('study-os-active-v63')) mountFirstRunGuide(study);
      }, 380);
    };
    launch?.addEventListener('click', reveal);
    if (document.body.classList.contains('study-os-active-v63')) reveal();

    // Remove only redundant fallback copy. Essential safety, privacy and consent information stays visible.
    document.querySelectorAll('#uiMoreFocus .ui-settings-note').forEach((note) => note.remove());
    if (!document.querySelector('#uiMoreFocus #v93MusicNavButton')) {
      const label = document.querySelector('#studyOSMorePanel .more-group-label:last-of-type');
      if (label && !label.nextElementSibling?.children?.length) label.remove();
    }

    // Keep the local-only nature of appearance preferences available to assistive technology.
    $('uiSettingsGearAnswer')?.setAttribute('aria-description', 'تنظیمات ظاهری فقط روی همین دستگاه اعمال می‌شوند.');
    $('uiSettingsGearStudy')?.setAttribute('aria-description', 'تنظیمات ظاهری فقط روی همین دستگاه اعمال می‌شوند.');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else window.setTimeout(init, 0);
})();
