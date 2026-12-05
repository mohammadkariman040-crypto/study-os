/* Study OS v173 — Planning, recurring classes and real-session context.
 * Presentation and interaction live here; the shared core remains the sole owner
 * of Plan/Task data, persistence, Plan↔Task mirrors and timer integration.
 */
(() => {
  'use strict';
  if (window.StudyOSPlanningModuleV173) return;

  const VERSION = '157.0.0';
  const $ = id => document.getElementById(id);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
  // Keep the historical planner's western-digit presentation for compatibility.
  const fa = value => String(value);
  const minuteText = value => {
    const minutes = Math.max(0, Math.round(Number(value) || 0));
    return minutes >= 60 ? `${fa(Math.floor(minutes / 60))} ساعت${minutes % 60 ? ` و ${fa(minutes % 60)} دقیقه` : ''}` : `${fa(minutes)} دقیقه`;
  };
  const fmt = seconds => {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(total / 3600), minutes = Math.floor(total % 3600 / 60), secs = total % 60;
    const two = value => fa(value).padStart(2, '0');
    return hours ? `${fa(hours)}:${two(minutes)}:${two(secs)}` : `${two(minutes)}:${two(secs)}`;
  };
  const PLAN_KINDS = [
    ['study', 'مطالعه'], ['test', 'تست‌زنی'], ['review', 'مرور'],
    ['analysis', 'تحلیل آزمون'], ['language', 'زبان'], ['other', 'کار دیگر']
  ];
  const KIND_TITLES = { study:'مطالعه', test:'تست‌زنی', review:'مرور', analysis:'تحلیل آزمون', language:'زبان' };
  const state = { editingId: null, customOpen: false, visibleLimit: 80, dragId: null, lastDate: null };

  function services() {
    return window.StudyOSStudyServicesV167 || window.StudyOSStudyServicesV166 || window.StudyOSStudyServicesV156 || window.StudyOSStudyServicesV155 || window.StudyOSStudyServicesV151 || null;
  }
  function selectedDate(api) { return api?.state?.getSelectedDate?.() || api?.dates?.today?.(); }
  function weekStart(api, date) {
    const parsed = new Date(`${date}T12:00:00`);
    return api.dates.addDays(date, -((parsed.getDay() + 1) % 7));
  }
  function weekDates(api, date) {
    const first = weekStart(api, date);
    return Array.from({ length: 7 }, (_, index) => api.dates.addDays(first, index));
  }
  function classesForDate(api, date) {
    try {
      const weekday = api?.calendar?.getDateTools?.()?.weekdayFromISO?.(date);
      if (!Number.isInteger(weekday)) return [];
      return (api.calendar.getRecurringClasses?.() || []).filter(item => item && item.active !== false && Number(item.weekday) === weekday)
        .slice().sort((a, b) => String(a.time || "99:99").localeCompare(String(b.time || "99:99")));
    } catch { return []; }
  }
  function sessionsForDate(api, date) {
    try { return api?.sessions?.forDate?.(date) || []; } catch { return []; }
  }
  function timeOptions() {
    return Array.from({ length: 35 }, (_, index) => {
      const minutes = 360 + index * 30;
      return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    });
  }
  function dayName(date) {
    // weekStart() is Saturday-first, so this array must be Saturday-first too.
    const names = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const parsed = new Date(`${date}T12:00:00`);
    return names[(parsed.getDay() + 1) % 7];
  }
  function makeSubjectSelect(subjects, selected) {
    const list = Array.isArray(subjects) && subjects.length ? subjects : ['عمومی'];
    const value = list.includes(selected) ? selected : list[0];
    return `<select id="planSubject">${list.map(item => `<option value="${safe(item)}" ${item === value ? 'selected' : ''}>${safe(item)}</option>`).join('')}</select>`;
  }
  function commandError(result, message) {
    if (result?.ok) return false;
    const text = result?.code === 'persistence-failed'
      ? 'ذخیره‌سازی انجام نشد؛ اطلاعات قبلی حفظ شدند.'
      : (message || 'این تغییر انجام نشد. دوباره تلاش کن.');
    window.alert?.(text);
    return true;
  }
  function render() {
    const api = services();
    const panel = $('sPanel');
    if (!api || !panel || !api.plans || !api.dates) return false;

    const date = selectedDate(api);
    if (state.lastDate !== date) {
      state.visibleLimit = 80;
      state.lastDate = date;
    }
    const dates = weekDates(api, date);
    const start = dates[0], end = dates[6];
    const subjects = api.catalog?.getSubjects?.() || ['عمومی'];
    const preferredSubject = api.catalog?.getPlannerSubject?.();
    const defaultSubject = subjects.includes(preferredSubject) ? preferredSubject : (subjects[0] || 'عمومی');
    const allPlans = day => api.plans.forDate(day) || [];
    const selected = allPlans(date).slice().sort((a, b) => (Number(!!a.timeFlexible) - Number(!!b.timeFlexible)) || String(a.start || '23:59').localeCompare(String(b.start || '23:59')));
    const classes = classesForDate(api, date);
    const sessions = sessionsForDate(api, date);
    const actualSeconds = sessions.reduce((sum, session) => sum + Math.max(0, Number(session?.duration) || 0), 0);
    const visible = selected.slice(0, state.visibleLimit);
    const daysMarkup = dates.map(day => {
      const list = allPlans(day), done = list.filter(item => item.done).length;
      return `<button class="week-day ${day === date ? 'selected' : ''} ${day === api.dates.today() ? 'today' : ''}" data-pick-date="${day}" data-drop-date="${day}"><span class="day-name">${dayName(day)}</span><strong class="day-number">${api.dates.dateLabel(day).split(' ')[0]}</strong><span class="day-meta">${fa(done)}/${fa(list.length)}</span></button>`;
    }).join('');
    const timeOpts = timeOptions().map(value => `<option value="${value}" ${value === '08:00' ? 'selected' : ''}>${value}</option>`).join('');
    const classMarkup = classes.map(item => `<div class="v173-planner-class"><span class="v173-class-time">${safe(item.time || 'بدون ساعت')}</span><span><b>${safe(item.title || 'کلاس')}</b><small>${safe(item.subject || 'کلاس هفتگی')}</small></span><small>کلاس تقویم</small></div>`).join('');
    const itemMarkup = visible.map(item => {
      const kindLabel = KIND_TITLES[item.kind] || 'مطالعه';
      return `<article class="plan-item ${item.done ? 'done' : ''}" draggable="true" data-plan-id="${safe(item.id)}"><div class="plan-time">${item.timeFlexible ? 'بدون ساعت' : safe(item.start)}<br><small>${fa(item.minutes)}د</small></div><div class="plan-main"><input class="plan-check" type="checkbox" data-plan-done="${safe(item.id)}" ${item.done ? 'checked' : ''} aria-label="انجام شد"><div><div class="plan-title">${safe(item.title)}</div><div class="plan-meta">${safe(item.subject)} · ${safe(kindLabel)}${item.actualSeconds ? ` · واقعی ${fmt(item.actualSeconds)}` : ''}</div></div></div><div class="plan-actions"><button class="os-btn subtle" data-plan-start="${safe(item.id)}" title="شروع این فعالیت">▶</button><button class="os-btn subtle" data-plan-edit="${safe(item.id)}" title="ویرایش">✎</button><button class="os-btn danger" data-plan-delete="${safe(item.id)}" title="حذف">×</button><span class="move-grip" title="برای جابه‌جایی بکش">⠿</span></div></article>`;
    }).join('');
    const editor = `<div class="plan-editor ${state.customOpen ? '' : 'hidden'}" id="planEditor"><div class="section-head"><h3>${state.editingId ? 'ویرایش فعالیت' : 'افزودن فعالیت'}</h3><button class="os-btn subtle" id="planClose">×</button></div><div class="plan-form"><div class="control"><label>کار</label><select id="planKind">${PLAN_KINDS.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select><input id="planCustomTitle" class="hidden" placeholder="عنوان کار"></div><div class="control"><label>درس</label>${makeSubjectSelect(subjects, defaultSubject)}</div><div class="control"><label>شروع (اختیاری)</label><select id="planStart">${timeOpts}</select><label class="v93-checkline"><input type="checkbox" id="planFlexible"> زمان انعطاف‌پذیر؛ بدون ساعت ثابت</label></div><div class="control"><label>مدت</label><select id="planDuration">${[25,45,60,75,90,120,150,180].map(value => `<option value="${value}" ${value === 60 ? 'selected' : ''}>${minuteText(value)}</option>`).join('')}</select></div><div class="form-actions"><button class="os-btn primary" id="planSave">ذخیره</button><button class="os-btn subtle" id="planCancel">لغو</button></div></div></div>`;
    const weekPlans = dates.flatMap(day => allPlans(day));
    const completed = weekPlans.filter(item => item.done).length;
    const totalMinutes = weekPlans.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0);

    panel.innerHTML = `<div class="page-head"><div><span class="eyebrow">WEEKLY PLAN</span><h2>برنامه هفتگی</h2><p>${api.dates.dateLabel(start)} تا ${api.dates.dateLabel(end)}</p></div><div class="week-nav"><button class="os-btn subtle" id="weekPrev">‹</button><span class="week-label">${api.dates.dateLabel(start)} – ${api.dates.dateLabel(end)}</span><button class="os-btn subtle" id="weekNext">›</button><button class="os-btn subtle" id="weekToday">امروز</button></div></div>
      <div class="week-days">${daysMarkup}</div><div class="planner-week-summary"><span><b>${fa(weekPlans.length)}</b><small>فعالیت</small></span><span><b>${minuteText(totalMinutes)}</b><small>زمان برنامه</small></span><span><b>${fa(completed)} / ${fa(weekPlans.length)}</b><small>انجام‌شده</small></span></div>
      <div class="planner-toolbar"><div><b>${api.dates.dateFull(date)}</b><small class="muted"> · ${minuteText(selected.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0))} برنامه · ${fa(sessions.length)} جلسهٔ واقعی · ${fmt(actualSeconds)}</small></div><div class="quick-row"><button class="os-btn subtle" data-plan-route="calendar">تقویم</button><button class="os-btn subtle" data-plan-route="tasks">کارها</button><button class="os-btn subtle" data-plan-route="timer">زمان‌سنج</button><button class="os-btn subtle" id="copyNextWeek">تکرار هفته بعد</button><button class="quick-chip" data-copy-tomorrow title="کپی برنامه به فردا">فردا هم همین برنامه</button><button class="quick-chip" data-quick-plan="study">+ مطالعه ۴۵</button><button class="quick-chip" data-quick-plan="test">+ تست ۶۰</button><button class="quick-chip" data-quick-plan="review">+ مرور ۲۵</button><button class="os-btn primary" id="planAdd">＋ فعالیت</button></div></div>
      ${editor}<section class="os-card v173-planner-classes" style="margin-bottom:14px"><div class="section-head"><h3>کلاس‌های هفتگی این روز</h3><button class="os-btn subtle" data-plan-route="calendar">مدیریت در تقویم</button></div>${classMarkup || '<p class="empty-state">برای این روز کلاس هفتگی ثبت نشده است.</p>'}<small class="v173-muted-note">کلاس‌ها فقط برای اطلاع در این نما نشان داده می‌شوند؛ چون مدت کلاس در اطلاعات تقویم ثبت نشده، در محاسبهٔ زمان خالی برنامه دخالت ندارند.</small></section><section class="os-card v93-plan-note" style="margin-bottom:14px"><div class="section-head"><h3>ترتیب روز</h3><small>فعالیت‌های ساعت‌دار و بدون ساعت ثابت کنار هم مدیریت می‌شوند.</small></div><p>برنامه به ترتیب انتخاب و اولویت تو نمایش داده می‌شود؛ تعیین ساعت برای هیچ فعالیتی اجباری نیست.</p></section><section class="os-card" data-drop-date="${date}"><div class="section-head"><h3>فعالیت‌های این روز</h3><small>${fa(selected.filter(item => item.done).length)} از ${fa(selected.length)} انجام‌شده</small></div><div class="plan-list" id="planList">${itemMarkup || '<div class="empty-state">برای این روز برنامه‌ای نداری. با «فعالیت» یک مورد اضافه کن.</div>'}</div>${selected.length > visible.length ? `<button type="button" class="os-btn subtle plan-more-v60" id="planShowMoreV60">نمایش ${fa(Math.min(80, selected.length - visible.length))} فعالیت دیگر · ${fa(visible.length)} از ${fa(selected.length)}</button>` : ''}</section>`;

    const chooseDate = value => {
      const result = api.dates.setSelectedDate(value);
      if (result) { state.lastDate = null; render(); }
    };
    const movePlan = (id, targetDate, beforeId) => {
      if (!id || !targetDate) return;
      const result = api.plans.moveTo(id, targetDate, beforeId || null);
      if (!commandError(result, 'جابه‌جایی فعالیت انجام نشد.')) {
        state.dragId = null;
        state.lastDate = null;
        render();
      }
    };
    const openEditor = item => {
      state.editingId = item?.id || null;
      state.customOpen = true;
      render();
      if (item) {
        $('planKind').value = item.kind || 'study';
        $('planSubject').value = item.subject || subjects[0];
        $('planStart').value = item.start || '08:00';
        $('planDuration').value = String(item.minutes || 60);
        if ($('planFlexible')) {
          $('planFlexible').checked = !!item.timeFlexible;
          $('planStart').disabled = !!item.timeFlexible;
        }
        if (item.kind === 'other') {
          $('planCustomTitle').classList?.remove('hidden');
          $('planCustomTitle').value = item.title || '';
        }
      }
    };
    const closeEditor = () => { state.editingId = null; state.customOpen = false; render(); };

    $('weekPrev').onclick = () => chooseDate(api.dates.addDays(date, -7));
    $('weekNext').onclick = () => chooseDate(api.dates.addDays(date, 7));
    $('weekToday').onclick = () => chooseDate(api.dates.today());
    panel.querySelectorAll('[data-pick-date]').forEach(button => {
      button.onclick = () => chooseDate(button.dataset.pickDate);
      button.addEventListener('dragover', event => { event.preventDefault(); button.classList.add('drop-target'); });
      button.addEventListener('dragleave', () => button.classList.remove('drop-target'));
      button.addEventListener('drop', event => { event.preventDefault(); button.classList.remove('drop-target'); movePlan(state.dragId || event.dataTransfer?.getData('text/plain'), button.dataset.dropDate, null); });
    });
    $('planAdd').onclick = () => openEditor();
    if ($('planShowMoreV60')) $('planShowMoreV60').onclick = () => { state.visibleLimit += 80; render(); };
    if ($('planClose')) $('planClose').onclick = closeEditor;
    if ($('planCancel')) $('planCancel').onclick = closeEditor;
    if ($('planKind')) $('planKind').onchange = () => $('planCustomTitle').classList.toggle('hidden', $('planKind').value !== 'other');
    if ($('planFlexible')) $('planFlexible').onchange = () => { $('planStart').disabled = $('planFlexible').checked; };
    if ($('planSave')) $('planSave').onclick = () => {
      const kind = $('planKind').value;
      const subject = $('planSubject').value;
      const start = $('planStart').value;
      const timeFlexible = !!$('planFlexible')?.checked;
      const minutes = Number($('planDuration').value);
      const title = kind === 'other' ? $('planCustomTitle').value.trim() : (KIND_TITLES[kind] || '');
      if (!title) { $('planCustomTitle').focus(); return; }
      const begin = Number(start.slice(0, 2)) * 60 + Number(start.slice(3));
      const finish = begin + minutes;
      const overlap = !timeFlexible && allPlans(date).some(item => {
        if (item.timeFlexible || item.id === state.editingId) return false;
        const itemStart = Number(String(item.start || '00:00').slice(0, 2)) * 60 + Number(String(item.start || '00:00').slice(3));
        return begin < itemStart + (Number(item.minutes) || 0) && finish > itemStart;
      });
      if (overlap && !window.confirm?.('این زمان با فعالیت دیگری تداخل دارد. با همین زمان ذخیره شود؟')) return;
      const payload = { title, kind, subject, start, timeFlexible, minutes };
      const result = state.editingId ? api.plans.update(state.editingId, payload) : api.plans.create({ date, ...payload });
      if (commandError(result, 'ذخیره فعالیت انجام نشد.')) return;
      state.customOpen = false;
      state.editingId = null;
      render();
    };
    panel.querySelectorAll('[data-plan-done]').forEach(checkbox => checkbox.onchange = () => {
      const result = api.plans.setDone(checkbox.dataset.planDone, !!checkbox.checked, { source: 'manual' });
      if (commandError(result, 'تغییر وضعیت فعالیت انجام نشد.')) return;
      render();
    });
    panel.querySelectorAll('[data-plan-delete]').forEach(button => button.onclick = () => {
      if (!window.confirm?.('این فعالیت حذف شود؟')) return;
      const result = api.plans.remove(button.dataset.planDelete);
      if (commandError(result, 'حذف فعالیت انجام نشد.')) return;
      render();
    });
    panel.querySelectorAll('[data-plan-edit]').forEach(button => button.onclick = () => {
      const found = api.plans.find(button.dataset.planEdit);
      if (found?.item) openEditor(found.item);
    });
    panel.querySelectorAll('[data-plan-start]').forEach(button => button.onclick = () => {
      const found = api.plans.find(button.dataset.planStart);
      if (!found?.item) return;
      api.timer?.start?.({ subject: found.item.subject, targetSeconds: Number(found.item.minutes || 60) * 60, planId: found.item.id, planTitle: found.item.title, kind: found.item.kind || 'study' });
    });
    panel.querySelectorAll('[data-plan-id]').forEach(element => {
      element.addEventListener('dragstart', event => {
        state.dragId = element.dataset.planId;
        element.classList.add('dragging');
        event.dataTransfer?.setData('text/plain', state.dragId);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      });
      element.addEventListener('dragend', () => {
        state.dragId = null;
        element.classList.remove('dragging');
        panel.querySelectorAll('.drop-before').forEach(node => node.classList.remove('drop-before'));
      });
      element.addEventListener('dragover', event => { event.preventDefault(); if (state.dragId !== element.dataset.planId) element.classList.add('drop-before'); });
      element.addEventListener('dragleave', () => element.classList.remove('drop-before'));
      element.addEventListener('drop', event => { event.preventDefault(); element.classList.remove('drop-before'); movePlan(state.dragId || event.dataTransfer?.getData('text/plain'), date, element.dataset.planId); });
    });
    const selectedCard = panel.querySelector('.os-card[data-drop-date]');
    if (selectedCard) {
      selectedCard.addEventListener('dragover', event => event.preventDefault());
      selectedCard.addEventListener('drop', event => { event.preventDefault(); if (state.dragId) movePlan(state.dragId, date, null); });
    }
    $('copyNextWeek').onclick = () => {
      let count = 0;
      dates.forEach(day => {
        const source = allPlans(day), target = api.plans.forDate(api.dates.addDays(day, 7));
        if (!source.length || target.length) return;
        const result = api.plans.copyDate(day, api.dates.addDays(day, 7));
        if (result.ok) count += Array.isArray(result.value) ? result.value.length : 0;
      });
      if (!count) { window.alert?.('هفته بعد برنامه‌ای کپی نشد؛ شاید مقصد از قبل پر باشد.'); return; }
      chooseDate(api.dates.addDays(date, 7));
    };
    panel.querySelector('[data-copy-tomorrow]')?.addEventListener('click', () => {
      const next = api.dates.addDays(date, 1), source = allPlans(date), target = api.plans.forDate(next);
      let added = 0;
      source.forEach(item => {
        if (target.some(existing => existing.title === item.title && existing.subject === item.subject && existing.start === item.start)) return;
        const result = api.plans.create({ date: next, title: item.title, kind: item.kind, subject: item.subject, start: item.start, timeFlexible: !!item.timeFlexible, minutes: item.minutes });
        if (result.ok) added++;
      });
      if (!added) { window.alert?.('برنامهٔ تازه‌ای برای کپی‌کردن پیدا نشد.'); return; }
      chooseDate(next);
    });
    panel.querySelectorAll('[data-plan-route]').forEach(button => button.addEventListener('click', () => {
      const destination = button.dataset.planRoute;
      const shell = window.StudyOSAppShellV148;
      if (shell?.navigate) shell.navigate(destination, { source: 'planning-module' });
      else api.navigation?.setTab?.(destination === 'timer' ? 'stopwatch' : destination);
    }));
    panel.querySelectorAll('[data-quick-plan]').forEach(button => button.onclick = () => {
      const kind = button.dataset.quickPlan, minutes = kind === 'test' ? 60 : kind === 'review' ? 25 : 45;
      const subject = defaultSubject;
      const list = allPlans(date);
      let candidate = 7 * 60;
      if (date === api.dates.today()) {
        const now = new Date();
        candidate = Math.max(candidate, Math.ceil((now.getHours() * 60 + now.getMinutes() + 10) / 30) * 30);
      }
      const fits = start => !list.some(item => {
        if (item.timeFlexible) return false;
        const itemStart = Number(String(item.start || '00:00').slice(0, 2)) * 60 + Number(String(item.start || '00:00').slice(3));
        return start < itemStart + (Number(item.minutes) || 0) && start + minutes > itemStart;
      });
      while (candidate + minutes <= 22 * 60 && !fits(candidate)) candidate += 30;
      if (candidate + minutes > 22 * 60) { window.alert?.('در این روز فضای خالی مناسبی پیدا نشد. ساعت را از فرم فعالیت انتخاب کن.'); return; }
      const start = `${String(Math.floor(candidate / 60)).padStart(2, '0')}:${String(candidate % 60).padStart(2, '0')}`;
      const result = api.plans.create({ date, title: KIND_TITLES[kind], kind, subject, start, timeFlexible: false, minutes });
      if (!commandError(result, 'افزودن برنامه انجام نشد.')) render();
    });
    return true;
  }

  const module = Object.freeze({ version: '173.0.0', render, getState: () => ({ ...state }), helpers: Object.freeze({ classesForDate, sessionsForDate }) });
  window.StudyOSPlanningModuleV157 = module;
  window.StudyOSPlanningModuleV173 = module;
})();
