/* Study OS v154 — lazy Review presentation module.
 * Review queue calculation, spaced-repetition scheduling, persistence and exam
 * navigation remain owned by the shared core through the study-services facade.
 */
(() => {
  "use strict";
  if (window.StudyOSReviewModuleV172) return;

  const SERVICES = window.StudyOSStudyServicesV151 || window.StudyOSStudyServicesV154;
  const $ = id => document.getElementById(id);
  const panel = () => $("sPanel");
  const state = { period: "due", subject: "all", book: "all", chapter: "all", search: "", causes: [] };
  let visibleLimit = 120;
  const CAUSES = Object.freeze([
    { id: "wrong", label: "غلط", tag: "غلط" },
    { id: "blank", label: "نزده", tag: "نزده" },
    { id: "important", label: "مهم", tag: "مهم" },
    { id: "marked", label: "علامت‌دار", tag: "علامت‌دار" }
  ]);
  const fa = value => String(value).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
  const safe = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  function priorityInfo(item, today) {
    const dueDate = String(item?.dueDate || today || "");
    const dueTime = /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? new Date(`${dueDate}T12:00:00`).getTime() : NaN;
    const todayTime = /^\d{4}-\d{2}-\d{2}$/.test(String(today || "")) ? new Date(`${today}T12:00:00`).getTime() : NaN;
    const overdueDays = Number.isFinite(dueTime) && Number.isFinite(todayTime) ? Math.max(0, Math.floor((todayTime - dueTime) / 86400000)) : 0;
    const reasons = [];
    let score = 0;
    if (item?.isWrong) { score += 6; reasons.push("پاسخ غلط ثبت شده"); }
    if (item?.isBlank) { score += 5; reasons.push("سؤال نزده مانده"); }
    if (item?.isImportant) { score += 3; reasons.push("سؤال مهم علامت خورده"); }
    if (item?.isMarked) { score += 2; reasons.push("برای مرور علامت‌گذاری شده"); }
    if (item?.lastRating === "hard") { score += 2; reasons.push("در مرور قبلی سخت بوده"); }
    if (!item?.lastReviewedAt) { score += 1; reasons.push("هنوز مرور ثبت‌شده ندارد"); }
    if (overdueDays) { score += Math.min(7, overdueDays); reasons.push(`${fa(overdueDays)} روز از نوبت مرور گذشته`); }
    const level = score >= 9 ? "high" : score >= 5 ? "attention" : "normal";
    const label = level === "high" ? "اولویت بالا" : level === "attention" ? "توجه بیشتر" : "طبق نوبت";
    return { score, overdueDays, level, label, detail: reasons.length ? reasons.join(" · ") : "بر اساس زمان‌بندی مرور" };
  }

  function priorityFocusMarkup(items, today, dateLabel) {
    const due = items.filter(item => item.dueDate <= today).slice().sort((a, b) => priorityInfo(b, today).score - priorityInfo(a, today).score || String(a.dueDate).localeCompare(String(b.dueDate)));
    if (!due.length) return `<section class="review-priority-v172 is-clear"><div><b>اولویت مرور امروز</b><small>در حال حاضر سؤالِ رسیده‌ای در صف مرور وجود ندارد.</small></div><span>صف خالی است</span></section>`;
    const rows = due.slice(0, 3).map(item => {
      const priority = priorityInfo(item, today);
      const open = item.external ? `<span class="review-priority-source-v172">ثبت‌شده خارج از پاسخ‌برگ</span>` : `<button type="button" data-priority-open="${safe(item.examId)}" data-priority-question="${safe(item.question)}">بازکردن سؤال</button>`;
      return `<article class="review-priority-item-v172"><div><span class="review-priority-label-v172 ${priority.level}">${priority.label}</span><b>${safe(item.chapter || "بدون فصل")} · سؤال ${fa(item.question)}</b><small>${safe(item.subject)} · ${safe(item.exam)}</small><p>${safe(priority.detail)}</p></div>${open}</article>`;
    }).join("");
    return `<section class="review-priority-v172" aria-label="اولویت‌های پیشنهادی مرور"><div class="review-priority-head-v172"><div><b>برای شروع، این سؤال‌ها اولویت بیشتری دارند</b><small>محاسبه‌شده از نتیجهٔ پاسخ‌برگ، علامت‌ها و زمان‌بندی مرور؛ بدون ساخت دادهٔ تازه</small></div><span>${fa(due.length)} سؤال رسیده</span></div><div class="review-priority-list-v172">${rows}</div></section>`;
  }

  function groupItems(items) {
    const subjects = new Map();
    for (const item of items) {
      if (!subjects.has(item.subjectId)) subjects.set(item.subjectId, { id: item.subjectId, name: item.subject, books: new Map(), items: [] });
      const subject = subjects.get(item.subjectId);
      subject.items.push(item);
      if (!subject.books.has(item.bookId)) subject.books.set(item.bookId, { id: item.bookId, name: item.book, chapters: new Map(), items: [] });
      const book = subject.books.get(item.bookId);
      book.items.push(item);
      if (!book.chapters.has(item.chapterId)) book.chapters.set(item.chapterId, { id: item.chapterId, name: item.chapter, items: [] });
      book.chapters.get(item.chapterId).items.push(item);
    }
    return [...subjects.values()].sort((a, b) => a.name.localeCompare(b.name, "fa")).map(subject => ({
      ...subject,
      books: [...subject.books.values()].sort((a, b) => a.name.localeCompare(b.name, "fa")).map(book => ({
        ...book,
        chapters: [...book.chapters.values()].sort((a, b) => a.name.localeCompare(b.name, "fa"))
      }))
    }));
  }

  function visibleItems(items, today) {
    const query = String(state.search || "").trim().toLocaleLowerCase("fa");
    const rows = items.filter(item => {
      if (state.period === "due" && item.dueDate > today) return false;
      if (state.period === "upcoming" && item.dueDate <= today) return false;
      if (state.period === "reviewed" && !item.lastReviewedAt) return false;
      if (state.subject !== "all" && item.subjectId !== state.subject) return false;
      if (state.book !== "all" && item.bookId !== state.book) return false;
      if (state.chapter !== "all" && item.chapterId !== state.chapter) return false;
      if (state.causes.length && !state.causes.some(cause => cause === "wrong" ? item.isWrong : cause === "blank" ? item.isBlank : cause === "important" ? item.isImportant : item.isMarked)) return false;
      if (query) {
        const haystack = [item.subject, item.book, item.chapter, item.exam, item.question, ...(item.tags || [])].join(" ").toLocaleLowerCase("fa");
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
    return rows.sort((a, b) => {
      if (state.period === "upcoming") return String(a.dueDate).localeCompare(String(b.dueDate)) || priorityInfo(b, today).score - priorityInfo(a, today).score;
      if (state.period === "reviewed") return String(b.lastReviewedAt || "").localeCompare(String(a.lastReviewedAt || "")) || priorityInfo(b, today).score - priorityInfo(a, today).score;
      return priorityInfo(b, today).score - priorityInfo(a, today).score || String(a.dueDate).localeCompare(String(b.dueDate)) || Number(a.question) - Number(b.question);
    });
  }

  function itemCard(item, today, dateLabel) {
    const due = item.dueDate <= today;
    const late = item.dueDate < today;
    const dueLabel = late ? `معوق · ${safe(dateLabel(item.dueDate))}` : due ? "مرور امروز" : `نوبت بعد · ${safe(dateLabel(item.dueDate))}`;
    const tags = (item.tags || []).map(tag => `<span class="review-tag-v53 ${tag === "غلط" ? "wrong" : tag === "نزده" ? "blank" : tag === "مهم" ? "important" : "marked"}">${safe(tag)}</span>`).join("");
    const priority = priorityInfo(item, today);
    const priorityTag = `<span class="review-priority-label-v172 ${priority.level}" title="${safe(priority.detail)}">${priority.label}</span>`;
    const next = `${item.step ? `مرحله ${fa(item.step)}` : "اولین مرور"}${item.intervalDays ? ` · فاصله ${fa(item.intervalDays)} روز` : ""}`;
    return `<article class="review-question-v53 ${due ? "is-due" : ""}">
      <div class="review-q-index"><b>${fa(item.question)}</b><small>سؤال</small></div>
      <div class="review-q-info"><div class="review-tag-row-v53">${tags}${priorityTag}</div><b>${safe(item.exam)}</b><small>${safe(item.book)} · ${safe(item.chapter)}</small><span class="review-due-v53 ${late ? "late" : ""}">${dueLabel} <i>·</i> ${next}</span></div>
      <div class="review-q-actions">${item.external ? `<span class="review-scheduled-note">منبع: ${safe(item.source || item.exam)}</span>` : `<button class="os-btn subtle" data-open-review="${safe(item.examId)}" data-review-question="${safe(item.question)}" title="باز کردن همین سؤال">بازکردن سؤال </button>`}
      ${due ? `<div class="review-ratings-v53"><button class="rate-hard" data-rate-review="hard" data-review-key="${safe(item.key)}" title="سخت بود؛ فردا دوباره مرور شود">سخت بود</button><button class="rate-good" data-rate-review="good" data-review-key="${safe(item.key)}" title="یادم بود؛ فاصلهٔ معمولی">یادم بود</button><button class="rate-easy" data-rate-review="easy" data-review-key="${safe(item.key)}" title="آسان بود؛ فاصلهٔ بیشتر">آسان بود</button></div>` : `<span class="review-scheduled-note">${item.lastReviewedAt ? "آخرین مرور ثبت شده" : "زمان‌بندی شده"}</span>`}</div>
    </article>`;
  }

  function drawResults(items, today, dateLabel, allCount) {
    const results = $("reviewResultsV53");
    if (!results) return;
    const rows = visibleItems(items, today);
    const dueRows = rows.filter(item => item.dueDate <= today);
    const shown = rows.slice(0, Math.max(1, visibleLimit));
    const counter = $("reviewResultsCountV53");
    if (counter) counter.textContent = rows.length > shown.length ? `${fa(rows.length)} سؤال پیدا شد · نمایش ${fa(shown.length)} مورد` : `${fa(rows.length)} سؤال پیدا شد`;
    const plan = $("reviewPlanV53");
    if (plan) {
      plan.disabled = !dueRows.length;
      plan.title = dueRows.length ? `برنامه‌ریزی ${fa(dueRows.length)} سؤال رسیده` : "در این فهرست مرور رسیده‌ای وجود ندارد";
      plan.innerHTML = `＋ برنامه‌ریزی ${fa(dueRows.length)} مرور`;
    }
    if (!rows.length) {
      results.innerHTML = `<div class="review-empty-v53"><span>✧</span><b>${allCount ? "با این فیلترها سؤالی پیدا نشد" : "هنوز سؤالی به صف مرور اضافه نشده"}</b><small>${allCount ? "فیلترها را کمی بازتر کن یا عبارت جست‌وجو را تغییر بده." : "در پاسخ‌برگ، سؤال‌ها را مهم یا علامت‌دار کن؛ برای ثبت غلط و نزده هم کلید پاسخ آزمون را اعمال کن."}</small><button class="os-btn subtle" data-review-reset-inline>نمایش همهٔ مرورها</button></div>`;
      results.querySelector("[data-review-reset-inline]")?.addEventListener("click", () => {
        Object.assign(state, { period: "all", subject: "all", book: "all", chapter: "all", search: "", causes: [] });
        visibleLimit = 120;
        render();
      });
      return;
    }
    const groups = groupItems(shown);
    results.innerHTML = groups.map(subject => {
      const subjectDue = subject.items.filter(item => item.dueDate <= today).length;
      return `<details class="review-subject-v53" open><summary><span class="review-tree-mark">◈</span><span class="review-tree-name">${safe(subject.name)}</span><span class="review-tree-count">${fa(subject.items.length)} سؤال در این نمایش</span><span class="review-tree-due">${subjectDue ? `${fa(subjectDue)} رسیده` : "بدون مرور فوری"}</span></summary><div class="review-books-v53">${subject.books.map(book => {
        const bookDue = book.items.filter(item => item.dueDate <= today).length;
        const bookOpen = state.book === book.id || (state.subject !== "all" && subject.books.length === 1);
        return `<details class="review-book-v53" ${bookOpen ? "open" : ""}><summary><span class="review-book-icon">▤</span><b>${safe(book.name)}</b><small>${fa(book.items.length)} سؤال در این نمایش · ${fa(bookDue)} رسیده</small></summary><div class="review-chapters-v53">${book.chapters.map(chapter => {
          const chapterDue = chapter.items.filter(item => item.dueDate <= today).length;
          const chapterWrong = chapter.items.filter(item => item.isWrong).length;
          const chapterDone = chapter.items.filter(item => item.lastReviewedAt).length;
          const chapterOpen = state.chapter === chapter.id || (state.book !== "all" && book.chapters.length === 1);
          return `<details class="review-chapter-v53" ${chapterOpen ? "open" : ""}><summary><span>${safe(chapter.name)}</span><small>${fa(chapter.items.length)} سؤال در این نمایش</small><i>${chapterWrong ? `غلط ${fa(chapterWrong)}` : " "} ${chapterDue ? `· ${fa(chapterDue)} رسیده` : ""}</i><em>${fa(chapterDone)}/${fa(chapter.items.length)} مرورشده</em></summary><div class="review-chapter-items-v53">${chapter.items.map(item => itemCard(item, today, dateLabel)).join("")}</div></details>`;
        }).join("")}</div></details>`;
      }).join("")}</div></details>`;
    }).join("") + (rows.length > shown.length ? `<div class="review-more-wrap-v60"><button type="button" class="os-btn subtle" data-review-show-more>نمایش ${fa(Math.min(120, rows.length - shown.length))} سؤال دیگر · ${fa(shown.length)} از ${fa(rows.length)}</button></div>` : "");

    results.querySelectorAll("[data-open-review]").forEach(button => button.addEventListener("click", () => {
      SERVICES.review.openQuestion(button.dataset.openReview, Number(button.dataset.reviewQuestion));
    }));
    results.querySelectorAll("[data-rate-review]").forEach(button => button.addEventListener("click", () => {
      SERVICES.review.rateQuestion(button.dataset.reviewKey, button.dataset.rateReview);
    }));
    const more = results.querySelector("[data-review-show-more]");
    if (more) more.addEventListener("click", () => { visibleLimit += 120; drawResults(items, today, dateLabel, allCount); });
  }

  function render() {
    const root = panel();
    if (!root || !SERVICES?.review || !SERVICES?.dates) {
      if (root) root.innerHTML = '<section class="os-card" role="alert">سرویس مرور در دسترس نیست. صفحه را تازه‌سازی کن.</section>';
      return false;
    }
    const snapshot = SERVICES.review.getSnapshot();
    const all = Array.isArray(snapshot.items) ? snapshot.items : [];
    const today = snapshot.today || SERVICES.dates.today();
    const addDays = SERVICES.dates.addDays;
    const dateLabel = SERVICES.dates.dateLabel || (value => String(value));
    const due = all.filter(item => item.dueDate <= today);
    const overdue = all.filter(item => item.dueDate < today);
    const nextWeek = all.filter(item => item.dueDate > today && item.dueDate <= addDays(today, 7));
    const reviewed = all.filter(item => !!item.lastReviewedAt);
    const subjects = Array.isArray(snapshot.subjects) ? snapshot.subjects : [];
    const books = Array.isArray(snapshot.books) ? snapshot.books : [];
    const subjectMap = new Map(subjects.filter(subject => subject && subject.id != null).map(subject => [String(subject.id), { id: String(subject.id), name: subject.name || "درس" }]));
    all.forEach(item => { if (!subjectMap.has(String(item.subjectId))) subjectMap.set(String(item.subjectId), { id: String(item.subjectId), name: item.subject || "درس" }); });
    const subjectOptions = [...subjectMap.values()].sort((a, b) => a.name.localeCompare(b.name, "fa"));
    const bookMap = new Map(books.filter(book => state.subject === "all" || String(book.subject || "") === state.subject).map(book => [String(book.id || book.name || ""), { id: String(book.id || book.name || ""), name: book.name || "منبع" }]));
    all.filter(item => state.subject === "all" || String(item.subjectId) === state.subject).forEach(item => { if (!bookMap.has(String(item.bookId))) bookMap.set(String(item.bookId), { id: String(item.bookId), name: item.book || "منبع" }); });
    const bookOptions = [...bookMap.values()].sort((a, b) => a.name.localeCompare(b.name, "fa"));
    let selectedBookRecord = books.find(book => String(book.id || book.name || "") === state.book);
    if (state.book !== "all" && !bookOptions.some(item => item.id === state.book)) { state.book = "all"; state.chapter = "all"; }
    selectedBookRecord = books.find(book => String(book.id || book.name || "") === state.book);
    const chapterMap = new Map((selectedBookRecord?.chapters || []).map(chapter => [String(chapter.id || chapter.name || ""), { id: String(chapter.id || chapter.name || ""), name: chapter.name || "فصل" }]));
    all.filter(item => (state.book === "all" || String(item.bookId) === state.book) && (state.subject === "all" || String(item.subjectId) === state.subject)).forEach(item => { if (!chapterMap.has(String(item.chapterId))) chapterMap.set(String(item.chapterId), { id: String(item.chapterId), name: item.chapter || "فصل" }); });
    const chapterOptions = [...chapterMap.values()].sort((a, b) => a.name.localeCompare(b.name, "fa"));
    if (state.chapter !== "all" && !chapterOptions.some(item => item.id === state.chapter)) state.chapter = "all";
    const dueText = fa(due.length);

    root.innerHTML = `
      <div class="review-hero-v53"><div class="review-hero-copy"><span class="review-overline-v53">مرور هوشمند · پیوند با آزمون‌ها</span><h2>مرور؛ از ضعف تا تسلط</h2><p>اولویت هر سؤال از نتیجهٔ ثبت‌شده، نشانه‌های اهمیت و زمان‌بندی مرور به دست می‌آید؛ سپس بر اساس درس، منبع و فصل مرتب می‌شود.</p><div class="review-hero-actions"><button class="os-btn primary" data-review-focus-due>شروع از مرورهای رسیده <b>${dueText}</b></button><button class="os-btn subtle" data-review-reset>پاک‌کردن فیلترها</button></div></div><div class="review-hero-orbit"><div><strong>${dueText}</strong><small>برای مرور</small></div><i>✧</i></div></div>
      ${priorityFocusMarkup(due, today, dateLabel)}
      <div class="review-stat-grid-v53"><div class="review-stat-v53"><span>سؤال‌های رسیده</span><b>${fa(due.length)}</b><small>امروز یا عقب‌افتاده</small></div><div class="review-stat-v53"><span>عقب‌افتاده</span><b>${fa(overdue.length)}</b><small>نیازمند توجه زودتر</small></div><div class="review-stat-v53"><span>در ۷ روز آینده</span><b>${fa(nextWeek.length)}</b><small>مرورهای زمان‌بندی‌شده</small></div><div class="review-stat-v53"><span>قبلاً مرورشده</span><b>${fa(reviewed.length)}</b><small>دارای سابقهٔ مرور</small></div></div>
      <section class="os-card review-controls-v53"><div class="section-head"><h3>پیدا کردن دقیق سؤال‌ها</h3><small>فیلترها با هم کار می‌کنند</small></div><div class="review-select-grid-v53">
        <div class="control"><label for="reviewSubjectV53">درس</label><select id="reviewSubjectV53"><option value="all">همهٔ درس‌ها</option>${subjectOptions.map(item => `<option value="${safe(item.id)}" ${state.subject === item.id ? "selected" : ""}>${safe(item.name)}</option>`).join("")}</select></div>
        <div class="control"><label for="reviewBookV53">کتاب / منبع</label><select id="reviewBookV53"><option value="all">همهٔ منابع</option>${bookOptions.map(item => `<option value="${safe(item.id)}" ${state.book === item.id ? "selected" : ""}>${safe(item.name)}</option>`).join("")}</select></div>
        <div class="control"><label for="reviewChapterV53">فصل</label><select id="reviewChapterV53"><option value="all">همهٔ فصل‌ها</option>${chapterOptions.map(item => `<option value="${safe(item.id)}" ${state.chapter === item.id ? "selected" : ""}>${safe(item.name)}</option>`).join("")}</select></div>
        <div class="control review-search-v53"><label for="reviewSearchV53">جست‌وجو</label><input id="reviewSearchV53" type="search" value="${safe(state.search)}" placeholder="نام آزمون، فصل یا شماره سؤال…"></div>
      </div><div class="review-subfilters-v53"><div class="review-period-tabs-v53">${[["due", "رسیده", due.length], ["upcoming", "آینده", all.filter(item => item.dueDate > today).length], ["all", "همه", all.length], ["reviewed", "مرورشده", reviewed.length]].map(([id, label, count]) => `<button class="quick-chip ${state.period === id ? "active" : ""}" data-review-period="${id}">${label} <b>${fa(count)}</b></button>`).join("")}</div><div class="review-cause-tabs-v53">${CAUSES.map(cause => { const count = all.filter(item => (item.tags || []).includes(cause.tag)).length; return `<button class="quick-chip ${state.causes.includes(cause.id) ? "active" : ""}" data-review-cause="${cause.id}" ${count ? "" : "disabled"}>${cause.label} <small>${fa(count)}</small></button>`; }).join("")}</div></div></section>
      <div class="review-results-head-v53"><div><b id="reviewResultsCountV53"></b><small>مرتب‌شده بر اساس درس، منبع و فصل</small></div><button class="os-btn subtle" id="reviewPlanV53" data-review-plan>＋ برنامه‌ریزی مرورهای این فهرست</button></div>
      <div id="reviewResultsV53" class="review-groups-v53"></div>`;

    const reset = () => { Object.assign(state, { period: "due", subject: "all", book: "all", chapter: "all", search: "", causes: [] }); visibleLimit = 120; render(); };
    const update = key => { visibleLimit = 120; render(); };
    $("reviewSubjectV53").onchange = event => { state.subject = event.target.value; state.book = "all"; state.chapter = "all"; visibleLimit = 120; render(); };
    $("reviewBookV53").onchange = event => { state.book = event.target.value; state.chapter = "all"; visibleLimit = 120; render(); };
    $("reviewChapterV53").onchange = event => { state.chapter = event.target.value; update("chapter"); };
    $("reviewSearchV53").oninput = () => { state.search = $("reviewSearchV53").value; visibleLimit = 120; drawResults(all, today, dateLabel, all.length); };
    root.querySelectorAll("[data-review-period]").forEach(button => button.onclick = () => { state.period = button.dataset.reviewPeriod; visibleLimit = 120; render(); });
    root.querySelectorAll("[data-review-cause]").forEach(button => button.onclick = () => {
      const id = button.dataset.reviewCause;
      state.causes = state.causes.includes(id) ? state.causes.filter(value => value !== id) : [...state.causes, id];
      visibleLimit = 120;
      drawResults(all, today, dateLabel, all.length);
      root.querySelectorAll("[data-review-cause]").forEach(item => item.classList.toggle("active", state.causes.includes(item.dataset.reviewCause)));
    });
    root.querySelector("[data-review-reset]").onclick = reset;
    root.querySelector("[data-review-focus-due]").onclick = () => { Object.assign(state, { period: "due", search: "", causes: [], subject: "all", book: "all", chapter: "all" }); visibleLimit = 120; render(); };
    $("reviewPlanV53").onclick = () => SERVICES.review.scheduleSet(visibleItems(all, today));
    root.querySelectorAll("[data-priority-open]").forEach(button => button.addEventListener("click", () => {
      SERVICES.review.openQuestion(button.dataset.priorityOpen, Number(button.dataset.priorityQuestion));
    }));
    drawResults(all, today, dateLabel, all.length);
    SERVICES.review.updateNavBadge(all);
    return true;
  }

  window.StudyOSReviewModuleV172 = Object.freeze({ version: "172.0.0", render });
})();
