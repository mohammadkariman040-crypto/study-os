/* Study OS UI Quality Pass v3
 * Mobile navigation collision audit: move the important cloud control into More.
 * No study data, account credentials, sync payloads, or sync logic are changed.
 */
(() => {
  'use strict';
  if (window.__studyOsUiQualityV3) return;
  window.__studyOsUiQualityV3 = true;

  const $ = (id) => document.getElementById(id);

  function init() {
    const morePanel = $('studyOSMorePanel');
    if (!morePanel) return;

    let accountLabel = $('uiMoreAccountLabel');
    let accountSlot = $('uiMoreAccount');
    if (!accountLabel) {
      accountLabel = document.createElement('div');
      accountLabel.id = 'uiMoreAccountLabel';
      accountLabel.className = 'more-group-label';
      accountLabel.textContent = 'حساب و همگام‌سازی';
      morePanel.appendChild(accountLabel);
    }
    if (!accountSlot) {
      accountSlot = document.createElement('div');
      accountSlot.id = 'uiMoreAccount';
      morePanel.appendChild(accountSlot);
    }

    const pill = $('sosCloudPill');
    const cloudPanel = $('sosCloudPanel');
    if (pill && pill.parentElement !== accountSlot) {
      pill.setAttribute('aria-label', pill.getAttribute('aria-label') || 'وضع همگام‌سازی');
      pill.title = 'وضع حساب و همگام‌سازی';
      if (!pill.querySelector('.ui-cloud-more-label')) {
        const label = document.createElement('span');
        label.className = 'ui-cloud-more-label';
        label.textContent = 'حساب و همگام‌سازی';
        pill.appendChild(label);
      }
      accountSlot.appendChild(pill);
      pill.addEventListener('click', () => {
        window.setTimeout(() => {
          if (cloudPanel && !cloudPanel.hidden && morePanel.classList.contains('open')) {
            cloudPanel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        }, 60);
      });
    }
    if (cloudPanel && cloudPanel.parentElement !== accountSlot) {
      accountSlot.appendChild(cloudPanel);
    }
    $('sosCloudClose')?.addEventListener('click', () => {
      window.setTimeout(() => pill?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
    });

    const closeCloudPanel = () => {
      if (cloudPanel) cloudPanel.hidden = true;
      if (pill) pill.setAttribute('aria-expanded', 'false');
    };

    // Closing More must not leave an invisible cloud dialog open in the next visit.
    $('studyOSMoreToggle')?.addEventListener('click', () => {
      if (!morePanel.classList.contains('open')) closeCloudPanel();
    });
    $('studyOSMoreBackdrop')?.addEventListener('click', closeCloudPanel);
    morePanel.querySelectorAll('button[data-more-tab]').forEach((button) => {
      button.addEventListener('click', closeCloudPanel);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeCloudPanel();
    });

    morePanel.dataset.cloudControlLocation = 'account';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.setTimeout(init, 0), { once: true });
  } else {
    window.setTimeout(init, 0);
  }
})();
