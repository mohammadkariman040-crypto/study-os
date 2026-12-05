/* Study OS v152 — lazy Timer module.
 * Presentation and DOM wiring live here. Timer state, sessions, persistence,
 * goal handling, audio and plan completion remain owned by the shared study core.
 */
(() => {
  "use strict";
  if (window.StudyOSTimerModuleV173) return;

  const SERVICES = window.StudyOSStudyServicesV167 || window.StudyOSStudyServicesV166 || window.StudyOSStudyServicesV151 || window.StudyOSStudyServicesV152;
  const $ = id => document.getElementById(id);
  const escapeHTML = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
  const fa = value => String(value).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
  const fmt = seconds => {
    const value = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor(value % 3600 / 60);
    const remainder = value % 60;
    const two = number => fa(String(number).padStart(2, "0"));
    return hours ? `${fa(hours)}:${two(minutes)}:${two(remainder)}` : `${two(minutes)}:${two(remainder)}`;
  };
  const KIND_LABELS = Object.freeze({
    study: "مطالعه", test: "تست‌زنی", review: "مرور", analysis: "تحلیل آزمون",
    language: "زبان", summary: "جمع‌بندی", book: "مطالعه کتاب"
  });
  const kindLabel = kind => KIND_LABELS[kind] || "کار دیگر";
  const notify = message => window.alert(message);

  function render() {
    if (!SERVICES || !SERVICES.timer || !SERVICES.navigation) {
      const panel = $("sPanel");
      if (panel) panel.innerHTML = '<section class="os-card" role="alert">سرویس زمان‌سنج در دسترس نیست. صفحه را تازه‌سازی کن.</section>';
      return;
    }
    const panel = $("sPanel");
    if (!panel) return;

    const timer = SERVICES.timer.getSnapshot();
    // Re-arm the core clock after refresh/navigation when a saved session is active.
    SERVICES.timer.syncClock?.();
    const preferences = SERVICES.timer.getPreferences ? SERVICES.timer.getPreferences() : { selectedGoal: 3600, sessionKind: "study", alarmNeedsClick: false };
    const goal = Number(timer?.targetSeconds ?? preferences.selectedGoal ?? 3600);
    const seconds = Number(timer?.elapsedSeconds ?? SERVICES.timer.elapsed(timer));
    const subjects = SERVICES.catalog?.getSubjects?.() || ["زیست‌شناسی", "شیمی", "فیزیک", "ریاضی", "عمومی"];
    const subject = timer?.subject || subjects[0] || "عمومی";
    const kind = timer?.kind || preferences.sessionKind || "study";
    const focusRoot = $("studyOS");
    const focusMode = focusRoot?.classList.contains("v108-focus-active") === true;
    const focusText = document.documentElement.lang === "en"
      ? (focusMode ? "Exit focus" : "Focus mode")
      : (focusMode ? "خروج از تمرکز" : "حالت تمرکز");
    const progress = goal ? Math.min(100, seconds / goal * 100) : 0;
    const sessions = SERVICES.sessions?.all?.() || [];
    const logs = sessions.slice().sort((a, b) => String(b.createdAt || b.endAt || "").localeCompare(String(a.createdAt || a.endAt || ""))).slice(0, 6);
    const goalPrompt = !!(timer?.autoPausedForGoal && Number(timer.goalPromptUntil) > Date.now());
    const needsAlarmClick = !!preferences.alarmNeedsClick;
    const alarm = goal && seconds >= goal
      ? `<div class="alarm-banner"><span id="swAlarmMessage">${needsAlarmClick ? "برای پخش زنگ، یک بار روی دکمهٔ پخش صدا بزن." : goalPrompt ? "زمان هدف رسید؛ در این ۱۰ ثانیه می‌توانی مکث کنی، ذخیره کنی یا ادامه بدهی." : "زمان هدف رسید."}</span>${needsAlarmClick ? '<button class="os-btn subtle" id="swPlayAlarm">پخش صدا</button>' : ""}${goalPrompt ? `<div class="v93-goal-actions"><span id="swGoalPromptCountdown">${fa(Math.max(0, Math.ceil((Number(timer.goalPromptUntil) - Date.now()) / 1000)))} ثانیه</span><button class="os-btn primary" id="swGoalResume">ادامه همین حالا</button><button class="os-btn subtle" id="swGoalPause">مکث</button></div>` : ""}</div>`
      : "";
    const selectedSubject = subjects.includes(subject) ? subject : subjects[0];
    const subjectOptions = subjects.map(value => `<option value="${escapeHTML(value)}" ${value === selectedSubject ? "selected" : ""}>${escapeHTML(value)}</option>`).join("");

    panel.innerHTML = `<div class="page-head"><div><span class="eyebrow">تمرکز</span><h2>زمان‌سنج</h2><p>زمان واقعی را ثبت کن؛ با رسیدن به هدف، زنگ می‌زند.</p></div><div class="quick-row v108-timer-actions"><button class="os-btn subtle" data-go="planning">برنامه‌ریزی</button><button class="os-btn subtle" data-go="tasks">کارها</button><button class="os-btn subtle" data-go="library">کتابخانه</button><button class="os-icon-btn" id="swSoundTest" title="آزمایش صدا" aria-label="آزمایش صدا">♫</button><button class="os-icon-btn" id="swNotification" title="فعال‌کردن اعلان" aria-label="فعال‌کردن اعلان">♧</button><button class="os-icon-btn v108-focus-action" id="v108FocusModeToggle" title="${focusText}" aria-label="${focusText}" aria-pressed="${focusMode}">${focusMode ? "×" : "⛶"}</button></div></div>
    <div class="stopwatch-v51-grid"><section class="os-card stopwatch-v51-face"><div class="sw-face-ring" style="--p:${progress}%"><div class="sw-face-inner"><span class="sw-status-dot ${timer?.running ? "on" : ""}"></span><strong id="swElapsed">${fmt(seconds)}</strong><small>${timer?.running ? "در حال اندازه‌گیری" : timer ? "متوقف" : "آمادهٔ شروع"}</small></div></div><div class="sw-v51-subject">${escapeHTML(subject)}${timer?.planTitle ? ` · ${escapeHTML(timer.planTitle)}` : ""}</div><div class="sw-target" id="swRemaining">${goal ? (seconds >= goal ? "زمان هدف رسید" : `تا هدف ${fmt(goal - seconds)}`) : "بدون زمان هدف"}</div><div class="sw-controls">${!timer ? '<button class="os-btn primary" id="swStart">شروع</button>' : (timer.running ? '<button class="os-btn subtle" id="swPause">مکث</button>' : goalPrompt ? '<span class="v93-muted-note">زمان‌سنج موقتاً متوقف است.</span>' : '<button class="os-btn primary" id="swResume">ادامه</button>')}<button class="os-btn primary" id="swFinish" ${timer ? "" : "disabled"}>پایان و ذخیره</button><button class="os-btn subtle" id="swReset" ${timer ? "" : "disabled"}>لغو</button></div>${alarm}</section>
    <section class="os-card stopwatch-v51-options"><div class="section-head"><h3>تنظیم سریع</h3><small>بدون تایپ</small></div><div class="control"><label for="swSubject">درس</label><select id="swSubject">${subjectOptions}</select></div><div class="sw-choice-block"><label>نوع کار</label><div class="sw-kind-choices">${[["study", "مطالعه"], ["test", "تست"], ["review", "مرور"], ["analysis", "تحلیل"]].map(([value, label]) => `<button class="quick-chip ${kind === value ? "active" : ""}" data-session-kind="${value}" ${timer ? "disabled" : ""}>${label}</button>`).join("")}</div></div><div class="sw-choice-block"><label>زنگ بعد از</label><div class="sw-kind-choices">${[0, 25, 45, 60, 90, 120].map(minutes => `<button class="quick-chip ${goal === minutes * 60 ? "active" : ""}" data-goal="${minutes * 60}" ${timer ? "disabled" : ""}>${minutes ? fa(minutes) + " دقیقه" : "خاموش"}</button>`).join("")}</div></div><div class="sw-hint">هنگام بسته‌بودن کامل مرورگر، صدای زنگ قابل تضمین نیست؛ با بازگشت به صفحه، زمان دوباره محاسبه می‌شود.</div></section></div>
    <section class="os-card sw-recent"><div class="section-head"><h3>جلسه‌های اخیر</h3><div class="v173-timer-route-actions"><button class="os-btn subtle" data-go="review">مرور</button><button class="os-btn subtle" data-go="reports">گزارش‌ها</button></div></div>${logs.length ? logs.map(session => `<div class="session-row"><span>${escapeHTML(session.date)} · ${escapeHTML(session.subject)} · ${kindLabel(session.kind)}</span><strong>${fmt(session.duration)}</strong></div>`).join("") : '<div class="empty-state">هنوز جلسه‌ای ثبت نشده.</div>'}</section>`;

    const startButton = $("swStart");
    if (startButton) startButton.onclick = () => SERVICES.timer.start({ subject: $("swSubject")?.value || subject, targetSeconds: Number(preferences.selectedGoal ?? 3600), kind: preferences.sessionKind || "study" });
    const pauseButton = $("swPause");
    if (pauseButton) pauseButton.onclick = () => SERVICES.timer.pause();
    const resumeButton = $("swResume");
    if (resumeButton) resumeButton.onclick = () => SERVICES.timer.start({ kind: timer?.kind || kind });
    const finishButton = $("swFinish");
    if (finishButton) finishButton.onclick = () => SERVICES.timer.finish();
    const resetButton = $("swReset");
    if (resetButton) resetButton.onclick = () => SERVICES.timer.reset();
    const goalResume = $("swGoalResume");
    if (goalResume) goalResume.onclick = () => SERVICES.timer.resumeAfterGoalPrompt?.();
    const goalPause = $("swGoalPause");
    if (goalPause) goalPause.onclick = () => SERVICES.timer.keepGoalPaused?.();

    const soundTest = $("swSoundTest");
    if (soundTest) soundTest.onclick = () => SERVICES.timer.playChime().then(ok => {
      if (!ok) notify("مرورگر اجازهٔ پخش صدا نداد. یک بار دیگر آزمایش کن.");
    });
    const alarmButton = $("swPlayAlarm");
    if (alarmButton) alarmButton.onclick = () => SERVICES.timer.playChime();
    const notificationButton = $("swNotification");
    if (notificationButton) notificationButton.onclick = () => {
      if (!("Notification" in window)) { notify("این مرورگر اعلان را پشتیبانی نمی‌کند."); return; }
      Notification.requestPermission().then(permission => notify(permission === "granted" ? "اعلان فعال شد." : "اجازهٔ اعلان داده نشد."))
        .catch(() => notify("فعال‌سازی اعلان ممکن نشد."));
    };
    const focusToggle = $("v108FocusModeToggle");
    if (focusToggle) focusToggle.onclick = () => { focusRoot?.classList.toggle("v108-focus-active"); render(); };

    panel.querySelectorAll("[data-session-kind]").forEach(button => {
      button.onclick = () => {
        const changed = SERVICES.timer.setSessionKind?.(button.dataset.sessionKind);
        if (changed) render();
      };
    });
    panel.querySelectorAll("[data-goal]").forEach(button => {
      button.onclick = () => {
        const changed = SERVICES.timer.setSelectedGoal?.(Number(button.dataset.goal));
        if (changed) render();
        else if (timer) notify("برای تغییر هدف، جلسه را اول ذخیره یا لغو کن.");
      };
    });
    const subjectSelect = $("swSubject");
    if (subjectSelect && timer) subjectSelect.disabled = true;
    panel.querySelectorAll("[data-go]").forEach(button => {
      button.onclick = () => {
        const shell = window.StudyOSAppShellV148;
        if (shell?.navigate) shell.navigate(button.dataset.go, { source: "timer-module" });
        else SERVICES.navigation.setTab(button.dataset.go);
      };
    });
  }

  const module = Object.freeze({ version: "173.0.0", render });
  window.StudyOSTimerModuleV152 = module;
  window.StudyOSTimerModuleV173 = module;
})();
