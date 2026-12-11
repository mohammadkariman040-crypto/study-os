/* Study OS v170 — service-backed Home / Today dashboard.
 * Reads immutable service snapshots and sends changes through domain commands.
 * This module does not own or persist study data.
 */
(() => {
  "use strict";
  if (window.StudyOSHomeDashboardV170) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const isFa = () => (document.documentElement.lang || "fa").toLowerCase().startsWith("fa");
  const tr = (fa, en) => isFa() ? fa : en;
  const escapeHTML = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"}[ch]));
  const locale = () => tr("fa-IR-u-ca-persian", "en-US");
  const number = value => new Intl.NumberFormat(locale(), { maximumFractionDigits: 0 }).format(Math.max(0, Number(value) || 0));
  const services = () => window.StudyOSStudyServicesV167 || window.StudyOSStudyServicesV151 || null;
  const shell = () => window.StudyOSDashboardV106 || null;
  let root = null;
  let currentModel = null;
  let refreshQueued = false;
  let intervalId = 0;

  function dateObject(value) {
    const [year, month, day] = String(value || "").split("-").map(Number);
    return new Date(year || 2000, (month || 1) - 1, day || 1, 12, 0, 0);
  }
  function dateString(value) {
    const d = value instanceof Date ? value : dateObject(value);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function formatDate(value, options) {
    return new Intl.DateTimeFormat(locale(), options || { weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(dateObject(value));
  }
  function addDays(value, amount) {
    const d = dateObject(value);
    d.setDate(d.getDate() + amount);
    return dateString(d);
  }
  function shortDay(value) {
    return new Intl.DateTimeFormat(locale(), { weekday: "short" }).format(dateObject(value));
  }
  function formatDuration(seconds) {
    const n = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(n / 3600), minutes = Math.floor((n % 3600) / 60);
    if (hours) return tr(`${number(hours)} ساعت${minutes ? ` و ${number(minutes)} دقیقه` : ""}`, `${hours}h ${String(minutes).padStart(2, "0")}m`);
    return tr(`${number(minutes)} دقیقه`, `${minutes} min`);
  }
  function formatClock(seconds) {
    const n = Math.max(0, Math.floor(Number(seconds) || 0));
    const hours = Math.floor(n / 3600), minutes = Math.floor((n % 3600) / 60), rest = n % 60;
    const pad = x => String(x).padStart(2, "0");
    return `${pad(hours)}:${pad(minutes)}:${pad(rest)}`;
  }
  function timeMinutes(value) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || ""));
    return match ? Number(match[1]) * 60 + Number(match[2]) : 24 * 60;
  }
  function readModel() {
    const api = services();
    if (!api?.state?.getSnapshot || !api?.dates?.today) return null;
    const today = api.dates.today();
    const data = api.state.getSnapshot() || {};
    const plans = api.plans?.forDate?.(today) || [];
    const tasks = api.tasks?.forDate?.(today) || [];
    const sessions = api.sessions?.all?.() || data.sessions || [];
    const timer = api.timer?.getSnapshot?.() || null;
    const testRows = api.reports?.getTestRows?.() || [];
    const todayTests = testRows.find(row => row.date === today) || { count: 0, statuses: {} };
    const reviewSnapshot = api.review?.getSnapshot?.() || { items: [] };
    const reviewItems = Array.isArray(reviewSnapshot.items) ? reviewSnapshot.items : [];
    const dueReviews = reviewItems.filter(item => String(item.dueDate || today) <= today);
    const goalMinutes = Math.max(30, Math.min(960, Number(data.goals?.focusDailyMinutesV68 ?? data.goals?.dailyStudyMinutes) || 180));
    const daySessions = sessions.filter(item => item && item.date === today);
    const savedSeconds = daySessions.reduce((sum, item) => sum + (Number(item.duration) || 0), 0);
    const timerDate = timer?.firstStartedAt ? dateString(new Date(timer.firstStartedAt)) : null;
    const liveSeconds = timer && timerDate === today ? Number(timer.elapsedSeconds) || 0 : 0;
    const studySeconds = savedSeconds + liveSeconds;
    const start = addDays(today, -6);
    const weekSessions = sessions.filter(item => item && item.date >= start && item.date <= today);
    const weekSavedSeconds = weekSessions.reduce((sum, item) => sum + (Number(item.duration) || 0), 0);
    const weekSeconds = weekSavedSeconds + liveSeconds;
    const weekDays = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(start, index);
      const saved = weekSessions.filter(item => item.date === date).reduce((sum, item) => sum + (Number(item.duration) || 0), 0);
      const seconds = saved + (date === today ? liveSeconds : 0);
      return { date, seconds, label: shortDay(date) };
    });
    let events = [];
    try { events = api.calendar?.getEvents?.({ from: today, to: addDays(today, 14) }) || []; } catch (_) {}
    events = events.filter(event => event && event.date >= today).sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(0, 3);
    let subjects = [];
    try { subjects = api.catalog?.getSubjects?.() || []; } catch (_) {}
    subjects = [...new Set(subjects.map(item => typeof item === "string" ? item : item?.name).filter(Boolean))].slice(0, 8);
    const plansSorted = plans.slice().sort((a, b) => Number(!!a.timeFlexible) - Number(!!b.timeFlexible) || timeMinutes(a.start) - timeMinutes(b.start));
    const tasksSorted = tasks.slice().sort((a, b) => {
      const rank = value => value === "high" ? 0 : value === "normal" ? 1 : value === "later" ? 2 : 1;
      return Number(!!a.done) - Number(!!b.done) || rank(a.priority) - rank(b.priority);
    });
    const progress = goalMinutes ? Math.min(100, Math.round(studySeconds / (goalMinutes * 60) * 100)) : 0;
    return {
      api, today, data, plans: plansSorted, tasks: tasksSorted, sessions: daySessions,
      timer, liveSeconds, studySeconds, goalMinutes, progress, tests: todayTests,
      reviewItems, dueReviews, weekDays, weekSeconds, events, subjects,
      taskDone: tasks.filter(item => item.done).length,
      planDone: plans.filter(item => item.done).length,
      openTasks: tasks.filter(item => !item.done)
    };
  }
  function quoteFor(today) {
    const quotes = [
      ["پیشرفت، حاصل قدم‌های کوچک و پیوسته است.", "Progress is built from small, consistent steps."],
      ["امروز فقط قدم بعدی را روشن کن.", "Make the next step clear today."],
      ["یادگیری عمیق، از توجه به یک مسئله آغاز می‌شود.", "Deep learning begins by giving one problem your attention."],
      ["قرار نیست همه‌چیز را یک‌باره انجام بدهی.", "You do not have to do everything at once."],
      ["هر بار که برمی‌گردی و ادامه می‌دهی، قوی‌تر می‌شوی.", "Every time you return and continue, you grow stronger."],
      ["یک شروع کوچک می‌تواند مسیر یک روز را تغییر دهد.", "A small beginning can change the direction of a day."],
      ["برای فهمیدن، گاهی یک پرسش خوب از ده پاسخ سریع ارزشمندتر است.", "One thoughtful question can be worth more than ten quick answers."],
      ["اشتباه، پایان یادگیری نیست؛ بخشی از نقشهٔ آن است.", "A mistake is not the end of learning; it is part of its map."],
      ["به‌جای عجله، به هر مسئله فرصت روشن‌شدن بده.", "Give each problem room to become clear instead of rushing."],
      ["پیشرفت را با دیروز خودت بسنج، نه با مسیر دیگران.", "Measure progress against yesterday, not someone else's path."],
      ["تمرکز از انتخاب یک کار روشن در همین لحظه شروع می‌شود.", "Focus begins by choosing one clear task for this moment."],
      ["استراحت آگاهانه به ذهن فرصت می‌دهد آموخته‌ها را مرتب کند.", "Intentional rest gives the mind room to organize what it has learned."],
      ["هر بار که چیزی را توضیح می‌دهی، فهمت را عمیق‌تر می‌کنی.", "Each time you explain an idea, you deepen your understanding."],
      ["اگر راهی جواب نداد، روش را عوض کن؛ ارزش هدفت را نه.", "When an approach fails, change the method, not the value of the goal."],
      ["امروز لازم نیست کامل باشد؛ کافی است یک قدم واقعی برداری.", "Today does not need to be perfect; one real step is enough."],
      ["کنجکاوی را حفظ کن؛ یادگیری با دیدن چیزهای تازه زنده می‌ماند.", "Protect your curiosity; learning stays alive through discovery."],
      ["یک مبحث سخت را به پرسش‌های کوچک‌تر تقسیم کن.", "Break a difficult topic into smaller, answerable questions."],
      ["پایداری یعنی بعد از مکث، دوباره با انتخاب خودت ادامه بدهی.", "Consistency means choosing to return after a pause."],
      ["به کیفیت توجهت اهمیت بده، نه فقط به مدت زمان مطالعه.", "Value the quality of your attention, not only the hours studied."],
      ["هر صفحه می‌تواند ایده‌ای تازه به دانسته‌هایت اضافه کند.", "Every page can add a new idea to what you know."],
      ["یادداشت کوتاه امروز، می‌تواند مرور فردا را آسان‌تر کند.", "A brief note today can make tomorrow's review easier."],
      ["وقتی حواست پرت شد، بدون سرزنش دوباره به کار برگرد.", "When attention wanders, return to the task without blame."],
      ["هدف روشن، تصمیم بعدی را ساده‌تر می‌کند.", "A clear purpose makes the next decision easier."],
      ["یادگیری مسابقه نیست؛ ساختن توانایی در طول زمان است.", "Learning is not a race; it is a skill built over time."],
      ["برای پرسیدن سؤال‌های بهتر، به خودت زمان بده.", "Give yourself time to ask better questions."],
      ["کارهای کوچکِ انجام‌شده، پایهٔ تغییرهای بزرگ‌اند.", "Small completed actions are the foundation of meaningful change."],
      ["فهم عمیق از ارتباط‌دادن ایده‌ها به یکدیگر شکل می‌گیرد.", "Deep understanding grows by connecting ideas."],
      ["یک بار دیگر مرورکردن، می‌تواند جزئیات مهمی را آشکار کند.", "One more thoughtful review can reveal important details."],
      ["لازم نیست همهٔ مسیر را ببینی؛ قدم بعدی را پیدا کن.", "You do not need to see the whole path; find the next step."],
      ["هر روز می‌توانی روشی بهتر برای یادگرفتن کشف کنی.", "Each day is a chance to discover a better way to learn."],
      ["به ذهن فرصت بده تا میان اطلاعات، ارتباط پیدا کند.", "Give your mind time to find connections between information."],
      ["پیشرفت آرام هم پیشرفت است؛ آن را نادیده نگیر.", "Quiet progress is still progress; do not overlook it."],
      ["وقتی مسئله‌ای دشوار است، کنجکاوی را جایگزین ترس کن.", "When a problem is difficult, let curiosity replace fear."],
      ["اول بفهم، بعد حفظ کن؛ معنا ماندگارتر از تکرار تنهاست.", "Understand first, then memorize; meaning lasts longer than repetition alone."],
      ["یک برنامهٔ قابل‌اجرا از برنامه‌ای شلوغ و ناتمام بهتر است.", "A workable plan is better than an overloaded, unfinished plan."],
      ["هر جلسهٔ مطالعه را با یک هدف کوچک و مشخص آغاز کن.", "Begin each study session with one small, specific goal."],
      ["از خودت انتظار یادگیری داشته باش، نه بی‌نقص‌بودن.", "Expect learning from yourself, not perfection."],
      ["پرسش‌های امروز، پایهٔ پاسخ‌های دقیق‌تر فردا هستند.", "Today's questions are the foundation of tomorrow's clearer answers."],
      ["وقتی چیزی را نمی‌فهمی، همان‌جا نقطهٔ شروع کشف است.", "Not understanding something can be the starting point of discovery."],
      ["زمانی را برای مرور بگذار تا دانسته‌هایت پیوند بخورند.", "Make room for review so your knowledge can connect."],
      ["ذهن با تمرین و بازخورد، راه‌های تازه می‌سازد.", "With practice and feedback, the mind builds new paths."],
      ["به یک قدم خوب اجازه بده جای انتظار برای شرایط بی‌نقص را بگیرد.", "Let one good step replace waiting for perfect conditions."],
      ["گاهی بهترین تصمیم، ساده‌ترکردن فهرست کارهاست.", "Sometimes the best decision is to simplify the task list."],
      ["چیزی را که امروز یاد گرفتی، با زبان خودت توضیح بده.", "Explain something you learned today in your own words."],
      ["مسیر تو با انتخاب‌های کوچک و تکرارشونده ساخته می‌شود.", "Your path is shaped by small choices repeated over time."],
      ["هر مکثی می‌تواند فرصتی برای تنظیم دوبارهٔ مسیر باشد.", "A pause can be an opportunity to realign your direction."],
      ["به جای چندکارگی، یک کار را با توجه کامل انجام بده.", "Give one task your full attention instead of multitasking."],
      ["یادگیری خوب هم به تلاش نیاز دارد و هم به مهربانی با خود.", "Good learning needs both effort and patience with yourself."],
      ["امروز را به فرصتی برای فهمیدن یک چیز تازه تبدیل کن.", "Make today an opportunity to understand one new thing."],
      ["به کنجکاوی‌ات اعتماد کن و پاسخ را قدم‌به‌قدم پیدا کن.", "Trust your curiosity and work toward the answer step by step."],
      ["یک مفهوم را به زبان خودت توضیح بده؛ همین کار فهم را محکم‌تر می‌کند.", "Explain an idea in your own words; that makes understanding stronger."],
      ["به جای پرکردن زمان، برای هر جلسه یک هدف روشن انتخاب کن.", "Choose one clear goal for each session instead of simply filling the time."],
      ["پرسش خوب، راهی برای دیدن دقیق‌تر جزئیات است.", "A good question is a way to see the details more clearly."],
      ["وقتی پیشرفت را ثبت می‌کنی، مسیرت قابل‌دیدن‌تر می‌شود.", "When you record progress, your path becomes easier to see."],
      ["یک مبحث پیچیده را آرام‌آرام به بخش‌های قابل‌فهم تبدیل کن.", "Turn a complex topic into smaller pieces you can understand."],
      ["توجه کامل به یک کار، از چند کار نیمه‌تمام ارزشمندتر است.", "Giving one task your full attention is worth more than half-finishing several."],
      ["هر بار که دلیل یک پاسخ را پیدا می‌کنی، دانشت عمیق‌تر می‌شود.", "Each time you discover why an answer is right, your understanding grows deeper."],
      ["برای یادگیری ماندگار، فهم و مرور را کنار هم قرار بده.", "Pair understanding with review to make learning last."],
      ["اگر برنامه سنگین شد، آن را دوباره واقع‌بینانه تنظیم کن.", "When a plan becomes too heavy, adjust it to something realistic."],
      ["از اشتباه‌هایت سرنخ بگیر؛ آن‌ها نشان می‌دهند کجا باید دقیق‌تر شوی.", "Use mistakes as clues; they show where more attention is needed."],
      ["شروع‌کردن با یک سؤال کوچک، ذهن را وارد مسیر یادگیری می‌کند.", "Starting with one small question helps your mind enter learning mode."],
      ["پیشرفت واقعی گاهی در فهمیدن یک نکتهٔ ظریف پنهان است.", "Real progress is sometimes hidden in understanding one subtle detail."],
      ["به خودت فرصت بده میان دانسته‌های تازه ارتباط بسازی.", "Give yourself time to connect new ideas with what you already know."],
      ["یک پایان خوب برای مطالعه، مشخص‌کردن قدم بعدی است.", "A good way to finish a study session is to choose the next step."]
    ];
    const date = dateObject(today);
    const start = new Date(date.getFullYear(), 0, 1, 12, 0, 0);
    const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);
    return quotes[dayOfYear % quotes.length][isFa() ? 0 : 1];
  }
  function nextAction(model) {
    const timer = model.timer;
    if (timer) return {
      type: "timer", label: timer.running ? tr("جلسهٔ مطالعه در جریان است", "Your study session is in progress") : timer.autoPausedForGoal ? tr("جلسه به‌طور خودکار مکث کرده", "Your session is auto-paused") : tr("جلسهٔ مطالعه مکث کرده", "Your study session is paused"),
      title: timer.subject || tr("جلسهٔ مطالعه", "Study session"),
      detail: timer.running ? tr("به زمان‌سنج برگرد و جلسه‌ات را ادامه بده.", "Return to the timer and continue your session.") : tr("جلسهٔ ذخیره‌نشده‌ای وجود دارد؛ پیش از شروع جلسهٔ تازه، آن را بررسی کن.", "An unfinished session exists. Review it before starting another session."),
      button: tr("بازگشت به زمان‌سنج", "Open timer"), route: "stopwatch"
    };
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const overduePlan = model.plans.find(plan => !plan.done && !plan.timeFlexible && timeMinutes(plan.start) <= nowMinutes);
    if (overduePlan) return {
      type: "plan", id: overduePlan.id, label: tr("قدم پیشنهادی", "Suggested next step"),
      title: overduePlan.title, detail: `${overduePlan.subject || tr("عمومی", "General")} · ${formatDuration((Number(overduePlan.minutes) || 0) * 60)}`,
      button: tr("شروع این فعالیت", "Start this activity"), route: "plan"
    };
    if (model.dueReviews.length) return {
      type: "review", label: tr("مرور موعددار", "Review is due"),
      title: tr(`${number(model.dueReviews.length)} سؤال برای مرور`, `${model.dueReviews.length} questions to review`),
      detail: tr("مرور کوتاه امروز می‌تواند یادگیری قبلی را محکم‌تر کند.", "A short review today can strengthen earlier learning."),
      button: tr("شروع مرور", "Start review"), route: "review"
    };
    const highTask = model.openTasks.find(task => task.priority === "high");
    if (highTask) return {
      type: "task", id: highTask.id, label: tr("اولویت بالا", "High priority"),
      title: highTask.title, detail: highTask.subject || tr("کار امروز", "Today's task"),
      button: tr("دیدن کارها", "View tasks"), route: "tasks"
    };
    const upcomingPlan = model.plans.find(plan => !plan.done);
    if (upcomingPlan) return {
      type: "plan", id: upcomingPlan.id, label: tr("فعالیت بعدی", "Next planned activity"),
      title: upcomingPlan.title, detail: `${upcomingPlan.timeFlexible ? tr("زمان شناور", "Flexible time") : upcomingPlan.start || ""} · ${upcomingPlan.subject || tr("عمومی", "General")}`,
      button: tr("شروع این فعالیت", "Start this activity"), route: "plan"
    };
    const task = model.openTasks[0];
    if (task) return {
      type: "task", id: task.id, label: tr("قدم کوچک بعدی", "A small next step"),
      title: task.title, detail: task.subject || tr("کار امروز", "Today's task"),
      button: tr("دیدن کارها", "View tasks"), route: "tasks"
    };
    return {
      type: "test", label: tr("زمان یک تمرین کوتاه", "Time for a short practice"),
      title: tr("یک آزمون را شروع کن", "Start a practice test"),
      detail: tr("پاسخ‌ها و نتیجه‌ات در مرکز آزمون ثبت می‌شوند.", "Your answers and results are recorded in Test Center."),
      button: tr("ورود به مرکز آزمون", "Open Test Center"), route: "test"
    };
  }
  function planMarkup(plan) {
    const state = plan.done ? tr("انجام‌شده", "Done") : tr("شروع نشده", "Not started");
    const time = plan.timeFlexible ? tr("شناور", "Flexible") : plan.start || "—";
    return `<div class="v170-plan-row ${plan.done ? "is-done" : ""}">
      <span class="v170-plan-time">${escapeHTML(time)}</span>
      <span class="v170-plan-copy"><b>${escapeHTML(plan.title || tr("فعالیت مطالعه", "Study session"))}</b><small>${escapeHTML(plan.subject || tr("عمومی", "General"))} · ${escapeHTML(formatDuration((Number(plan.minutes) || 0) * 60))}</small></span>
      <span class="v170-plan-status">${state}</span>
      ${!plan.done ? `<button type="button" class="v170-row-action" data-v170-start-plan="${escapeHTML(plan.id)}" aria-label="${escapeHTML(tr("شروع ", "Start ") + (plan.title || ""))}">▶</button>` : ""}
    </div>`;
  }
  function taskMarkup(task) {
    return `<label class="v170-task-row ${task.done ? "is-done" : ""}">
      <input type="checkbox" data-v170-task="${escapeHTML(task.id)}" ${task.done ? "checked" : ""} aria-label="${escapeHTML(tr("انجام شد: ", "Complete: ") + (task.title || ""))}">
      <span><b>${escapeHTML(task.title || tr("کار جدید", "New task"))}</b><small>${escapeHTML(task.subject || tr("عمومی", "General"))}</small></span>
      ${task.priority === "high" && !task.done ? `<em>${tr("مهم", "High")}</em>` : ""}
    </label>`;
  }
  function render(model) {
    const action = nextAction(model);
    const maxWeek = Math.max(1, ...model.weekDays.map(day => day.seconds));
    const status = model.timer?.running ? tr("در حال مطالعه", "Studying now") : model.timer?.autoPausedForGoal ? tr("مکث خودکار", "Auto-paused") : model.timer ? tr("جلسه مکث کرده", "Session paused") : tr("آمادهٔ شروع", "Ready when you are");
    const testStatuses = model.tests.statuses || {};
    const testCount = Number(model.tests.count) || 0;
    const testAccuracy = (Number(testStatuses.correct) || 0) + (Number(testStatuses.wrong) || 0);
    const accuracy = testAccuracy ? Math.round((Number(testStatuses.correct) || 0) / testAccuracy * 100) : null;
    const events = model.events.length ? model.events.map(event => `<div class="v170-event-row"><span class="v170-event-date">${escapeHTML(formatDate(event.date, { month: "short", day: "numeric" }))}</span><span><b>${escapeHTML(event.title || tr("رویداد", "Event"))}</b><small>${escapeHTML(event.note || "")}</small></span></div>`).join("") : `<div class="v170-empty">${tr("رویداد نزدیکی ثبت نشده است.", "No upcoming events have been added.")}</div>`;
    const tasks = model.tasks.slice(0, 5).map(taskMarkup).join("");
    const plans = model.plans.length ? model.plans.slice(0, 5).map(planMarkup).join("") : `<div class="v170-empty">${tr("برای امروز هنوز فعالیتی برنامه‌ریزی نشده است.", "No activities are planned for today yet.")}</div>`;
    const subjects = model.subjects.map((subject, index) => `<button type="button" class="v170-subject-chip" data-v170-start-subject="${escapeHTML(subject)}"><span>${["◉", "◇", "△", "□", "✳", "○", "⌁", "✦"][index % 8]}</span>${escapeHTML(subject)}</button>`).join("");
    const bars = model.weekDays.map(day => `<div class="v170-week-day" title="${escapeHTML(formatDate(day.date))} · ${escapeHTML(formatDuration(day.seconds))}"><div class="v170-week-track"><i style="height:${Math.max(day.seconds ? 4 : 0, day.seconds / maxWeek * 100)}%"></i></div><small>${escapeHTML(day.label)}</small></div>`).join("");
    root.innerHTML = `
      <div class="v170-home-head">
        <div class="v170-home-heading"><span class="v170-eyebrow">STUDY OS · TODAY</span><h1>${tr("امروز، با یک قدم شروع کن", "Make today count, one step at a time")}</h1><p>${escapeHTML(formatDate(model.today))} · ${tr("یک نگاه روشن به برنامه و پیشرفتت", "A clear view of today's plan and progress")}</p></div>
        <div class="v170-head-actions"><button type="button" class="v170-secondary-button" data-v170-route="calendar">▦ <span>${tr("تقویم", "Calendar")}</span></button><button type="button" class="v170-secondary-button" data-v170-route="reports">▥ <span>${tr("گزارش‌ها", "Reports")}</span></button></div>
      </div>
      <section class="v170-hero-grid" aria-label="${escapeHTML(tr("تمرکز و قدم بعدی", "Focus and next step"))}">
        <article class="v170-focus-panel">
          <div class="v170-panel-top"><span>${tr("تمرکز امروز", "Today's focus")}</span><span class="v170-live-state ${model.timer?.running ? "is-live" : ""}"><i></i>${status}</span></div>
          <div class="v170-focus-main"><div class="v170-progress-ring" style="--v170-progress:${model.progress}%" role="progressbar" aria-label="${escapeHTML(tr("پیشرفت هدف روزانه", "Daily goal progress"))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${model.progress}"><div><strong>${model.progress}<small>٪</small></strong><span>${tr("از هدف", "of goal")}</span></div></div>
            <div class="v170-focus-copy"><strong>${formatClock(model.studySeconds)}</strong><span>${tr("زمان مطالعهٔ ثبت‌شده امروز", "Study time recorded today")}</span><div class="v170-goal-line"><i style="width:${model.progress}%"></i></div><small>${model.progress >= 100 ? tr("به هدف روزانه رسیدی", "Daily goal reached") : tr(`${number(Math.max(0, model.goalMinutes - Math.floor(model.studySeconds / 60)))} دقیقه تا هدف`, `${Math.max(0, model.goalMinutes - Math.floor(model.studySeconds / 60))} min to your goal`)}</small></div>
          </div>
          <div class="v170-focus-footer"><span>${tr("هدف روزانه", "Daily goal")}: ${escapeHTML(formatDuration(model.goalMinutes * 60))}</span><button type="button" class="v170-primary-button" data-v170-action="start-timer">${model.timer ? tr("بازگشت به زمان‌سنج", "Open timer") : tr("شروع مطالعه", "Start studying")} <span>▶</span></button></div>
        </article>
        <article class="v170-next-panel">
          <div class="v170-panel-top"><span>${action.label}</span><span class="v170-next-mark">✦</span></div>
          <div class="v170-next-content"><span class="v170-next-icon">${action.type === "review" ? "↻" : action.type === "task" ? "☷" : action.type === "timer" ? "◷" : action.type === "test" ? "▣" : "▦"}</span><h2>${escapeHTML(action.title)}</h2><p>${escapeHTML(action.detail)}</p></div>
          <div class="v170-next-footer"><button type="button" class="v170-primary-button" data-v170-next="${escapeHTML(action.route)}" ${action.type === "plan" ? `data-v170-plan-id="${escapeHTML(action.id)}"` : ""}>${escapeHTML(action.button)} <span>←</span></button><button type="button" class="v170-link-button" data-v170-route="planning">${tr("برنامه‌ریزی", "Planning")}</button></div>
        </article>
      </section>
      <section class="v170-stat-grid" aria-label="${escapeHTML(tr("خلاصهٔ امروز", "Today's summary"))}">
        <button type="button" class="v170-stat-card" data-v170-route="test-center"><span class="v170-stat-icon tone-blue">✓</span><span><small>${tr("تست‌های امروز", "Tests today")}</small><b>${number(testCount)}</b><em>${accuracy == null ? tr("هنوز نتیجه‌ای ثبت نشده", "No results recorded yet") : tr(`دقت ${number(accuracy)}٪`, `${accuracy}% accuracy`)}</em></span></button>
        <button type="button" class="v170-stat-card" data-v170-route="tasks"><span class="v170-stat-icon tone-amber">☷</span><span><small>${tr("کارهای انجام‌شده", "Tasks completed")}</small><b>${number(model.taskDone)} <i>/ ${number(model.tasks.length)}</i></b><em>${tr("فهرست امروز", "Today's checklist")}</em></span></button>
        <button type="button" class="v170-stat-card" data-v170-route="review"><span class="v170-stat-icon tone-violet">↻</span><span><small>${tr("مرورهای رسیده", "Reviews due")}</small><b>${number(model.dueReviews.length)}</b><em>${tr("از سؤال‌های نشان‌دار و نادرست", "Flagged and incorrect questions")}</em></span></button>
        <button type="button" class="v170-stat-card" data-v170-route="planning"><span class="v170-stat-icon tone-teal">▦</span><span><small>${tr("فعالیت‌های برنامه", "Planned activities")}</small><b>${number(model.planDone)} <i>/ ${number(model.plans.length)}</i></b><em>${tr("برنامهٔ امروز", "Today's plan")}</em></span></button>
      </section>
      <section class="v170-content-grid">
        <article class="v170-surface-panel"><header class="v170-section-header"><div><span class="v170-eyebrow">TODAY PLAN</span><h2>${tr("برنامهٔ امروز", "Today's plan")}</h2><small>${number(model.plans.length)} ${tr("فعالیت برنامه‌ریزی‌شده", "planned activities")}</small></div><button type="button" class="v170-link-button" data-v170-route="planning">${tr("مشاهدهٔ همه", "View all")} ←</button></header><div class="v170-plan-list">${plans}</div></article>
        <article class="v170-surface-panel"><header class="v170-section-header"><div><span class="v170-eyebrow">YOUR CHECKLIST</span><h2>${tr("کارهای امروز", "Today's tasks")}</h2><small>${number(model.taskDone)} ${tr("از", "of")} ${number(model.tasks.length)} ${tr("انجام شده", "completed")}</small></div><button type="button" class="v170-link-button" data-v170-route="tasks">${tr("همهٔ کارها", "All tasks")} ←</button></header><div class="v170-task-list">${tasks || `<div class="v170-empty">${tr("فهرست امروز خالی است.", "Your checklist is clear for today.")}</div>`}</div><div class="v170-task-progress"><span><i style="width:${model.tasks.length ? model.taskDone / model.tasks.length * 100 : 0}%"></i></span><small>${model.tasks.length ? number(Math.round(model.taskDone / model.tasks.length * 100)) : "۰"}٪</small></div></article>
      </section>
      <section class="v170-lower-grid">
        <article class="v170-surface-panel"><header class="v170-section-header"><div><span class="v170-eyebrow">LAST 7 DAYS</span><h2>${tr("ریتم مطالعه", "Study rhythm")}</h2><small>${formatDuration(model.weekSeconds)} ${tr("در هفت روز اخیر", "over the last seven days")}</small></div><button type="button" class="v170-link-button" data-v170-route="reports">${tr("تحلیل کامل", "Full analysis")} ←</button></header><div class="v170-week-chart">${bars}</div></article>
        <article class="v170-surface-panel"><header class="v170-section-header"><div><span class="v170-eyebrow">UP NEXT</span><h2>${tr("رویدادهای پیش‌رو", "Coming up")}</h2><small>${tr("دو هفتهٔ آینده", "Next two weeks")}</small></div><button type="button" class="v170-link-button" data-v170-route="calendar">${tr("تقویم", "Calendar")} ←</button></header><div class="v170-event-list">${events}</div></article>
      </section>
      <section class="v170-quick-start"><div><span class="v170-eyebrow">QUICK START</span><h2>${tr("شروع سریع مطالعه", "Start studying quickly")}</h2><p>${tr("درس را انتخاب کن؛ زمان‌سنج آماده است.", "Choose a subject and the timer is ready.")}</p></div><div class="v170-subject-list">${subjects || `<button type="button" class="v170-subject-chip" data-v170-start-subject="${escapeHTML(tr("عمومی", "General"))}">${tr("عمومی", "General")}</button>`}</div></section>
      <footer class="v170-quote"><span aria-hidden="true">✦</span><p>${escapeHTML(quoteFor(model.today))}</p><small>${tr("جملهٔ امروز", "DAILY NOTE")}</small><button type="button" class="v170-quote-copy" data-v170-copy-quote title="${tr("کپی جملهٔ امروز", "Copy today's note")}" aria-label="${tr("کپی جملهٔ امروز", "Copy today's note")}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg><span>${tr("کپی جمله", "Copy quote")}</span></button></footer>
      <div class="v170-live-announcement" aria-live="polite" data-v170-announcement></div>`;
    bind();
  }
  function navigate(route) {
    const dashboard = shell();
    if (dashboard?.go) return dashboard.go(route);
    const aliases = { "test-center": "test", "cloud-space": "cloud", "study-assistant": "assistant", "manual-entry": "manual" };
    return window.StudyOSAppShellV148?.navigate?.(aliases[route] || route, { source: "home-dashboard-v170" });
  }
  function startTimer(subject, plan) {
    const api = services();
    const current = api?.timer?.getSnapshot?.();
    if (current) { navigate("timer"); return; }
    const preferences = api?.timer?.getPreferences?.() || {};
    const config = {
      subject: subject || plan?.subject || api?.catalog?.getSubjects?.()?.[0] || tr("عمومی", "General"),
      targetSeconds: Number(plan?.minutes) > 0 ? Number(plan.minutes) * 60 : Number(preferences.selectedGoal) || 3600,
      kind: plan?.kind || "study"
    };
    if (plan?.id) { config.planId = plan.id; config.planTitle = plan.title; }
    try { api?.timer?.start?.(config); } catch (error) { console.error("Study OS Home could not start the timer.", error); }
    navigate("timer");
  }
  function bind() {
    if (!root || root.dataset.v170Bound === "true") return;
    root.dataset.v170Bound = "true";
    root.addEventListener("click", event => {
      const model = currentModel;
      if (!model) return;
      const quoteCopyButton = event.target.closest("[data-v170-copy-quote]");
      if (quoteCopyButton) {
        const quote = $(".v170-quote p", root)?.textContent?.trim() || "";
        const announcement = $("[data-v170-announcement]", root);
        if (!quote || !announcement) return;
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
          announcement.textContent = tr("دسترسی کپی در این مرورگر فعال نیست.", "Clipboard access is unavailable in this browser.");
          return;
        }
        navigator.clipboard.writeText(quote).then(() => {
          announcement.textContent = tr("جملهٔ امروز کپی شد.", "Today's note was copied.");
          quoteCopyButton.classList.add("is-copied");
          quoteCopyButton.setAttribute("aria-label", tr("جمله کپی شد", "Quote copied"));
          const label = quoteCopyButton.querySelector("span");
          if (label) label.textContent = tr("کپی شد", "Copied");
        }).catch(() => {
          announcement.textContent = tr("کپی انجام نشد؛ دوباره تلاش کن.", "Copy failed. Please try again.");
        });
        return;
      }
      const routeButton = event.target.closest("[data-v170-route]");
      if (routeButton) { navigate(routeButton.dataset.v170Route); return; }
      const subjectButton = event.target.closest("[data-v170-start-subject]");
      if (subjectButton) { startTimer(subjectButton.dataset.v170StartSubject); return; }
      const planButton = event.target.closest("[data-v170-start-plan]");
      if (planButton) {
        const plan = model.plans.find(item => String(item.id) === String(planButton.dataset.v170StartPlan));
        if (plan) startTimer(plan.subject, plan);
        return;
      }
      const nextButton = event.target.closest("[data-v170-next]");
      if (nextButton) {
        const nextRoute = nextButton.dataset.v170Next;
        if (nextRoute === "plan") {
          const plan = model.plans.find(item => String(item.id) === String(nextButton.dataset.v170PlanId));
          if (plan) startTimer(plan.subject, plan);
        } else if (nextRoute === "timer") navigate("timer");
        else navigate(nextRoute);
        return;
      }
      const actionButton = event.target.closest("[data-v170-action]");
      if (actionButton?.dataset.v170Action === "start-timer") startTimer(model.subjects[0]);
    });
    root.addEventListener("change", event => {
      const model = currentModel;
      const checkbox = event.target.closest("[data-v170-task]");
      if (!checkbox || !model) return;
      const wasChecked = checkbox.checked;
      const result = services()?.tasks?.setDone?.(checkbox.dataset.v170Task, wasChecked, model.today);
      const announcement = $("[data-v170-announcement]", root);
      if (result?.ok) {
        if (announcement) announcement.textContent = tr("وضعیت کار ذخیره شد.", "Task status saved.");
        queueRefresh(180);
      } else {
        checkbox.checked = !wasChecked;
        if (announcement) announcement.textContent = tr("ذخیرهٔ تغییر انجام نشد. دوباره تلاش کن.", "The change was not saved. Please try again.");
      }
    });
  }
  function mount() {
    const panel = $("#sPanel");
    if (!panel || !document.body.classList.contains("study-os-active-v63")) return false;
    root = document.createElement("section");
    root.className = "study-home-v170";
    root.setAttribute("aria-label", tr("صفحهٔ امروز Study OS", "Study OS Today dashboard"));
    panel.innerHTML = "";
    panel.appendChild(root);
    refresh();
    startLiveRefresh();
    return true;
  }
  function refresh() {
    if (!root || !root.isConnected || !document.body.classList.contains("study-os-active-v63")) return false;
    const model = readModel();
    if (!model) {
      root.innerHTML = `<div class="v170-load-error" role="alert">${tr("اطلاعات صفحهٔ امروز در دسترس نیست. یک‌بار صفحه را تازه‌سازی کن.", "Today's data is unavailable. Please refresh the page.")}</div>`;
      return false;
    }
    currentModel = model;
    render(model);
    return true;
  }
  function queueRefresh(delay) {
    if (refreshQueued) return;
    refreshQueued = true;
    const run = () => {
      refreshQueued = false;
      if (document.hidden || !root?.isConnected) return;
      const active = document.activeElement;
      if (active && root.contains(active) && active.matches("input,textarea,select,[contenteditable='true']")) return;
      refresh();
    };
    if (delay) window.setTimeout(run, delay);
    else requestAnimationFrame(run);
  }
  function register() {
    const dashboard = shell();
    if (!dashboard?.setHomeRenderer) return false;
    dashboard.setHomeRenderer({ mount, refresh });
    return true;
  }
  function bindEvents() {
    ["studyos:study:plans-changed", "studyos:study:tasks-changed", "studyos:study:calendar-changed", "studyos:test-center:data-changed", "studyos:cloud-data-updated", "studyos:cloud-exam-updated", "studyos:study:external-tests-changed"].forEach(name => window.addEventListener(name, () => queueRefresh(120)));
    document.addEventListener("studyos:language-changed", () => queueRefresh(120));
    window.addEventListener("storage", event => {
      if (["pasokhBargStudyOS_v2", "pasokhBargDigitalV2"].includes(event.key)) queueRefresh(120);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { if (intervalId) window.clearInterval(intervalId); intervalId = 0; }
      else { queueRefresh(50); startLiveRefresh(); }
    });
  }
  function startLiveRefresh() {
    if (intervalId || document.hidden || !root?.isConnected) return;
    intervalId = window.setInterval(() => {
      if (document.hidden || !root?.isConnected) {
        window.clearInterval(intervalId);
        intervalId = 0;
        return;
      }
      if (document.body.classList.contains("study-os-active-v63")) refresh();
    }, 15000);
  }

  const api = Object.freeze({ version: "170.0.0", mount, refresh, readModel, navigate });
  window.StudyOSHomeDashboardV170 = api;
  bindEvents();
  register();
  startLiveRefresh();
})();
