/* Study OS v173 — Tasks with contextual learning navigation.
 * The module owns presentation only. Task/Plan mutations, persistence, mirror rules,
 * and timer session ownership remain in the shared core service facade.
 */
(() => {
  'use strict';
  if (window.StudyOSTasksModuleV173) return;

  const VERSION = '158.0.0';
  const $ = id => document.getElementById(id);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
  // Preserve the established western-digit display used by the previous Tasks view.
  const fa = value => String(value ?? '');
  const PRESETS = [
    ['study','مطالعه'], ['test','تست‌زنی'], ['review','مرور'], ['analysis','تحلیل آزمون'],
    ['language','زبان'], ['summary','جمع‌بندی'], ['book','مطالعه کتاب'], ['other','کار دیگر']
  ];
  const state = { visibleLimit: 100, customOpen: false, filter: 'all', dragId: null, lastDate: null };
  let externalRefreshBound = false;

  function services() {
    return window.StudyOSStudyServicesV167 || window.StudyOSStudyServicesV166 || window.StudyOSStudyServicesV158 || window.StudyOSStudyServicesV157 || window.StudyOSStudyServicesV156 || null;
  }
  function selectedDate(api) { return api?.state?.getSelectedDate?.() || api?.dates?.today?.(); }
  function currentRows(api, date) { return api.tasks.forDate(date) || []; }
  function activeTasksRoute() {
    const shell = window.StudyOSAppShellV148;
    return shell?.getCurrentModule?.()?.id === 'tasks' || String(window.location?.hash || '').replace(/^#\/?/, '') === 'tasks';
  }
  function commandError(result, message) {
    if (result?.ok) return false;
    const text = result?.code === 'persistence-failed'
      ? 'ذخیره‌سازی انجام نشد؛ اطلاعات قبلی حفظ شدند.'
      : (message || 'این تغییر انجام نشد. دوباره تلاش کن.');
    window.alert?.(text);
    return true;
  }
  function bindExternalRefresh() {
    if (externalRefreshBound) return;
    externalRefreshBound = true;
    const refresh = () => { if (activeTasksRoute()) render(); };
    window.addEventListener('study-os-cloud-sync-complete', refresh);
    window.addEventListener('storage', event => {
      if (!event || !event.key || event.key === 'pasokhBargStudyOS_v2') refresh();
    });
  }
  function subjectSelect(subjects, selected) {
    const list = Array.isArray(subjects) && subjects.length ? subjects : ['عمومی'];
    const value = list.includes(selected) ? selected : list[0];
    return `<select id="taskSubject">${list.map(item => `<option value="${safe(item)}" ${item === value ? 'selected' : ''}>${safe(item)}</option>`).join('')}</select>`;
  }
  function render() {
    const api = services();
    const panel = $('sPanel');
    if (!api || !panel || !api.tasks || !api.dates || !api.timer) {
      if (panel) panel.innerHTML = '<section class="os-card" role="alert">سرویس کارها در دسترس نیست. صفحه را تازه‌سازی کن.</section>';
      return false;
    }
    bindExternalRefresh();

    const date = selectedDate(api);
    if (!date) return false;
    if (state.lastDate !== date) {
      state.visibleLimit = 100;
      state.lastDate = date;
    }
    const list = currentRows(api, date);
    const done = list.filter(item => !!item.done).length;
    const visibleTasks = list.slice(0, state.visibleLimit);
    const subjects = api.catalog?.getSubjects?.() || ['عمومی'];
    const preferred = api.catalog?.getTaskSubject?.();
    const subject = subjects.includes(preferred) ? preferred : (subjects[0] || 'عمومی');
    const presetMarkup = PRESETS.map(([kind, label]) => `<button class="quick-chip" data-task-add="${kind}">＋ ${label}</button>`).join('');
    const taskMarkup = visibleTasks.map(task => `
      <div class="task-v51-row ${task.done ? 'is-done' : ''}" draggable="true" data-task-id="${safe(task.id)}">
        <input type="checkbox" data-task-done="${safe(task.id)}" ${task.done ? 'checked' : ''} aria-label="انجام شد">
        <span class="task-v51-name">${safe(task.title)}${Number(task.actualSeconds)>0?`<span class="task-v181-study-time">${Math.floor(Number(task.actualSeconds)/3600)?`${Math.floor(Number(task.actualSeconds)/3600)} ساعت `:''}${Math.floor(Number(task.actualSeconds)%3600/60)} دقیقه مطالعه‌شده</span>`:''}</span><small>${safe(task.subject || '')}</small>
        <button class="priority-dot ${task.priority === 'high' ? 'high' : task.priority === 'later' ? 'later' : ''}" data-task-priority="${safe(task.id)}" title="تغییر اولویت" aria-label="تغییر اولویت">${task.priority === 'high' ? '★' : task.priority === 'later' ? '·' : '☆'}</button>
        <div class="task-v51-actions"><button class="os-btn subtle" data-task-start="${safe(task.id)}" title="شروع" aria-label="شروع">▶</button><button class="os-btn danger" data-task-delete="${safe(task.id)}" title="حذف" aria-label="حذف">×</button></div>
      </div>`).join('');

    panel.innerHTML = `
      <div class="page-head"><div><span class="eyebrow">چک‌لیست ساده</span><h2>کارهای امروز</h2><p>${safe(api.dates.dateFull(date))}</p></div><div class="v173-task-head-actions"><input type="date" id="taskDate" value="${safe(date)}" style="width:auto"><button class="os-btn subtle" data-task-route="planning">برنامه‌ریزی</button><button class="os-btn subtle" data-task-route="calendar">تقویم</button><button class="os-btn subtle" data-task-route="timer">زمان‌سنج</button></div></div>
      <section class="os-card">
        <div class="section-head"><h3>یک فهرست آماده بساز</h3><small>${fa(done)} از ${fa(list.length)} انجام‌شده</small></div>
        <div class="task-v51-top"><div class="control"><label for="taskSubject">درس</label>${subjectSelect(subjects, subject)}</div><div class="task-v51-templates">
          <button class="quick-chip" data-task-template="full">روز معمولی</button><button class="quick-chip" data-task-template="light">روز سبک</button><button class="quick-chip" data-task-template="exam">روز آزمون</button><button class="quick-chip" data-task-template="review">روز مرور</button><button class="quick-chip" data-copy-yesterday title="کپی کارهای دیروز">کپی دیروز</button>
        </div></div>
        <div class="task-presets">${presetMarkup}</div>
        <div class="${state.customOpen ? '' : 'hidden'}" id="customTaskArea"><div class="quick-row"><input id="customTaskTitle" placeholder="نام کار دلخواه" style="flex:1;min-width:180px"><button class="os-btn primary" id="customTaskSave">افزودن</button></div></div>
        <button class="os-btn subtle" id="taskCustomToggle">＋ کار دلخواه</button>
        <div class="task-v51-footer"><span>${fa(done)} از ${fa(list.length)} انجام‌شده</span><div class="task-progress"><span style="width:${list.length ? done / list.length * 100 : 0}%"></span></div><button class="os-btn subtle" data-mark-all>${done === list.length && list.length ? 'برداشتن تیک‌ها' : 'تیک همه'}</button></div>
        <div class="task-v51-list" id="taskV51List">${taskMarkup || '<div class="empty-state">فهرست امروز خالی است؛ از چند گزینهٔ بالا شروع کن.</div>'}</div>
        ${list.length > visibleTasks.length ? `<button type="button" class="os-btn subtle task-more-v61" id="taskShowMoreV61">نمایش ${fa(Math.min(100, list.length - visibleTasks.length))} کار دیگر · ${fa(visibleTasks.length)} از ${fa(list.length)}</button>` : ''}
        <div class="task-v51-footer"><small>برای مرتب‌کردن، هر کار را بکش و جابه‌جا کن.</small><button class="os-btn subtle" data-clear-done>پاک‌کردن انجام‌شده‌ها</button></div>
      </section>`;

    // Date and preference controls.
    panel.querySelectorAll('[data-task-route]').forEach(button => button.addEventListener('click', () => {
      const destination = button.dataset.taskRoute;
      const shell = window.StudyOSAppShellV148;
      if (shell?.navigate) shell.navigate(destination, { source: 'tasks-module' });
      else api.navigation?.setTab?.(destination === 'planning' ? 'planner' : destination === 'timer' ? 'stopwatch' : destination);
    }));
    $('taskDate')?.addEventListener('change', event => {
      const result = api.dates.setSelectedDate(event.target.value);
      if (result) { state.lastDate = null; state.visibleLimit = 100; render(); }
    });
    $('taskShowMoreV61')?.addEventListener('click', () => { state.visibleLimit += 100; render(); });
    $('taskSubject')?.addEventListener('change', event => {
      const result = api.catalog?.setTaskSubject?.(event.target.value);
      if (result && !result.ok) commandError(result, 'ذخیرهٔ درس پیش‌فرض انجام نشد.');
    });

    // Core-owned templates and task creation.
    panel.querySelectorAll('[data-task-template]').forEach(button => button.addEventListener('click', () => {
      const result = api.tasks.applyTemplate(date, button.dataset.taskTemplate, $('taskSubject')?.value || subject);
      if (!result.ok && result.code === 'template-already-present') window.alert?.('این فهرست از قبل برای امروز ساخته شده است.');
      else if (commandError(result, 'ساخت فهرست آماده انجام نشد.')) return;
      else { state.visibleLimit = Math.max(state.visibleLimit, currentRows(api, date).length); render(); }
    }));
    panel.querySelector('[data-copy-yesterday]')?.addEventListener('click', () => {
      const result = api.tasks.copyDate(api.dates.addDays(date, -1), date);
      if (!result.ok && result.code === 'nothing-to-copy') window.alert?.('کار تازه‌ای برای کپی‌کردن پیدا نشد.');
      else if (commandError(result, 'کپی کارهای دیروز انجام نشد.')) return;
      else { state.visibleLimit = Math.max(state.visibleLimit, currentRows(api, date).length); render(); }
    });
    panel.querySelectorAll('[data-task-add]').forEach(button => button.addEventListener('click', () => {
      const kind = button.dataset.taskAdd;
      const names = { study:'مطالعه', test:'تست‌زنی', review:'مرور', analysis:'تحلیل آزمون', language:'زبان انگلیسی', summary:'جمع‌بندی', book:'مطالعه کتاب', other:'کار دیگر' };
      const chosenSubject = $('taskSubject')?.value || subject;
      const existing = currentRows(api, date);
      if (existing.some(task => task.kind === kind && task.subject === chosenSubject && !task.done)) {
        window.alert?.('این کار برای امروز از قبل در فهرست هست.'); return;
      }
      const result = api.tasks.create({ date, title: names[kind] || 'کار دیگر', subject: chosenSubject, kind, priority: 'normal' });
      if (commandError(result, 'افزودن کار انجام نشد.')) return;
      state.visibleLimit = Math.max(state.visibleLimit, currentRows(api, date).length);
      render();
    }));

    $('taskCustomToggle')?.addEventListener('click', () => {
      state.customOpen = !state.customOpen;
      render();
      if (state.customOpen) $('customTaskTitle')?.focus();
    });
    $('customTaskSave')?.addEventListener('click', () => {
      const title = String($('customTaskTitle')?.value || '').trim();
      if (!title) { $('customTaskTitle')?.focus(); return; }
      const result = api.tasks.create({ date, title, subject: $('taskSubject')?.value || subject, kind: 'custom', priority: 'normal' });
      if (commandError(result, 'افزودن کار دلخواه انجام نشد.')) return;
      state.customOpen = false;
      state.visibleLimit = Math.max(state.visibleLimit, currentRows(api, date).length);
      render();
    });

    // Completion, priority, removal and bulk operations are transactional core commands.
    panel.querySelector('[data-mark-all]')?.addEventListener('click', () => {
      if (!list.length) return;
      const mark = !(list.length && done === list.length);
      const result = api.tasks.markAll(date, mark);
      if (commandError(result, 'تغییر وضعیت همهٔ کارها انجام نشد.')) return;
      render();
    });
    panel.querySelector('[data-clear-done]')?.addEventListener('click', () => {
      if (!window.confirm?.('کارهای انجام‌شدهٔ این روز پاک شوند؟')) return;
      const result = api.tasks.clearDone(date);
      if (result.code !== 'no-completed-tasks' && commandError(result, 'پاک‌کردن کارهای انجام‌شده انجام نشد.')) return;
      render();
    });
    panel.querySelectorAll('[data-task-done]').forEach(checkbox => checkbox.addEventListener('change', () => {
      const result = api.tasks.setDone(checkbox.dataset.taskDone, checkbox.checked, date);
      if (commandError(result, 'تغییر وضعیت کار انجام نشد.')) return;
      render();
    }));
    panel.querySelectorAll('[data-task-delete]').forEach(button => button.addEventListener('click', () => {
      const result = api.tasks.remove(button.dataset.taskDelete, date);
      if (commandError(result, 'حذف کار انجام نشد.')) return;
      render();
    }));
    panel.querySelectorAll('[data-task-priority]').forEach(button => button.addEventListener('click', () => {
      const result = api.tasks.cyclePriority(button.dataset.taskPriority, date);
      if (commandError(result, 'تغییر اولویت کار انجام نشد.')) return;
      render();
    }));

    // A task-linked plan starts the timer with the plan ID and its own planned duration.
    panel.querySelectorAll('[data-task-start]').forEach(button => button.addEventListener('click', () => {
      const task = currentRows(api, date).find(item => String(item.id) === String(button.dataset.taskStart));
      if (!task) return;
      const linked = task.planId ? api.plans?.find?.(task.planId)?.item : null;
      const preferences = api.timer.getPreferences?.() || {};
      api.timer.start({
        subject: task.subject || subjects[0] || 'عمومی',
        targetSeconds: linked ? Number(linked.minutes || 60) * 60 : Number(preferences.selectedGoal ?? 3600),
        planId: task.planId || null,
        taskId: task.id,
        taskDate: date,
        planTitle: task.title,
        kind: task.kind || 'study'
      });
    }));

    // Reordering passes IDs only; the shared core retains task objects and Plan mirrors.
    panel.querySelectorAll('[data-task-id]').forEach(element => {
      element.addEventListener('dragstart', event => {
        state.dragId = element.dataset.taskId;
        element.classList.add('dragging');
        event.dataTransfer?.setData('text/plain', state.dragId);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      });
      element.addEventListener('dragend', () => {
        state.dragId = null;
        panel.querySelectorAll('.drop-before').forEach(node => node.classList.remove('drop-before'));
      });
      element.addEventListener('dragover', event => { event.preventDefault(); if (state.dragId !== element.dataset.taskId) element.classList.add('drop-before'); });
      element.addEventListener('dragleave', () => element.classList.remove('drop-before'));
      element.addEventListener('drop', event => {
        event.preventDefault();
        element.classList.remove('drop-before');
        const rows = currentRows(api, date);
        const from = rows.findIndex(item => String(item.id) === String(state.dragId || event.dataTransfer?.getData('text/plain')));
        const to = rows.findIndex(item => String(item.id) === String(element.dataset.taskId));
        if (from < 0 || to < 0 || from === to) return;
        const [moved] = rows.splice(from, 1);
        rows.splice(to, 0, moved);
        const result = api.tasks.reorder(date, rows.map(item => item.id));
        if (commandError(result, 'مرتب‌سازی کارها انجام نشد.')) return;
        state.dragId = null;
        render();
      });
    });

    // The v56 filters affect only visible DOM rows and never mutate task records.
    const listRoot = $('taskV51List');
    if (listRoot) {
      const rows = [...listRoot.querySelectorAll('.task-v51-row')];
      if (rows.length) {
        const counts = { all: rows.length, open: 0, done: 0, high: 0 };
        rows.forEach(row => {
          const isDone = row.classList.contains('is-done');
          const isHigh = !!row.querySelector('.priority-dot.high');
          if (isDone) counts.done++; else counts.open++;
          if (isHigh) counts.high++;
        });
        const filterMarkup = `<div class="task-filter-v56" role="group" aria-label="فیلتر کارها">
          <button type="button" class="quick-chip ${state.filter === 'all' ? 'active' : ''}" data-task-filter-v56="all" aria-pressed="${state.filter === 'all'}">همه <b>${fa(counts.all)}</b></button>
          <button type="button" class="quick-chip ${state.filter === 'open' ? 'active' : ''}" data-task-filter-v56="open" aria-pressed="${state.filter === 'open'}">باقی‌مانده <b>${fa(counts.open)}</b></button>
          <button type="button" class="quick-chip ${state.filter === 'done' ? 'active' : ''}" data-task-filter-v56="done" aria-pressed="${state.filter === 'done'}">انجام‌شده <b>${fa(counts.done)}</b></button>
          <button type="button" class="quick-chip ${state.filter === 'high' ? 'active' : ''}" data-task-filter-v56="high" aria-pressed="${state.filter === 'high'}">مهم <b>${fa(counts.high)}</b></button>
          <small class="task-filter-count-v56" aria-live="polite"></small>
        </div>`;
        listRoot.insertAdjacentHTML('beforebegin', filterMarkup);
        const applyFilter = () => {
          let visible = 0;
          rows.forEach(row => {
            const isDone = row.classList.contains('is-done');
            const isHigh = !!row.querySelector('.priority-dot.high');
            const show = state.filter === 'all' || (state.filter === 'open' && !isDone) || (state.filter === 'done' && isDone) || (state.filter === 'high' && isHigh);
            row.classList.toggle('hidden', !show);
            if (show) visible++;
          });
          panel.querySelectorAll('[data-task-filter-v56]').forEach(button => {
            const active = button.dataset.taskFilterV56 === state.filter;
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
          });
          const count = panel.querySelector('.task-filter-count-v56');
          if (count) count.textContent = `نمایش ${fa(visible)} از ${fa(rows.length)} کار`;
        };
        panel.querySelectorAll('[data-task-filter-v56]').forEach(button => button.addEventListener('click', () => {
          state.filter = button.dataset.taskFilterV56;
          applyFilter();
        }));
        applyFilter();
      }
    }
    return true;
  }

  const module = Object.freeze({ version: '173.0.0', render });
  window.StudyOSTasksModuleV158 = module;
  window.StudyOSTasksModuleV173 = module;
})();
