/* Study OS v173 — Calendar day selection and Planning handoff.
 * Data ownership, validation, persistence, seed and reminders remain in the shared core/v93 services.
 */
(() => {
  "use strict";
  if (window.StudyOSCalendarModuleV173) return;

  const services = window.StudyOSStudyServicesV167 || window.StudyOSStudyServicesV166 || window.StudyOSStudyServicesV160 || window.StudyOSStudyServicesV156;
  const legacy = services?.compat?.legacy || window.StudyOSV93;
  const calendar = services?.calendar;
  const $ = id => document.getElementById(id);
  const safe = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const fa = value => legacy?.fa ? legacy.fa(value) : String(value);
  const months = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
  const weekdays = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
  const sourceMeta = {
    kanoon: { label: "کانون قلم‌چی" },
    maz: { label: "ماز" },
    arman: { label: "آرمان" },
    custom: { label: "شخصی" }
  };
  let selectedCalendarMonth = null;
  let selectedCalendarDay = null;

  function dateTools() {
    const tools = calendar?.getDateTools?.();
    if (!tools || typeof tools.jalaliParts !== "function" || typeof tools.dateIsoFromJalali !== "function") {
      throw new Error("Calendar date helpers are not available.");
    }
    return tools;
  }
  function panel() { return $("sPanel"); }
  function renderError(message) {
    const target = panel();
    if (target) target.innerHTML = `<section class="os-card" role="alert">${safe(message)}</section>`;
  }
  function resultError(result, fallback) {
    const message = result?.code === "persistence-failed"
      ? "ذخیره‌سازی انجام نشد؛ تغییرات ثبت نشده‌اند. فضای ذخیره‌سازی را بررسی کن."
      : result?.code === "date-tools-unavailable"
        ? "ابزار تبدیل تاریخ تقویم هنوز آماده نیست. صفحه را تازه‌سازی کن."
        : fallback;
    window.alert?.(message);
  }
  function classForDay(iso, classes, tools) {
    const weekday = tools.weekdayFromISO(iso);
    return classes.filter(item => item.active !== false && Number(item.weekday) === weekday);
  }
  function eventDate(event, tools) {
    const value = tools.parseJ(event.jalaliDate || "");
    return value ? tools.formatJalali(value) : event.date || "";
  }
  function render() {
    const target = panel();
    if (!target || !calendar) return;
    let tools;
    try { tools = dateTools(); }
    catch { renderError("ابزارهای تقویم آماده نیستند. یک بار صفحه را تازه‌سازی کن."); return; }

    const eventsAll = calendar.getEvents();
    const classesAll = calendar.getRecurringClasses();
    const current = selectedCalendarMonth || tools.jalaliParts(new Date());
    selectedCalendarMonth = current;
    const dayCount = tools.daysInJalaliMonth(current.y, current.m);
    const firstISO = tools.dateIsoFromJalali({ y: current.y, m: current.m, d: 1 });
    const offset = tools.weekdayFromISO(firstISO);
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push('<div class="v93-cal-empty"></div>');

    const todayParts = tools.jalaliParts(new Date());
    const todayKey = tools.jalaliKey(todayParts);
    const parsedSelection = selectedCalendarDay ? tools.parseJ(selectedCalendarDay) : null;
    if (!parsedSelection || parsedSelection.y !== current.y || parsedSelection.m !== current.m) {
      selectedCalendarDay = current.y === todayParts.y && current.m === todayParts.m ? todayKey : tools.jalaliKey({ y: current.y, m: current.m, d: 1 });
    }
    for (let day = 1; day <= dayCount; day++) {
      const date = { y: current.y, m: current.m, d: day };
      const key = tools.jalaliKey(date);
      const iso = tools.dateIsoFromJalali(date);
      const dayEvents = eventsAll.filter(item => item.jalaliDate === key);
      const dayClasses = classForDay(iso, classesAll, tools);
      const types = [...new Set([...dayEvents.map(item => item.source), ...(dayClasses.length ? ["class"] : [])])];
      cells.push(`<button type="button" class="v93-cal-day ${selectedCalendarDay === key ? "selected" : ""} ${todayKey === key ? "today" : ""}" data-calendar-day="${safe(key)}"><b>${fa(day)}</b><span>${types.map(type => `<i class="v93-dot v93-dot-${safe(type)}"></i>`).join("")}</span></button>`);
    }

    const selectedKey = selectedCalendarDay || `${current.y}-${String(current.m).padStart(2, "0")}-01`;
    const selected = tools.parseJ(selectedKey) || { y: current.y, m: current.m, d: 1 };
    const selectedISO = tools.dateIsoFromJalali(selected);
    const events = eventsAll.filter(item => item.jalaliDate === tools.jalaliKey(selected))
      .sort((a, b) => String(a.source).localeCompare(String(b.source)));
    const classes = classForDay(selectedISO, classesAll, tools);

    const eventCard = event => {
      const source = sourceMeta[event.source]?.label || "شخصی";
      return `<article class="v93-cal-event"><div class="v93-cal-event-top"><div><span class="v93-source v93-source-${safe(event.source)}">${safe(source)}</span><h4>${safe(event.title)}</h4><small>${safe(eventDate(event, tools))}${event.endJalali ? ` تا ${safe(tools.formatJalali(event.endJalali))}` : ""}</small></div><button class="v93-icon-action" type="button" data-calendar-delete="${safe(event.id)}" title="حذف رویداد">×</button></div>${event.windowStart ? `<p>پنجرهٔ آزمون: ${safe(event.windowStart)} تا ${safe(event.windowEnd)} · پاسخنامه/کارنامه: ${safe(event.answerKeyAt)}</p>` : ""}${event.note ? `<p>${safe(event.note)}</p>` : ""}${event.budget ? `<details><summary>بودجه‌بندی / توضیحات</summary><p>${safe(event.budget)}</p></details>` : ""}<div class="v93-cal-event-foot"><span>یادآوری: ${event.reminderDays === 0 ? "همان روز" : `${fa(event.reminderDays ?? 1)} روز قبل`}</span><span>${event.kind === "review" ? "جمع‌بندی و مرور" : event.kind === "exam-window" ? "پنجرهٔ آزمون" : "آزمون"}</span></div><button type="button" class="v173-context-button" data-calendar-plan-day="${safe(selectedISO)}">برنامه‌ریزی برای این تاریخ</button></article>`;
    };
    const safeColor = value => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(value || "")) ? value : "#58b98e";

    target.innerHTML = `<div class="page-head"><div><span class="eyebrow">CALENDAR & EXAMS</span><h2>تقویم آزمون‌ها و کلاس‌ها</h2><p>تقویم شمسی · برنامه‌های کانون، ماز و آرمان به‌علاوهٔ کلاس‌های هفتگی</p></div><div class="quick-row"><button class="os-btn subtle" id="v93ReminderPermission">فعال‌سازی یادآوری</button><button class="os-btn primary" id="v93AddEvent">＋ رویداد شخصی</button></div></div>
      <section class="os-card v93-calendar-card"><div class="v93-month-head"><button class="os-btn subtle" id="v93PrevMonth">ماه قبل</button><strong>${months[current.m - 1]} ${fa(current.y)}</strong><button class="os-btn subtle" id="v93NextMonth">ماه بعد</button></div><div class="v93-calendar-grid v93-calendar-weekdays">${weekdays.map(day => `<b>${day}</b>`).join("")}</div><div class="v93-calendar-grid">${cells.join("")}</div><div class="v93-calendar-legend"><span><i class="v93-dot v93-dot-kanoon"></i>کانون</span><span><i class="v93-dot v93-dot-maz"></i>ماز</span><span><i class="v93-dot v93-dot-arman"></i>آرمان</span><span><i class="v93-dot v93-dot-class"></i>کلاس</span><span><i class="v93-dot v93-dot-custom"></i>شخصی</span></div></section>
      <div class="v93-calendar-lower"><section class="os-card"><div class="section-head"><h3>${tools.formatJalali(selected)} · رویدادها</h3><div class="v173-calendar-day-actions"><small>${fa(events.length + classes.length)} مورد</small><button type="button" class="v173-context-button" data-calendar-plan-day="${safe(selectedISO)}">برنامه‌ریزی این روز</button></div></div>${events.length ? events.map(eventCard).join("") : '<div class="empty-state">برای این روز رویدادی ثبت نشده.</div>'}${classes.map(item => `<article class="v93-cal-class" style="border-inline-start:4px solid ${safeColor(item.color)}"><b>${safe(item.title)}</b><span>${safe(item.time || "بدون ساعت")} · ${safe(item.subject || "کلاس")}</span><button type="button" class="v93-icon-action" data-class-delete="${safe(item.id)}" title="حذف کلاس هفتگی">×</button></article>`).join("")}</section><section class="os-card"><div class="section-head"><h3>کلاس هفتگی</h3><small>در همهٔ دستگاه‌ها همگام می‌شود</small></div><div class="v93-form-grid"><label>نام کلاس<input id="v93ClassTitle" placeholder="مثلاً کلاس زیست"></label><label>درس / توضیح<input id="v93ClassSubject" placeholder="مثلاً زیست‌شناسی"></label><label>روز هفته<select id="v93ClassDay">${weekdays.map((day, index) => `<option value="${index}">${day}</option>`).join("")}</select></label><label>ساعت (اختیاری)<input id="v93ClassTime" type="time"></label><label>رنگ<select id="v93ClassColor"><option value="#79b9ef">آبی</option><option value="#75cfa7">سبز</option><option value="#b2a0ed">بنفش</option><option value="#e7b46e">کهربایی</option><option value="#de8db4">صورتی</option></select></label><button class="os-btn primary" id="v93ClassSave">افزودن کلاس هفتگی</button></div><div class="v93-muted-note">یادآوری‌ها در زمان فعال بودن سایت بررسی می‌شوند. اعلان پس‌زمینه هنگام بسته‌بودن کامل مرورگر بدون راه‌اندازی سرویس اعلان سروری تضمین نمی‌شود.</div></section></div>
      <section class="os-card v93-calendar-custom"><div class="section-head"><h3>افزودن رویداد دلخواه</h3><small>برای آزمون‌های مدرسه، کلاس جبرانی یا موعد شخصی</small></div><div class="v93-form-grid"><label>عنوان<input id="v93EventTitle" placeholder="عنوان رویداد"></label><label>تاریخ<input id="v93EventDate" type="date" value="${selectedISO}"></label><label>یادآوری<select id="v93EventReminder"><option value="1">یک روز قبل</option><option value="0">همان روز</option><option value="2">دو روز قبل</option><option value="3">سه روز قبل</option></select></label><label class="v93-wide">توضیح یا بودجه‌بندی<textarea id="v93EventNote" rows="2" placeholder="توضیحات و مباحث"></textarea></label><button class="os-btn primary" id="v93EventSave">ذخیرهٔ رویداد</button></div></section>`;

    bindControls(current, selected, tools);
  }

  function bindControls(current, selected, tools) {
    $("v93PrevMonth").onclick = () => { selectedCalendarMonth = tools.shiftJalaliMonth(current.y, current.m, -1); selectedCalendarDay = tools.jalaliKey({ ...selectedCalendarMonth, d: 1 }); render(); };
    $("v93NextMonth").onclick = () => { selectedCalendarMonth = tools.shiftJalaliMonth(current.y, current.m, 1); selectedCalendarDay = tools.jalaliKey({ ...selectedCalendarMonth, d: 1 }); render(); };
    document.querySelectorAll("[data-calendar-day]").forEach(button => {
      button.onclick = () => { selectedCalendarDay = button.dataset.calendarDay; render(); };
    });
    document.querySelectorAll("[data-calendar-plan-day]").forEach(button => {
      button.onclick = () => {
        const date = button.dataset.calendarPlanDay;
        const result = services?.dates?.setSelectedDate?.(date);
        if (result === false || result?.ok === false) { window.alert?.("انتخاب تاریخ برای برنامه‌ریزی انجام نشد."); return; }
        const shell = window.StudyOSAppShellV148;
        if (shell?.navigate) shell.navigate("planning", { source: "calendar-plan-day" });
        else services?.navigation?.setTab?.("planner");
      };
    });
    $("v93ReminderPermission").onclick = async () => {
      if (!("Notification" in window)) { window.alert?.("این مرورگر اعلان را پشتیبانی نمی‌کند."); return; }
      const permission = await window.Notification.requestPermission();
      window.alert?.(permission === "granted" ? "یادآوری‌های تقویم فعال شدند." : "اجازهٔ اعلان داده نشد.");
    };
    $("v93AddEvent").onclick = () => { $("v93EventTitle")?.focus(); $("v93EventTitle")?.scrollIntoView({ behavior: "smooth", block: "center" }); };
    $("v93ClassSave").onclick = () => {
      const title = $("v93ClassTitle").value.trim();
      if (!title) { $("v93ClassTitle").focus(); window.alert?.("نام کلاس را وارد کن."); return; }
      const result = calendar.createClass({ title, subject: $("v93ClassSubject").value.trim(), weekday: Number($("v93ClassDay").value), time: $("v93ClassTime").value || "", color: $("v93ClassColor").value });
      if (!result.ok) { resultError(result, "کلاس ذخیره نشد. اطلاعات واردشده را بررسی کن."); return; }
      render();
    };
    $("v93EventSave").onclick = () => {
      const title = $("v93EventTitle").value.trim(), date = $("v93EventDate").value;
      if (!title || !date) { window.alert?.("عنوان و تاریخ رویداد را وارد کن."); return; }
      const result = calendar.createEvent({ title, date, note: $("v93EventNote").value.trim(), reminderDays: Number($("v93EventReminder").value) });
      if (!result.ok) { resultError(result, "رویداد ذخیره نشد. تاریخ و اطلاعات را بررسی کن."); return; }
      const created = result.value;
      selectedCalendarDay = created.jalaliDate;
      selectedCalendarMonth = tools.parseJ(created.jalaliDate);
      render();
    };
    document.querySelectorAll("[data-calendar-delete]").forEach(button => {
      button.onclick = () => {
        if (!window.confirm?.("این رویداد حذف شود؟")) return;
        const result = calendar.removeEvent(button.dataset.calendarDelete);
        if (!result.ok) { resultError(result, "حذف رویداد انجام نشد."); return; }
        render();
      };
    });
    document.querySelectorAll("[data-class-delete]").forEach(button => {
      button.onclick = () => {
        if (!window.confirm?.("این کلاس هفتگی حذف شود؟")) return;
        const result = calendar.removeClass(button.dataset.classDelete);
        if (!result.ok) { resultError(result, "حذف کلاس انجام نشد."); return; }
        render();
      };
    });
  }

  const module = Object.freeze({ version: "173.0.0", render, getState: () => ({ selectedCalendarMonth, selectedCalendarDay }), helpers: Object.freeze({ classForDay }) });
  window.StudyOSCalendarModuleV160 = module;
  window.StudyOSCalendarModuleV173 = module;
})();
