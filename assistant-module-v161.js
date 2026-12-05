/* Study OS v161 — route-lazy Study Assistant presentation.
 * History, consent gates, file validation and network calls belong to the core service.
 */
(() => {
  'use strict';
  if (window.StudyOSAssistantModuleV161) return;

  const getService = () => window.StudyOSStudyServicesV161?.assistant || null;
  const $ = id => document.getElementById(id);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const fa = value => window.StudyOSV93?.fa?.(value) ?? String(value);
  let activeFile = null;
  let identifiersRemovedForActiveFile = false;
  let draftMessage = '';

  function isCurrentRoute() {
    const shell = window.StudyOSAppShellV148;
    const current = shell?.getCurrentModule?.();
    return !current || current.id === 'study-assistant';
  }

  function renderMessages(history) {
    return history.map(message => `
      <article class="v93-chat-message ${message.role === 'user' ? 'user' : 'assistant'}">
        <small>${message.role === 'user' ? 'تو' : 'Study OS AI'} · ${safe(message.time || '')}</small>
        <div>${safe(message.text).replace(/\n/g, '<br>')}</div>
        ${message.filename ? `<span class="v93-file-chip">پیوست: ${safe(message.filename)}</span>` : ''}
      </article>`).join('');
  }

  function render() {
    if (!isCurrentRoute()) return false;
    const panel = $('sPanel');
    const service = getService();
    if (!panel || !service) return false;
    const history = service.getHistorySnapshot();
    const status = service.getStatus();
    const messages = renderMessages(history);

    panel.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">PRIVATE STUDY ASSISTANT</span>
          <h2>دستیار هوشمند Study OS</h2>
          <p>گفت‌وگوی مستقل این برنامه؛ تاریخچه روی همین دستگاه نگهداری می‌شود.</p>
        </div>
        <div class="quick-row"><button class="os-btn subtle" id="v93AiClear">پاک‌کردن گفت‌وگو</button></div>
      </div>
      <section class="os-card v93-ai-notice">
        <b>اتصال امن، نیازمند راه‌اندازی سمت سرور</b>
        <p>کلید محرمانهٔ سرویس در مرورگر قرار نمی‌گیرد. استفاده فقط برای حسابی فعال می‌شود که پس از موافقت سرپرست قانونی، از سمت سرور نیز در فهرست مجاز قرار گرفته باشد. ارسال کارنامه فقط پس از حذف دستی اطلاعات شناسایی و تأیید جداگانهٔ آن انجام می‌شود.</p>
      </section>
      <section class="os-card">
        <div class="v93-chat-history" id="v93AiHistory" aria-live="polite" aria-label="تاریخچهٔ گفت‌وگو">
          ${messages || '<div class="empty-state">گفت‌وگو هنوز شروع نشده است. می‌توانی دربارهٔ تحلیل آزمون، برنامه‌ریزی یا یک مبحث درسی سؤال کنی.</div>'}
        </div>
        <div class="v93-ai-attach">
          <label class="os-btn subtle" for="v93AiFile">افزودن فایل کارنامه / گزارش</label>
          <input id="v93AiFile" type="file" accept=".pdf,.txt,.csv,.xlsx,.json" hidden>
          <span id="v93AiFileName">${activeFile ? `${safe(activeFile.name)} · ${fa(Math.ceil(Number(activeFile.size) / 1024))} کیلوبایت` : 'فایلی انتخاب نشده'}</span>
          <button class="os-btn subtle" id="v93AiAnalyze">تحلیل عملکرد آزمون‌ها</button>
        </div>
        <label class="v93-consent">
          <input id="v93AiConsent" type="checkbox">
          می‌دانم متن پیام، حداکثر ۱۲ پیام اخیر و خلاصهٔ آزمون‌های ثبت‌شده در Study OS برای پردازش به API هوش مصنوعی ارسال می‌شوند؛ فایل انتخابی نیز در صورت پیوست ارسال می‌شود. تاریخچه روی همین دستگاه می‌ماند. درخواست با store:false می‌رود، اما ثبت‌های پایش سوءاستفاده ممکن است طبق تنظیم پیش‌فرض تا ۳۰ روز نگهداری شوند؛ داده‌های API به‌طور پیش‌فرض برای آموزش مدل استفاده نمی‌شوند مگر سازمان صریحاً موافقت کرده باشد. <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noopener noreferrer">جزئیات سیاست نگهداری داده</a>.
        </label>
        <label class="v93-consent">
          <input id="v93AiGuardianConsent" type="checkbox">
          سرپرست قانونی من پس از بررسی حریم خصوصی و هزینهٔ احتمالی API، با استفاده از این سرویس موافقت کرده است. علاوه بر این تأیید، حساب باید از سمت سرور نیز در فهرست مجاز قرار گرفته باشد.
        </label>
        <label class="v93-consent" id="v93AiRedactionWrap" style="display:${activeFile ? 'flex' : 'none'}">
          <input id="v93AiIdentifiersRemoved" type="checkbox" ${identifiersRemovedForActiveFile ? 'checked' : ''}>
          پیش از انتخاب و ارسال این فایل، نام، نام پدر، شماره تماس، شناسهٔ دانش‌آموزی، بارکد و هر اطلاعات شناسایی را از خود فایل حذف کرده‌ام. سامانه این اطلاعات را به‌طور خودکار از PDF پاک نمی‌کند.
        </label>
        <div class="v93-ai-compose">
          <textarea id="v93AiInput" rows="3" maxlength="12000" placeholder="پیامت را بنویس…">${safe(draftMessage)}</textarea>
          <button class="os-btn primary" id="v93AiSend" ${status.busy ? 'disabled' : ''}>${status.busy ? 'در حال ارسال…' : 'ارسال'}</button>
        </div>
        <div class="v93-muted-note">برای فایل‌های حساس، نام، شماره تماس یا شناسه‌های شخصی را پیش از ارسال حذف کن. هزینهٔ API جدا از اشتراک ChatGPT محاسبه می‌شود؛ فعال‌سازی پرداخت باید با نظارت سرپرست انجام شود.</div>
      </section>`;

    $('v93AiInput').oninput = event => { draftMessage = event.target.value; };

    $('v93AiFile').onchange = event => {
      const file = event.target.files?.[0] || null;
      activeFile = file;
      identifiersRemovedForActiveFile = false;
      $('v93AiRedactionWrap').style.display = file ? 'flex' : 'none';
      $('v93AiIdentifiersRemoved').checked = false;
      $('v93AiFileName').textContent = file ? `${file.name} · ${fa(Math.ceil(file.size / 1024))} کیلوبایت` : 'فایلی انتخاب نشده';
    };
    $('v93AiIdentifiersRemoved').onchange = event => { identifiersRemovedForActiveFile = event.target.checked === true; };

    $('v93AiClear').onclick = () => {
      if (!confirm('تاریخچهٔ گفت‌وگوی محلی پاک شود؟')) return;
      const result = service.clearHistory();
      activeFile = null;
      identifiersRemovedForActiveFile = false;
      draftMessage = '';
      if (!result.ok) alert('پاک‌کردن تاریخچه در حافظهٔ این دستگاه انجام نشد.');
      render();
    };

    $('v93AiAnalyze').onclick = () => {
      $('v93AiInput').value = 'لطفاً این گزارش عملکرد را مثل یک مشاور آموزشی دقیق تحلیل کن. تحلیل را به تفکیک هر درس و سپس کلی ارائه بده. نقاط قوت، ضعف، روند و پیشنهادهای عملی را جدا کن. درصد و تراز رسمی را از هم تفکیک کن و تراز را از روی درصد حدس نزن. نسبت غلط به درست را هم محاسبه کن.\n\n' + service.getPerformanceSummary();
      $('v93AiInput').focus();
    };

    $('v93AiSend').onclick = send;
    const historyPanel = $('v93AiHistory');
    if (historyPanel) historyPanel.scrollTop = historyPanel.scrollHeight;
    return true;
  }

  async function send() {
    const service = getService();
    if (!service || service.getStatus().busy) return;
    const input = $('v93AiInput');
    const consent = $('v93AiConsent')?.checked === true;
    const guardianApproval = $('v93AiGuardianConsent')?.checked === true;
    const identifiersRemoved = activeFile ? $('v93AiIdentifiersRemoved')?.checked === true : false;
    identifiersRemovedForActiveFile = identifiersRemoved;
    draftMessage = input?.value || '';
    const operation = service.sendMessage({
      message: draftMessage, file: activeFile, consent, guardianApproval, identifiersRemoved
    });
    render();
    const result = await operation;
    if (result.ok) { activeFile = null; draftMessage = ''; }
    const messages = {
      'message-required': 'پیام یا فایل پیوست کن.',
      'consent-required': 'برای پردازش پیام در سرویس هوش مصنوعی، رضایت آگاهانه را علامت بزن.',
      'guardian-required': 'ابتدا باید سرپرست قانونی پس از بررسی هزینه و حریم خصوصی موافقت کند.',
      'redaction-required': 'پیش از ارسال فایل، اطلاعات شناسایی را از خود فایل حذف کن و سپس تأیید کن.',
      'unsupported-file': 'این نوع فایل پشتیبانی نمی‌شود.',
      'file-type-mismatch': 'نوع فایل با پسوند آن مطابقت ندارد.',
      'file-too-large': 'حجم فایل باید حداکثر ۴٫۵ مگابایت باشد.',
      'authentication-required': 'ابتدا وارد حساب ابری Study OS شو تا اتصال امن به Edge Function ممکن باشد.',
      'invalid-endpoint': 'نشانی امن سرویس دستیار معتبر نیست.',
      'message-too-long': 'متن پیام از حداکثر مجاز بیشتر است.',
      'storage-unavailable': 'حافظهٔ محلی مرورگر در دسترس نیست.'
    };
    if (!result.ok && messages[result.code]) alert(messages[result.code]);
    if (isCurrentRoute()) render();
  }

  window.StudyOSAssistantModuleV161 = Object.freeze({ version: 161, render, getService });
})();
