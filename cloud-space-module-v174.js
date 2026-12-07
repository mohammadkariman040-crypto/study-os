/* Study OS v174 — Cloud Space route adapter. Authentication and sync stay in cloud-sync.js. */
(() => {
  'use strict';
  if (window.StudyOSCloudSpaceModuleV174) return;
  const $ = id => document.getElementById(id);
  const isFa = () => (document.documentElement.lang || 'fa').toLowerCase().startsWith('fa');
  const tr = (fa, en) => isFa() ? fa : en;
  function render() {
    const panel = $('sPanel');
    if (!panel) return false;
    panel.innerHTML = `
      <section class="s174-page" data-service="cloud">
        <header class="s174-hero"><div><span class="s174-eyebrow">STUDY OS · CONNECTED WORKSPACE</span><h1>${tr('فضای ابری', 'Cloud Space')}</h1><p>${tr('اتصال حساب، همگام‌سازی داده‌های مجاز و مدیریت دستگاه‌های متصل از طریق سرویس ابری موجود انجام می‌شود.', 'Account connection, synchronization of approved data and connected-device management are provided by the existing cloud service.')}</p></div></header>
        <div class="s174-grid">
          <section class="s174-panel"><h2>${tr('حساب و همگام‌سازی', 'Account & sync')}</h2><p>${tr('ورود، درخواست ساخت حساب، همگام‌سازی دستی، خروج از حساب و مشاهدهٔ وضعیت دستگاه‌ها در پنل رسمی فضای ابری انجام می‌شود.', 'Sign-in, account requests, manual sync, sign-out and device status are handled in the official Cloud Space panel.')}
          <div class="s174-feature-list"><div class="s174-feature">● <span><b>${tr('همگام‌سازی کنترل‌شده', 'Controlled sync')}</b> — ${tr('فقط کلیدهای مجاز سرویس فعلی.', 'Only the data keys allowed by the current service.')}</span></div><div class="s174-feature">● <span><b>${tr('اتصال دستگاه‌ها', 'Device connections')}</b> — ${tr('بر اساس محدودیت‌ها و وضعیت حساب.', 'Subject to account status and device limits.')}</span></div><div class="s174-feature">● <span><b>${tr('حفظ دادهٔ محلی', 'Local data preservation')}</b> — ${tr('قطع اتصال ابری به‌معنای حذف خودکار سوابق همین دستگاه نیست.', 'Disconnecting cloud access does not automatically delete records on this device.')}</span></div></div>
          <button class="s174-button primary full" id="s174OpenCloud" type="button">${tr('بازکردن پنل فضای ابری', 'Open Cloud panel')}</button><div class="s174-status" id="s174CloudStatus" role="status"></div></section>
          <section class="s174-panel"><h2>${tr('پیش از اتصال', 'Before connecting')}</h2><p>${tr('از نشانی پروژه و کلید عمومی معتبر استفاده کن. کلید عمومی مجوز دسترسی مدیریتی نیست؛ دسترسی داده و حساب توسط سیاست‌های سرور تعیین می‌شود.', 'Use a valid project URL and public key. A public key does not grant administrative access; account and data permissions are enforced by server policies.')}</p><div class="s174-note" style="margin-top:14px">${tr('تاریخچهٔ دستیار مطالعه و ترجیحات موسیقی در این نسخه جزو داده‌های همگام‌شده نیستند.', 'Study Assistant history and music preferences are not part of cloud-synchronized data in this version.')}</div></section>
        </div>
      </section>`;
    $('s174OpenCloud').onclick = () => {
      const email = $('sosCloudEmail');
      const password = $('sosCloudPassword');
      const url = $('sosCloudUrl');
      const key = $('sosCloudKey');
      // Add explicit mobile keyboard hints after the existing Cloud service has mounted its form.
      if (url) {
        url.setAttribute('type', 'url');
        url.setAttribute('inputmode', 'url');
        url.setAttribute('enterkeyhint', 'next');
        url.setAttribute('autocapitalize', 'none');
        url.setAttribute('autocorrect', 'off');
        url.setAttribute('spellcheck', 'false');
      }
      if (key) {
        key.setAttribute('inputmode', 'text');
        key.setAttribute('enterkeyhint', 'next');
        key.setAttribute('autocapitalize', 'none');
        key.setAttribute('autocorrect', 'off');
        key.setAttribute('spellcheck', 'false');
      }
      if (email) {
        email.setAttribute('inputmode', 'email');
        email.setAttribute('enterkeyhint', 'next');
        email.setAttribute('autocomplete', 'email');
        email.setAttribute('autocapitalize', 'none');
        email.setAttribute('autocorrect', 'off');
        email.setAttribute('spellcheck', 'false');
      }
      if (password) {
        password.setAttribute('inputmode', 'text');
        password.setAttribute('enterkeyhint', 'go');
        password.setAttribute('autocomplete', 'current-password');
        password.setAttribute('autocapitalize', 'none');
        password.setAttribute('autocorrect', 'off');
        password.setAttribute('spellcheck', 'false');
      }
      const result = window.StudyOSCloudV108?.openCloudPanel?.() === true;
      if (result) {
        // Keep initial focus outside the fields; a real tap on either input opens the native keyboard.
        const workspace = $('sosCloudWorkspace');
        if (workspace) {
          workspace.setAttribute('tabindex', '-1');
          workspace.focus({ preventScroll: true });
        }
      }
      const status = $('s174CloudStatus');
      status.textContent = result ? tr('پنل فضای ابری باز شد.', 'Cloud Space panel opened.') : tr('پنل فضای ابری در دسترس نیست؛ صفحه را تازه‌سازی و دوباره امتحان کن.', 'Cloud Space is unavailable. Refresh and try again.');
      status.classList.toggle('error', !result);
    };
    return true;
  }
  window.StudyOSCloudSpaceModuleV174 = Object.freeze({ version: 174, render });
})();
