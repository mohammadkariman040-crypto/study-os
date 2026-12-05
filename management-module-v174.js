/* Study OS v174 — Management route adapter. All permissions remain server-enforced. */
(() => {
  'use strict';
  if (window.StudyOSManagementModuleV174) return;
  const $ = id => document.getElementById(id);
  const isFa = () => (document.documentElement.lang || 'fa').toLowerCase().startsWith('fa');
  const tr = (fa, en) => isFa() ? fa : en;
  function render() {
    const panel = $('sPanel');
    if (!panel) return false;
    panel.innerHTML = `
      <section class="s174-page" data-service="management">
        <header class="s174-hero"><div><span class="s174-eyebrow">STUDY OS · ACCOUNT GOVERNANCE</span><h1>${tr('مدیریت سامانه', 'System Management')}</h1><p>${tr('مدیریت درخواست‌های عضویت، حساب‌های تأییدشده، سطح دسترسی و دستگاه‌ها از پنل مدیریتی سرویس موجود انجام می‌شود.', 'Review membership requests, approved accounts, access roles and devices through the existing management service.')}</p></div></header>
        <div class="s174-grid">
          <section class="s174-panel"><h2>${tr('کنسول مدیریت', 'Management console')}</h2><p>${tr('کنسول موجود پس از بررسی حساب و نقش کاربر باز می‌شود. فقط مدیر اصلی تأییدشده می‌تواند درخواست عضویت و دسترسی دستگاه‌ها را مدیریت کند؛ برخی امکانات مشاهدهٔ اشتراک برای مدیر مجاز فعال می‌شود.', 'The existing console opens after the account and role are checked. Only the approved primary administrator can manage account approvals and device access; limited shared-data viewing may be available to an approved manager.')}
          <div class="s174-feature-list"><div class="s174-feature">● <span>${tr('تأیید یا رد درخواست حساب از مسیر امن سرور.', 'Approve or reject account requests through server-side checks.')}</span></div><div class="s174-feature">● <span>${tr('تعلیق و بازیابی حساب بدون پاک‌کردن دادهٔ آموزشی.', 'Suspend or restore accounts without deleting educational data.')}</span></div><div class="s174-feature">● <span>${tr('بررسی و لغو دسترسی دستگاه‌ها طبق نقش مجاز.', 'Review and revoke device access according to the caller role.')}</span></div></div>
          <button class="s174-button primary full" id="s174OpenManagement" type="button">${tr('بازکردن کنسول مدیریت', 'Open management console')}</button><div class="s174-status" id="s174ManagementStatus" role="status"></div></section>
          <section class="s174-panel"><h2>${tr('امنیت و مجوزها', 'Security & permissions')}</h2><p>${tr('این صفحه هیچ نقش یا مجوزی را ایجاد یا ارتقا نمی‌دهد. نقش مدیر از طریق ورودی مرورگر قابل تنظیم نیست و دسترسی نهایی روی Edge Function بررسی می‌شود.', 'This page cannot create or elevate any role. Administrator privileges cannot be assigned from browser input; final authorization is checked by the Edge Function.')}</p><div class="s174-note" style="margin-top:14px">${tr('اگر حساب مدیر اصلی در دسترس نیست، از مسیر رسمی بازیابی حساب استفاده کن؛ تغییر مستقیم داده یا نقش در مرورگر پشتیبانی نمی‌شود.', 'If the primary administrator account is unavailable, use the official account recovery process. Direct browser-side role changes are not supported.')}</div></section>
        </div>
      </section>`;
    $('s174OpenManagement').onclick = () => {
      const result = window.StudyOSCloudV108?.openAdminConsole?.() === true;
      const status = $('s174ManagementStatus');
      status.textContent = result ? tr('درخواست بازکردن کنسول به سرویس مدیریت ارجاع شد؛ نمایش امکانات به مجوز حساب بستگی دارد.', 'The request was forwarded to the management service; available controls depend on account permissions.') : tr('سرویس مدیریت در دسترس نیست؛ ابتدا فضای ابری را راه‌اندازی کن.', 'The management service is unavailable. Configure Cloud Space first.');
      status.classList.toggle('error', !result);
    };
    return true;
  }
  window.StudyOSManagementModuleV174 = Object.freeze({ version: 174, render });
})();
