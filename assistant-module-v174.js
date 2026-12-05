/* Study OS v174 — bilingual, route-lazy Study Assistant workspace.
 * Conversation history, consent gates, file validation and network calls remain core-owned.
 */
(() => {
  'use strict';
  if (window.StudyOSAssistantModuleV174) return;

  const getService = () => window.StudyOSStudyServicesV161?.assistant || null;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const isFa = () => (document.documentElement.lang || 'fa').toLowerCase().startsWith('fa');
  const tr = (fa, en) => isFa() ? fa : en;
  const fa = value => window.StudyOSV93?.fa?.(value) ?? String(value);
  let activeFile = null;
  let identifiersRemovedForActiveFile = false;
  let draftMessage = '';
  let renderGeneration = 0;

  function isCurrentRoute() {
    const current = window.StudyOSAppShellV148?.getCurrentModule?.();
    return !current || current.id === 'study-assistant';
  }

  function renderMessages(history) {
    return history.map(message => `
      <article class="a174-message ${message.role === 'user' ? 'user' : 'assistant'}">
        <div class="a174-message-meta"><b>${message.role === 'user' ? tr('تو', 'You') : 'Study OS'}</b><time>${esc(message.time || '')}</time></div>
        <div class="a174-message-body">${esc(message.text).replace(/\n/g, '<br>')}</div>
        ${message.filename ? `<span class="a174-file-chip">${tr('پیوست', 'Attachment')}: ${esc(message.filename)}</span>` : ''}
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
    const generation = ++renderGeneration;
    const fileName = activeFile
      ? `${esc(activeFile.name)} · ${fa(Math.ceil(Number(activeFile.size) / 1024))} ${tr('کیلوبایت', 'KB')}`
      : tr('فایلی انتخاب نشده', 'No file selected');

    panel.innerHTML = `
      <section class="a174-assistant" data-generation="${generation}">
        <header class="a174-hero">
          <div class="a174-hero-copy">
            <span class="a174-eyebrow">STUDY OS · LEARNING COMPANION</span>
            <h1>${tr('دستیار مطالعه', 'Study Assistant')}</h1>
            <p>${tr('برای فهم بهتر مفاهیم، بررسی روش مطالعه و تحلیل داده‌های آزمون.', 'A focused space for understanding concepts, improving study methods and analyzing your exam data.')}</p>
          </div>
          <button class="a174-button quiet" id="a174Clear" type="button" ${history.length ? '' : 'disabled'}>${tr('پاک‌کردن تاریخچه', 'Clear history')}</button>
        </header>

        <section class="a174-privacy" aria-label="${tr('اطلاعیهٔ حریم خصوصی', 'Privacy notice')}">
          <span class="a174-privacy-mark" aria-hidden="true">盾</span>
          <div>
            <b>${tr('حریم خصوصی و دسترسی', 'Privacy and access')}</b>
            <p>${tr('تاریخچه فقط روی همین دستگاه نگهداری می‌شود. متن و فایل انتخابی برای پردازش به سرویس متصل ارسال می‌شوند. استفاده از سرویس به تأیید سرپرست و مجوز واقعی سمت سرور نیاز دارد؛ تیک‌های این صفحه جایگزین مجوز سرور نیستند.', 'Conversation history stays on this device. Your message and any selected file are sent to the configured service for processing. Use requires guardian consent and server-side authorization; the checkboxes here do not grant server permission.')}</p>
          </div>
        </section>

        <div class="a174-layout">
          <section class="a174-chat-card" aria-label="${tr('گفت‌وگو', 'Conversation')}">
            <div class="a174-section-head">
              <div><span>${tr('فضای گفت‌وگو', 'CONVERSATION')}</span><h2>${tr('پرسشت را مطرح کن', 'Start with a question')}</h2></div>
              <small>${fa(status.historyCount)} ${tr('پیام ذخیره‌شده', 'saved messages')}</small>
            </div>
            <div class="a174-history" id="a174History" aria-live="polite" aria-relevant="additions text">
              ${messages || `<div class="a174-empty"><span aria-hidden="true">✧</span><b>${tr('هنوز گفت‌وگویی شروع نشده', 'No conversation yet')}</b><p>${tr('از یک سؤال درسی یا مسئله‌ای دربارهٔ روش مطالعه شروع کن.', 'Start with a question about a subject or your study approach.')}</p></div>`}
            </div>
            <div class="a174-compose">
              <label class="a174-input-label" for="a174Input">${tr('پیام', 'Message')}</label>
              <textarea id="a174Input" rows="4" maxlength="12000" placeholder="${tr('سؤالت را اینجا بنویس…', 'Write your question here…')}">${esc(draftMessage)}</textarea>
              <div class="a174-compose-footer">
                <small>${tr('برای ارسال سریع‌تر از Ctrl + Enter استفاده کن.', 'Use Ctrl + Enter to send.')}</small>
                <button class="a174-button primary" id="a174Send" type="button" ${status.busy ? 'disabled' : ''}>${status.busy ? tr('در حال ارسال…', 'Sending…') : tr('ارسال پیام', 'Send message')}</button>
              </div>
            </div>
          </section>

          <aside class="a174-tools">
            <section class="a174-tool-card">
              <div class="a174-section-head compact"><div><span>${tr('ابزار تحلیلی', 'ANALYSIS TOOL')}</span><h2>${tr('تحلیل عملکرد', 'Performance analysis')}</h2></div></div>
              <p>${tr('خلاصهٔ داده‌های ثبت‌شدهٔ آزمون را به گفت‌وگو اضافه کن تا دربارهٔ نقاط قوت و بخش‌های نیازمند تمرین سؤال بپرسی.', 'Add a summary of recorded exam data to ask about strengths and areas that need practice.')}</p>
              <button class="a174-button quiet full" id="a174Analyze" type="button">${tr('افزودن خلاصهٔ آزمون‌ها', 'Add exam summary')}</button>
            </section>
            <section class="a174-tool-card">
              <div class="a174-section-head compact"><div><span>${tr('فایل پیوست', 'FILE ATTACHMENT')}</span><h2>${tr('گزارش یا کارنامه', 'Report or results')}</h2></div></div>
              <p>${tr('PDF، TXT، CSV، XLSX یا JSON؛ حداکثر ۴٫۵ مگابایت.', 'PDF, TXT, CSV, XLSX or JSON; up to 4.5 MB.')}</p>
              <label class="a174-button quiet full" for="a174File">${tr('انتخاب فایل', 'Choose file')}</label>
              <input id="a174File" type="file" accept=".pdf,.txt,.csv,.xlsx,.json" hidden>
              <div class="a174-file-name" id="a174FileName">${fileName}</div>
            </section>
          </aside>
        </div>

        <section class="a174-consent-card">
          <label class="a174-consent"><input id="a174Consent" type="checkbox"><span><b>${tr('رضایت پردازش داده', 'Data processing consent')}</b><small>${tr('می‌دانم متن پیام، حداکثر ۱۲ پیام اخیر، خلاصهٔ آزمون‌های ثبت‌شده در Study OS و فایل پیوست برای پردازش به API هوش مصنوعی ارسال می‌شوند. تاریخچه روی همین دستگاه می‌ماند و درخواست با store:false فرستاده می‌شود؛ بااین‌حال ثبت‌های پایش سوءاستفاده ممکن است طبق تنظیم پیش‌فرض تا ۳۰ روز نگهداری شوند. داده‌های API به‌طور پیش‌فرض برای آموزش مدل استفاده نمی‌شوند، مگر سازمان صریحاً موافقت کرده باشد.', 'I understand that my message, up to 12 recent messages, the Study OS exam summary and any attached file are sent to the AI API for processing. History stays on this device and the request uses store:false; however, abuse-monitoring logs may be retained for up to 30 days by default. API data is not used for model training by default unless the organization explicitly opts in.')} <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noopener noreferrer">${tr('جزئیات سیاست نگهداری داده','Data retention policy details')}</a>.</small></span></label>
          <label class="a174-consent"><input id="a174Guardian" type="checkbox"><span><b>${tr('تأیید سرپرست قانونی', 'Guardian approval')}</b><small>${tr('سرپرست قانونی پس از بررسی حریم خصوصی و هزینهٔ احتمالی API با استفاده موافقت کرده است. حساب همچنان باید از سمت سرور مجاز باشد.', 'My legal guardian has reviewed the privacy information and possible API costs and agrees to this use. The account must still be authorized by the server.')}</small></span></label>
          <label class="a174-consent" id="a174RedactionWrap" ${activeFile ? '' : 'hidden'}><input id="a174Redaction" type="checkbox" ${identifiersRemovedForActiveFile ? 'checked' : ''}><span><b>${tr('حذف اطلاعات شناسایی فایل', 'Remove identifying information')}</b><small>${tr('نام، نام پدر، شماره تماس، شناسهٔ دانش‌آموزی، بارکد و هر اطلاعات شناسایی را پیش از ارسال، از خود فایل حذف کرده‌ام. سامانه این کار را خودکار انجام نمی‌دهد.', 'I removed names, parent names, phone numbers, student IDs, barcodes and other identifying details from the file before sending. The system does not do this automatically.')}</small></span></label>
          <p class="a174-footnote">${tr('هزینهٔ API مستقل از اشتراک ChatGPT است. کلید محرمانهٔ سرویس در مرورگر نگهداری نمی‌شود.', 'API costs are separate from a ChatGPT subscription. The service secret key is never stored in the browser.')}</p>
        </section>
      </section>`;

    $('a174Input').oninput = event => { draftMessage = event.target.value; };
    $('a174Input').onkeydown = event => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); send(); }
    };
    $('a174File').onchange = event => {
      activeFile = event.target.files?.[0] || null;
      identifiersRemovedForActiveFile = false;
      $('a174RedactionWrap').hidden = !activeFile;
      $('a174Redaction').checked = false;
      $('a174FileName').textContent = activeFile
        ? `${activeFile.name} · ${fa(Math.ceil(Number(activeFile.size) / 1024))} ${tr('کیلوبایت', 'KB')}`
        : tr('فایلی انتخاب نشده', 'No file selected');
    };
    $('a174Redaction').onchange = event => { identifiersRemovedForActiveFile = event.target.checked === true; };
    $('a174Clear').onclick = () => {
      if (!confirm(tr('تاریخچهٔ گفت‌وگوی محلی پاک شود؟', 'Clear the local conversation history?'))) return;
      const result = service.clearHistory();
      activeFile = null; identifiersRemovedForActiveFile = false; draftMessage = '';
      if (!result.ok) alert(tr('پاک‌کردن تاریخچه در این دستگاه انجام نشد.', 'The history could not be cleared on this device.'));
      render();
    };
    $('a174Analyze').onclick = () => {
      const prefix = tr('لطفاً این خلاصهٔ عملکرد آزمون را دقیق تحلیل کن. نقاط قوت، بخش‌های نیازمند تمرین و پیشنهادهای عملی را جداگانه بیان کن. درصد محاسباتی را از تراز رسمی جدا نگه دار و تراز را حدس نزن.', 'Please analyze this exam-performance summary carefully. Separate strengths, areas needing practice and practical suggestions. Keep calculated percentages distinct from official standardized scores; do not guess an official score.');
      draftMessage = `${prefix}\n\n${service.getPerformanceSummary()}`;
      $('a174Input').value = draftMessage;
      $('a174Input').focus();
    };
    $('a174Send').onclick = send;
    const historyPanel = $('a174History');
    if (historyPanel) historyPanel.scrollTop = historyPanel.scrollHeight;
    return true;
  }

  function messageFor(code) {
    const messages = {
      'message-required': tr('پیام یا فایل پیوست کن.', 'Write a message or attach a file.'),
      'consent-required': tr('برای پردازش پیام، رضایت آگاهانه را علامت بزن.', 'Please provide informed consent before processing.'),
      'guardian-required': tr('ابتدا باید سرپرست قانونی پس از بررسی هزینه و حریم خصوصی موافقت کند.', 'A legal guardian must first review the costs and privacy information.'),
      'redaction-required': tr('پیش از ارسال فایل، اطلاعات شناسایی را حذف و سپس تأیید کن.', 'Remove identifying information from the file before confirming.'),
      'unsupported-file': tr('این نوع فایل پشتیبانی نمی‌شود.', 'This file type is not supported.'),
      'file-type-mismatch': tr('نوع فایل با پسوند آن مطابقت ندارد.', 'The file type does not match its extension.'),
      'file-too-large': tr('حجم فایل باید حداکثر ۴٫۵ مگابایت باشد.', 'The file must be 4.5 MB or smaller.'),
      'authentication-required': tr('برای اتصال امن، ابتدا وارد حساب ابری Study OS شو.', 'Sign in to your Study OS cloud account to use the secure connection.'),
      'invalid-endpoint': tr('نشانی امن سرویس دستیار معتبر نیست.', 'The secure assistant endpoint is invalid.'),
      'message-too-long': tr('متن پیام از حداکثر مجاز بیشتر است.', 'The message exceeds the allowed length.'),
      'storage-unavailable': tr('حافظهٔ محلی مرورگر در دسترس نیست.', 'Local browser storage is unavailable.'),
      'cancelled': tr('درخواست لغو شد.', 'The request was cancelled.')
    };
    return messages[code] || tr('ارسال انجام نشد. ورودی و اتصال را بررسی کن.', 'The message could not be sent. Check the input and connection.');
  }

  async function send() {
    const service = getService();
    if (!service || service.getStatus().busy) return;
    const input = $('a174Input');
    const consent = $('a174Consent')?.checked === true;
    const guardianApproval = $('a174Guardian')?.checked === true;
    const identifiersRemoved = activeFile ? $('a174Redaction')?.checked === true : false;
    identifiersRemovedForActiveFile = identifiersRemoved;
    draftMessage = input?.value || '';
    const operation = service.sendMessage({ message: draftMessage, file: activeFile, consent, guardianApproval, identifiersRemoved });
    render();
    const result = await operation;
    if (result.ok) { activeFile = null; identifiersRemovedForActiveFile = false; draftMessage = ''; }
    if (!result.ok && result.code !== 'cancelled') alert(messageFor(result.code));
    if (isCurrentRoute()) render();
  }

  const module = Object.freeze({ version: 174, render, getService });
  window.StudyOSAssistantModuleV174 = module;
  window.StudyOSAssistantModuleV161 = module; // Existing v93 route bridge compatibility.
  document.addEventListener('studyos:language-changed', () => { if (isCurrentRoute()) render(); });
})();
