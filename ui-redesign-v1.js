/* Study OS UI Redesign Lab v1
 * Independent presentation branch only. Does not change stored study records or cloud sync.
 */
(() => {
  'use strict';
  if (window.__studyOsUiRedesignV1) return;
  window.__studyOsUiRedesignV1 = true;

  const $ = (id) => document.getElementById(id);
  const svg = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ui-inline-icon"><path d="${path}"/></svg>`;

  function makeButton({ id, label, icon, className = 'ui-header-action', title = label }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = id;
    button.className = className;
    button.title = title;
    button.setAttribute('aria-label', label);
    button.innerHTML = `${icon}<span>${label}</span>`;
    return button;
  }

  function init() {
    const study = $('studyOS');
    const nav = $('sTabs');
    const answerHeaderActions = document.querySelector('.answer-app-actions-v63');
    const studyHeaderActions = document.querySelector('#studyOS .os-top-actions');
    if (!study || !nav || !answerHeaderActions || !studyHeaderActions) return;

    /* 1. One system-aware responsive layout; no manual device-type switch. */
    try { window.StudyOSDeviceProfileV85?.setMode?.('auto'); } catch (_) {}
    try { localStorage.removeItem('studyOSDeviceModeManualV85'); } catch (_) {}
    $('deviceProfileReselectV90')?.remove();
    // Keep the legacy picker nodes alive for their existing observers, but never expose them.
    $('deviceProfilePickerV85')?.setAttribute('aria-hidden', 'true');

    /* 2. Group and reorder the full navigation without replacing existing handlers. */
    const groups = [
      { title: 'نمای کلی', ids: ['dash'] },
      { title: 'برنامه‌ریزی', ids: ['planner', 'calendar', 'tasks'] },
      { title: 'جلسه و مرور', ids: ['stopwatch', 'manual', 'review'] },
      { title: 'پیگیری عملکرد', ids: ['reports'] },
      { title: 'ابزارهای پیشرفته', ids: ['assistant', 'admin'] }
    ];
    const originalButtons = new Map(
      Array.from(nav.querySelectorAll('button[data-tab]')).map((button) => [button.dataset.tab, button])
    );
    const head = nav.querySelector('.rail-head');
    const railBottom = nav.querySelector('.rail-bottom');
    groups.forEach((group) => {
      const present = group.ids.map((id) => originalButtons.get(id)).filter(Boolean);
      if (!present.length) return;
      const label = document.createElement('div');
      label.className = 'rail-section-label';
      label.textContent = group.title;
      label.setAttribute('aria-hidden', 'true');
      nav.insertBefore(label, railBottom || null);
      present.forEach((button) => nav.insertBefore(button, railBottom || null));
    });

    /* More is a menu, not a seventh cramped mobile destination. */
    let moreBackdrop = $('studyOSMoreBackdrop');
    if (!moreBackdrop) {
      moreBackdrop = document.createElement('div');
      moreBackdrop.id = 'studyOSMoreBackdrop';
      moreBackdrop.setAttribute('aria-hidden', 'true');
      document.body.appendChild(moreBackdrop);
    }
    let morePanel = $('studyOSMorePanel');
    if (!morePanel) {
      morePanel = document.createElement('section');
      morePanel.id = 'studyOSMorePanel';
      morePanel.setAttribute('role', 'dialog');
      morePanel.setAttribute('aria-label', 'ابزارها و بخش‌های بیشتر');
      morePanel.setAttribute('aria-modal', 'false');
      morePanel.setAttribute('aria-hidden', 'true');
      document.body.appendChild(morePanel);
    }
    morePanel.innerHTML = `
      <div class="more-panel-title">بخش‌های بیشتر</div>
      <div class="more-group-label">برنامه و آزمون</div>
      <div id="uiMoreAcademic"></div>
      <div class="more-group-label">گزارش و ابزارها</div>
      <div id="uiMoreTools"></div>
      <div class="more-group-label">تمرکز</div>
      <div id="uiMoreFocus"></div>`;

    const moreButton = makeButton({
      id: 'studyOSMoreToggle', label: 'بیشتر', title: 'بخش‌های بیشتر', className: 'ui-more-toggle',
      icon: svg('M5 12h.01M12 12h.01M19 12h.01')
    });
    moreButton.setAttribute('aria-expanded', 'false');
    moreButton.setAttribute('aria-controls', 'studyOSMorePanel');
    nav.insertBefore(moreButton, railBottom || null);

    const addMoreTab = (id, target) => {
      const source = originalButtons.get(id);
      if (!source) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.moreTab = id;
      button.innerHTML = source.innerHTML;
      button.setAttribute('aria-label', source.getAttribute('aria-label') || source.title || id);
      button.addEventListener('click', () => {
        closeMore();
        source.click();
      });
      target.appendChild(button);
    };
    ['calendar', 'manual'].forEach((id) => addMoreTab(id, $('uiMoreAcademic')));
    ['reports', 'assistant', 'admin'].forEach((id) => addMoreTab(id, $('uiMoreTools')));

    const musicButton = $('v93MusicNavButton');
    if (musicButton) {
      $('uiMoreFocus')?.appendChild(musicButton);
      musicButton.classList.add('ui-more-music');
      musicButton.querySelector('.rail-label')?.replaceChildren(document.createTextNode('موسیقی تمرکز'));
    } else {
      const musicNote = document.createElement('p');
      musicNote.className = 'ui-settings-note';
      musicNote.textContent = 'موسیقی تمرکز در صورت فعال بودن ماژول رسانه در این بخش نمایش داده می‌شود.';
      $('uiMoreFocus')?.appendChild(musicNote);
    }

    function closeMore() {
      morePanel.classList.remove('open');
      morePanel.setAttribute('aria-hidden', 'true');
      moreBackdrop.classList.remove('open');
      moreBackdrop.setAttribute('aria-hidden', 'true');
      moreButton.setAttribute('aria-expanded', 'false');
    }
    function openMore() {
      morePanel.classList.add('open');
      morePanel.setAttribute('aria-hidden', 'false');
      moreBackdrop.classList.add('open');
      moreBackdrop.setAttribute('aria-hidden', 'false');
      moreButton.setAttribute('aria-expanded', 'true');
    }
    moreButton.addEventListener('click', () => morePanel.classList.contains('open') ? closeMore() : openMore());
    moreBackdrop.addEventListener('click', closeMore);

    /* 3. Settings live in one quiet dialog; existing controls are moved, not cloned. */
    let settingsOverlay = $('studyOSSettingsOverlay');
    if (!settingsOverlay) {
      settingsOverlay = document.createElement('div');
      settingsOverlay.id = 'studyOSSettingsOverlay';
      settingsOverlay.innerHTML = `
        <section id="studyOSSettingsDialog" role="dialog" aria-modal="true" aria-labelledby="uiSettingsTitle" tabindex="-1">
          <div class="ui-settings-head">
            <div><small>STUDY OS · PREFERENCES</small><h2 id="uiSettingsTitle">تنظیمات</h2></div>
            <button type="button" id="uiSettingsClose" aria-label="بستن تنظیمات" title="بستن">×</button>
          </div>
          <div class="ui-settings-grid">
            <section class="ui-settings-card">
              <h3>نمایش و رنگ‌بندی</h3>
              <p>حالت خودکار با تنظیم روشن یا تاریک دستگاه هماهنگ می‌شود.</p>
              <div class="ui-theme-options" role="group" aria-label="حالت نمایش">
                <button type="button" data-ui-theme="system" aria-pressed="false">${svg('M3 5h18v12H3zM8 21h8M12 17v4')}<span>خودکار</span></button>
                <button type="button" data-ui-theme="light" aria-pressed="false">${svg('M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z')}<span>روشن</span></button>
                <button type="button" data-ui-theme="dark" aria-pressed="false">${svg('M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5z')}<span>تیره</span></button>
              </div>
            </section>
            <section class="ui-settings-card">
              <h3>داده‌ها و پشتیبان</h3>
              <p>گرفتن نسخهٔ پشتیبان یا بازیابی اطلاعات قبلی.</p>
              <div id="uiDataTools"></div>
            </section>
            <details class="ui-settings-card" style="grid-column:1/-1">
              <summary>نورپردازی و جلوه‌های محیط</summary>
              <div id="uiAppearanceAdvanced">
                <div class="ui-prism-controls" id="uiPrismButtons"></div>
                <div id="uiPrismPanelHost"></div>
              </div>
            </details>
          </div>
          <p class="ui-settings-note">تنظیمات این بخش فقط ظاهر همین دستگاه را کنترل می‌کنند و وارد داده‌های همگام‌شدهٔ مطالعه نمی‌شوند.</p>
        </section>`;
      settingsOverlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(settingsOverlay);
    }
    const settingsDialog = $('studyOSSettingsDialog');
    const advancedButtons = $('uiPrismButtons');
    const dataTools = $('uiDataTools');
    const move = (id, parent) => {
      const node = $(id);
      if (node && parent && node.parentElement !== parent) parent.appendChild(node);
      return node;
    };

    const settingsGearAnswer = makeButton({
      id: 'uiSettingsGearAnswer', label: 'تنظیمات', icon: svg('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.6 2.77-.08-.02a1.7 1.7 0 0 0-1.82.72l-.04.07h-3.2l-.04-.07a1.7 1.7 0 0 0-1.82-.72l-.08.02-1.6-2.77.06-.06A1.7 1.7 0 0 0 9.92 15l-.08-.04v-3.2l.08-.04a1.7 1.7 0 0 0-.34-1.88l-.06-.06 1.6-2.77.08.02a1.7 1.7 0 0 0 1.82-.72l.04-.07h3.2l.04.07a1.7 1.7 0 0 0 1.82.72l.08-.02 1.6 2.77-.06.06a1.7 1.7 0 0 0 .34 1.88l.08.04v3.2z')
    });
    const settingsGearStudy = makeButton({
      id: 'uiSettingsGearStudy', label: 'تنظیمات', icon: svg('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.6 2.77-.08-.02a1.7 1.7 0 0 0-1.82.72l-.04.07h-3.2l-.04-.07a1.7 1.7 0 0 0-1.82-.72l-.08.02-1.6-2.77.06-.06A1.7 1.7 0 0 0 9.92 15l-.08-.04v-3.2l.08-.04a1.7 1.7 0 0 0-.34-1.88l-.06-.06 1.6-2.77.08.02a1.7 1.7 0 0 0 1.82-.72l.04-.07h3.2l.04.07a1.7 1.7 0 0 0 1.82.72l.08-.02 1.6 2.77-.06.06a1.7 1.7 0 0 0 .34 1.88l.08.04v3.2z')
    });
    answerHeaderActions.appendChild(settingsGearAnswer);
    studyHeaderActions.insertBefore(settingsGearStudy, $('sClose') || null);

    const mobileBooks = makeButton({
      id: 'mobileBooksToggle', label: 'کتاب‌ها', icon: svg('M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22zM4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 7h8M8 10h8')
    });
    mobileBooks.classList.add('ui-header-action', 'ui-books-toggle');
    answerHeaderActions.insertBefore(mobileBooks, settingsGearAnswer);

    const legacyTheme = $('themeToggle');
    const legacyThemeMode = $('themeMode');
    const legacyControls = document.createElement('div');
    legacyControls.id = 'uiLegacyThemeControls';
    legacyControls.setAttribute('aria-hidden', 'true');
    settingsDialog.appendChild(legacyControls);
    [legacyTheme, legacyThemeMode].forEach((node) => { if (node) legacyControls.appendChild(node); });

    ['osPrismPowerToggle', 'osMotionToggle', 'osPrismSettingsToggle'].forEach((id) => move(id, advancedButtons));
    const prismPanel = move('osPrismSettings', $('uiPrismPanelHost'));
    ['answerPrismPowerToggle', 'answerPrismMotionToggle', 'answerPrismSettingsToggle'].forEach((id) => {
      const node = $(id);
      if (node) { node.classList.add('ui-legacy-prism-control'); legacyControls.appendChild(node); }
    });
    if (prismPanel) prismPanel.hidden = true;
    $('osPrismSettingsToggle')?.addEventListener('click', () => {
      const details = $('uiAppearanceAdvanced')?.closest('details');
      if (details) details.open = true;
    });
    const exportButton = move('sExport', dataTools);
    const restoreButton = move('sRestore', dataTools);
    const restoreFile = move('sRestoreFile', dataTools);
    if (exportButton) { exportButton.className = 'ui-data-action'; exportButton.textContent = 'دریافت نسخهٔ پشتیبان'; exportButton.setAttribute('aria-label', 'دریافت نسخهٔ پشتیبان'); }
    if (restoreButton) { restoreButton.className = 'ui-data-action'; restoreButton.textContent = 'بازیابی نسخهٔ پشتیبان'; restoreButton.setAttribute('aria-label', 'بازیابی نسخهٔ پشتیبان'); }
    if (restoreFile) restoreFile.hidden = true;

    function currentThemeMode() {
      try {
        const value = localStorage.getItem('pasokhBargTheme');
        return ['system', 'light', 'dark'].includes(value) ? value : 'system';
      } catch (_) { return 'system'; }
    }
    function syncThemeButtons() {
      const mode = currentThemeMode();
      document.querySelectorAll('[data-ui-theme]').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.uiTheme === mode));
      });
    }
    document.querySelectorAll('[data-ui-theme]').forEach((button) => {
      button.addEventListener('click', () => {
        window.StudyOSSetThemeMode?.(button.dataset.uiTheme);
        syncThemeButtons();
      });
    });

    let returnFocus = null;
    function openSettings() {
      returnFocus = document.activeElement;
      settingsOverlay.classList.add('open');
      settingsOverlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('ui-settings-open');
      syncThemeButtons();
      $('uiSettingsClose')?.focus();
    }
    function closeSettings() {
      settingsOverlay.classList.remove('open');
      settingsOverlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('ui-settings-open');
      if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
    }
    settingsGearAnswer.addEventListener('click', openSettings);
    settingsGearStudy.addEventListener('click', openSettings);
    $('uiSettingsClose')?.addEventListener('click', closeSettings);
    settingsOverlay.addEventListener('click', (event) => { if (event.target === settingsOverlay) closeSettings(); });

    /* 4. Mobile book/exam library becomes a true drawer with a safe-area-aware backdrop. */
    let libraryBackdrop = $('mobileLibraryBackdrop');
    if (!libraryBackdrop) {
      libraryBackdrop = document.createElement('div');
      libraryBackdrop.id = 'mobileLibraryBackdrop';
      libraryBackdrop.setAttribute('aria-hidden', 'true');
      document.body.appendChild(libraryBackdrop);
    }
    const mainLayout = document.querySelector('body > main');
    const closeLibrary = () => {
      document.body.classList.remove('mobile-book-open');
      libraryBackdrop.setAttribute('aria-hidden', 'true');
      $('collapseSidebar')?.click();
      mobileBooks.setAttribute('aria-expanded', 'false');
    };
    const openLibrary = () => {
      document.body.classList.add('mobile-book-open');
      libraryBackdrop.setAttribute('aria-hidden', 'false');
      $('showSidebar')?.click();
      mobileBooks.setAttribute('aria-expanded', 'true');
    };
    mobileBooks.addEventListener('click', () => document.body.classList.contains('mobile-book-open') ? closeLibrary() : openLibrary());
    libraryBackdrop.addEventListener('click', closeLibrary);
    $('collapseSidebar')?.addEventListener('click', () => {
      document.body.classList.remove('mobile-book-open');
      libraryBackdrop.setAttribute('aria-hidden', 'true');
      mobileBooks.setAttribute('aria-expanded', 'false');
    });
    $('showSidebar')?.addEventListener('click', () => mobileBooks.setAttribute('aria-expanded', 'true'));

    /* 5. Responsive nav state and keyboard behavior. */
    function syncMobileNav() {
      const compact = window.matchMedia('(max-width: 900px)').matches;
      if (compact && mainLayout) {
        // The panel is closed on first entry to a compact layout; reopening is always user initiated.
        document.body.classList.remove('mobile-book-open');
        mobileBooks.setAttribute('aria-expanded', 'false');
        $('collapseSidebar')?.click();
      }
      closeMore();
    }
    let lastCompact = window.matchMedia('(max-width: 900px)').matches;
    window.addEventListener('resize', () => {
      const compact = window.matchMedia('(max-width: 900px)').matches;
      if (compact !== lastCompact) { lastCompact = compact; syncMobileNav(); }
    }, { passive: true });
    syncThemeButtons();

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (settingsOverlay.classList.contains('open')) closeSettings();
        else if (morePanel.classList.contains('open')) closeMore();
        else if (document.body.classList.contains('mobile-book-open')) closeLibrary();
      }
    });
    // Focus remains in the settings dialog while it is open.
    settingsOverlay.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab' || !settingsOverlay.classList.contains('open')) return;
      const focusables = Array.from(settingsDialog.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),summary,[tabindex="0"]'))
        .filter((el) => el.getClientRects().length && el.getAttribute('aria-hidden') !== 'true');
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else window.setTimeout(init, 0);
})();
