/* Study OS UI Quality Pass v4
 * Keep late-mounted focus media controls inside the More > Focus group.
 * Selecting music closes the More surface so the media dialog remains topmost.
 */
(() => {
  'use strict';
  if (window.__studyOsUiQualityV4) return;
  window.__studyOsUiQualityV4 = true;

  const byId = (id) => document.getElementById(id);

  function init() {
    const nav = byId('sTabs');
    const more = byId('studyOSMorePanel');
    const backdrop = byId('studyOSMoreBackdrop');
    const moreToggle = byId('studyOSMoreToggle');
    const focusSlot = byId('uiMoreFocus');
    if (!nav || !more || !focusSlot) return;

    const closeMore = () => {
      more.classList.remove('open');
      more.setAttribute('aria-hidden', 'true');
      backdrop?.classList.remove('open');
      backdrop?.setAttribute('aria-hidden', 'true');
      moreToggle?.setAttribute('aria-expanded', 'false');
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

      // The old UI v1 placeholder is no longer needed once the actual control exists.
      focusSlot.querySelector('.ui-settings-note')?.remove();
      if (musicButton.parentElement !== focusSlot) focusSlot.appendChild(musicButton);
      musicButton.classList.add('ui-more-music');
      musicButton.title = 'موسیقی تمرکز';
      musicButton.setAttribute('aria-label', 'بازکردن موسیقی تمرکز');
      musicButton.setAttribute('aria-controls', 'v93MusicOverlay');
      musicButton.setAttribute('aria-haspopup', 'dialog');
      musicButton.querySelector('.rail-label')?.replaceChildren(document.createTextNode('موسیقی تمرکز'));

      if (musicButton.dataset.uiV4Bound !== '1') {
        musicButton.addEventListener('click', () => {
          // Let the original click handler reveal the media overlay first.
          window.setTimeout(closeMore, 0);
        });
        musicButton.dataset.uiV4Bound = '1';
      }
      return true;
    };

    if (integrateMusic()) return;

    // The legacy media module can mount after the responsive UI has initialized.
    // Observe only until its button appears, then disconnect to avoid permanent work.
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
