/* Study OS UI Quality Pass v4 — preserve the v93.2.1 Music position at the end of the navigation rail. */
(() => {
  'use strict';
  if (window.__studyOsUiQualityV4) return;
  window.__studyOsUiQualityV4 = true;

  const byId = (id) => document.getElementById(id);

  function init() {
    const nav = byId('sTabs');
    if (!nav) {
      const observer = new MutationObserver(() => {
        if (byId('sTabs')) { observer.disconnect(); init(); }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      return;
    }

    const closeMore = () => {
      const more = byId('studyOSMorePanel');
      const backdrop = byId('studyOSMoreBackdrop');
      const toggle = byId('studyOSMoreToggle');
      more?.classList.remove('open');
      more?.setAttribute('aria-hidden', 'true');
      backdrop?.classList.remove('open');
      backdrop?.setAttribute('aria-hidden', 'true');
      toggle?.setAttribute('aria-expanded', 'false');
      window.StudyOSCloudV108?.closeCloudPanel?.();
      const cloudPanel = byId('sosCloudPanel');
      const cloudWorkspace = byId('sosCloudWorkspace');
      const cloudPill = byId('sosCloudPill');
      if (cloudPanel) cloudPanel.hidden = true;
      if (cloudWorkspace) cloudWorkspace.hidden = true;
      cloudPill?.setAttribute('aria-expanded', 'false');
    };

    const integrateMusic = () => {
      const musicButton = byId('v93MusicNavButton');
      if (!musicButton) return false;
      const railBottom = nav.querySelector('.rail-bottom');
      if (musicButton.parentElement !== nav) nav.insertBefore(musicButton, railBottom || null);
      musicButton.classList.remove('ui-more-music');
      musicButton.title = 'موسیقی YouTube';
      musicButton.setAttribute('aria-label', 'بازکردن پنل موسیقی YouTube');
      musicButton.setAttribute('aria-controls', 'v93MusicOverlay');
      musicButton.setAttribute('aria-haspopup', 'dialog');
      musicButton.querySelector('.rail-label')?.replaceChildren(document.createTextNode('موسیقی'));
      if (musicButton.dataset.uiV4Bound !== '1') {
        musicButton.addEventListener('click', () => window.setTimeout(closeMore, 0));
        musicButton.dataset.uiV4Bound = '1';
      }
      return true;
    };

    if (integrateMusic()) return;
    const observer = new MutationObserver(() => {
      if (integrateMusic()) observer.disconnect();
    });
    observer.observe(nav, { childList: true, subtree: true });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.setTimeout(init, 0), { once: true });
  } else {
    window.setTimeout(init, 0);
  }
})();
