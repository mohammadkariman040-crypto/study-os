/* Study OS v173 — Library chapter-to-planning workflow.
 * Reads the existing exam database through the established StudyOSV93 API.
 * It does not own storage, migrate records, or alter the exam data contract.
 */
(() => {
  "use strict";
  if (window.StudyOSLibraryModuleV173) return;

  const $ = id => document.getElementById(id);
  const all = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const api = () => window.StudyOSV93 || null;
  const testCenter = () => window.StudyOSStudyServicesV167?.testCenter || window.StudyOSStudyServicesV166?.testCenter || window.StudyOSStudyServicesV165?.testCenter || window.StudyOSStudyServicesV164?.testCenter || null;
  const studyServices = () => window.StudyOSStudyServicesV167 || window.StudyOSStudyServicesV166 || null;
  const readExamDB = () => {
    const service = testCenter();
    if (service && typeof service.getSnapshot === "function") {
      const snapshot = service.getSnapshot();
      return { subjects: Array.isArray(snapshot?.subjects) ? snapshot.subjects : [], books: Array.isArray(snapshot?.books) ? snapshot.books : [] };
    }
    const legacy = api();
    return legacy && typeof legacy.getExamDB === "function" ? legacy.getExamDB() : null;
  };
  const isPersian = () => (document.documentElement.lang || "fa").toLowerCase().startsWith("fa");
  const tr = (persian, english) => isPersian() ? persian : english;
  const fa = value => api()?.fa ? api().fa(value) : String(value);
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

  function render() {
    const panel = $("sPanel");
    const studyAPI = api();
    if (!panel || !studyAPI) {
      if (panel) panel.innerHTML = '<section class="v106-library"><p role="alert">' + tr("اطلاعات کتابخانه در دسترس نیست. صفحه را تازه‌سازی کن.", "Library data is unavailable. Please refresh the page.") + '</p></section>';
      return false;
    }

    const db = readExamDB();
    if (!db || typeof db !== "object") {
      panel.innerHTML = '<section class="v106-library"><p role="alert">' + tr("اطلاعات کتابخانه در دسترس نیست. صفحه را تازه‌سازی کن.", "Library data is unavailable. Please refresh the page.") + '</p></section>';
      return false;
    }
    const books = Array.isArray(db.books) ? db.books : [];
    const subjects = Array.isArray(db.subjects) ? db.subjects : [];
    const subjectName = id => subjects.find(item => String(item.id) === String(id))?.name || tr("عمومی", "General");
    const bookCards = books.map(book => {
      const chapters = Array.isArray(book.chapters) ? book.chapters : [];
      const chapterRows = chapters.map(chapter => {
        const tests = Array.isArray(chapter.exams) ? chapter.exams : [];
        const testButtons = tests.map(test => {
          const questionCount = Array.isArray(test.questions)
            ? test.questions.length
            : Math.max(0, (Number(test.end) || 0) - (Number(test.start) || 1) + 1);
          return '<button type="button" class="v109-library-exam" data-v109-open-exam="' + esc(test.id) + '" title="' + tr("بازکردن این آزمون در مرکز آزمون", "Open this test in Test Center") + '">' +
            '<span class="v109-library-exam-mark" aria-hidden="true">▤</span>' +
            '<span class="v109-library-exam-copy"><b>' + esc(test.name || tr("آزمون بدون نام", "Untitled test")) + '</b><small>' + esc(fa(questionCount)) + ' ' + tr("سؤال", "questions") +
            (test.start != null && test.end != null ? ' · ' + esc(fa(test.start)) + '–' + esc(fa(test.end)) : '') + '</small></span>' +
            '</button>';
        }).join("");
        return '<details class="v109-library-chapter"><summary><span class="v109-library-chapter-mark" aria-hidden="true">▰</span><b>' +
          esc(chapter.name || tr("فصل", "Chapter")) + '</b><small>' + esc(fa(tests.length)) + ' ' + tr("آزمون", "tests") + '</small></summary>' +
          '<div class="v173-chapter-actions"><button type="button" class="v173-context-button" data-v173-plan-chapter="1" data-book-title="' + esc(book.name || tr("منبع بدون نام", "Untitled resource")) + '" data-chapter-title="' + esc(chapter.name || tr("فصل", "Chapter")) + '" data-book-subject="' + esc(book.subject || '') + '">' + tr("＋ برنامه‌ریزی مطالعهٔ این فصل", "＋ Plan study for this chapter") + '</button></div>' +
          '<div class="v109-library-exams">' + (testButtons || '<p class="v109-library-empty">' + tr("هنوز آزمونی در این فصل ثبت نشده است.", "No tests in this chapter yet.") + '</p>') + '</div></details>';
      }).join("");
      return '<article class="v106-book"><div class="v106-book-icon"><img src="study-os-four-drops.svg?v=120" alt=""></div><div class="v106-book-head"><b>' +
        esc(book.name || tr("منبع بدون نام", "Untitled resource")) + '</b><small>' + esc(subjectName(book.subject)) + ' · ' + esc(fa(chapters.length)) + ' ' + tr("فصل", "chapters") + '</small></div>' +
        '<details class="v109-book-chapters"><summary>' + tr("نمایش فصل‌ها و آزمون‌ها", "Show chapters and tests") + '</summary><div class="v109-library-chapters">' +
        (chapterRows || '<p class="v109-library-empty">' + tr("هنوز فصلی ثبت نشده است.", "No chapters have been added yet.") + '</p>') + '</div></details></article>';
    }).join("");

    panel.innerHTML = '<section class="v106-library"><header><div><small>' + tr("فضای مطالعه", "STUDY SPACE") + '</small><h1>' + tr("کتابخانه‌ی تو", "Your library") +
      '</h1><p>' + tr("منابع، فصل‌ها و آزمون‌ها؛ در یک فضای آرام و منظم.", "Your books, chapters and tests in one calm, organized space.") +
      '</p></div><img src="study-os-four-drops.svg?v=120" alt="" width="70" height="70"></header><div class="v106-library-metrics"><div><b>' + books.length +
      '</b><small>' + tr("منبع", "Books") + '</small></div><div><b>' + books.reduce((sum, book) => sum + (Array.isArray(book.chapters) ? book.chapters.length : 0), 0) +
      '</b><small>' + tr("فصل", "Chapters") + '</small></div><div><b>' + books.reduce((sum, book) => sum + (Array.isArray(book.chapters) ? book.chapters.reduce((count, chapter) => count + (Array.isArray(chapter.exams) ? chapter.exams.length : 0), 0) : 0), 0) +
      '</b><small>' + tr("آزمون", "Tests") + '</small></div></div><div class="v106-library-toolbar"><input id="v106LibrarySearch" type="search" placeholder="' +
      tr("جست‌وجوی منبع، فصل یا آزمون…", "Search books, chapters or tests…") + '"><div class="v173-library-actions"><button type="button" class="v106-primary" data-v106-route="test">' +
      tr("ورود به مرکز آزمون", "Open Test Center") + ' </button><button type="button" class="v173-context-button" data-v106-route="planning">' + tr("برنامه‌ریزی", "Planning") + '</button></div></div><p id="v173LibraryNoResults" class="v173-no-results" hidden>' + tr("موردی با این عبارت پیدا نشد.", "No matching items found.") + '</p><div class="v106-books-grid" id="v106BooksGrid">' + (bookCards ||
      '<div class="v106-library-empty"><img src="study-os-four-drops.svg?v=120" alt="" width="74"><b>' + tr("کتابخانه هنوز خالی است.", "Your library is waiting for its first book.") +
      '</b><p>' + tr("برای افزودن منابع، از مرکز آزمون یک درس، منبع و فصل بساز.", "Create a subject, book and chapter in the Test Center to get started.") + '</p></div>') + '</div></section>';

    all("[data-v106-route]", panel).forEach(button => button.addEventListener("click", () => {
      const shell = window.StudyOSAppShellV148;
      if (shell?.navigate) shell.navigate(button.dataset.v106Route, { source: "library-module" });
      else studyServices()?.navigation?.setTab?.(button.dataset.v106Route);
    }));
    all("[data-v109-open-exam]", panel).forEach(button => button.addEventListener("click", () => {
      const id = button.dataset.v109OpenExam;
      if (!id) return;
      const shell = window.StudyOSAppShellV148;
      if (!shell) return;
      shell.navigate("test-center", { source: "library-open-exam" });
      shell.loadModule("test-center").then(() => {
        // A user may switch pages while Test Center is loading; never open a stale exam behind another page.
        if (shell.getCurrent?.().id !== "test-center") return;
        window.dispatchEvent(new CustomEvent("pasokh-open-exam", { detail: { id } }));
      }).catch(error => console.error("Could not open the selected exam:", error));
    }));
    $("v106LibrarySearch")?.addEventListener("input", event => {
      const query = event.target.value.trim().toLocaleLowerCase();
      let visibleBooks = 0;
      all(".v106-book", $("v106BooksGrid")).forEach(card => {
        const bookHeader = card.querySelector(".v106-book-head")?.textContent?.toLocaleLowerCase() || "";
        const bookMatches = !query || bookHeader.includes(query);
        let visibleChapters = 0;
        all(".v109-library-chapter", card).forEach(chapter => {
          const match = !query || chapter.textContent.toLocaleLowerCase().includes(query);
          chapter.hidden = !bookMatches && !match;
          if (!bookMatches && match) chapter.open = true;
          if (match) visibleChapters++;
        });
        const hasMatch = !query || bookMatches || visibleChapters > 0;
        card.hidden = !hasMatch;
        if (hasMatch) visibleBooks++;
        const bookDetails = card.querySelector(".v109-book-chapters");
        if (query && !bookMatches && visibleChapters) bookDetails.open = true;
      });
      const noResults = $("v173LibraryNoResults");
      if (noResults) noResults.hidden = visibleBooks > 0;
    });
    all("[data-v173-plan-chapter]", panel).forEach(button => button.addEventListener("click", () => {
      const services = studyServices();
      if (!services?.plans?.create || !services?.dates) {
        window.alert?.(tr("سرویس برنامه‌ریزی در دسترس نیست.", "Planning service is unavailable.")); return;
      }
      const date = services.state?.getSelectedDate?.() || services.dates.today();
      const bookTitle = button.dataset.bookTitle || tr("منبع", "Book");
      const chapterTitle = button.dataset.chapterTitle || tr("فصل", "Chapter");
      const title = `${tr("مطالعه", "Study")}: ${bookTitle} · ${chapterTitle}`.slice(0, 180);
      const existing = services.plans.forDate?.(date) || [];
      const duplicate = existing.find(item => !item.done && item.kind === "study" && item.title === title);
      if (!duplicate) {
        const subject = subjectName(button.dataset.bookSubject || "");
        const result = services.plans.create({ date, title, kind: "study", subject, start: "08:00", timeFlexible: true, minutes: 45 });
        if (!result?.ok) {
          window.alert?.(result?.code === "persistence-failed" ? tr("ذخیره‌سازی انجام نشد؛ برنامهٔ قبلی حفظ شد.", "Could not save; existing data was preserved.") : tr("ایجاد برنامه انجام نشد.", "Could not create the plan.")); return;
        }
      }
      services.plans.selectDate?.(date);
      services.dates.setSelectedDate?.(date);
      const shell = window.StudyOSAppShellV148;
      if (shell?.navigate) shell.navigate("planning", { source: "library-chapter-plan" });
      else services.navigation?.setTab?.("planner");
    }));
    return true;
  }

  const module = Object.freeze({ version: "173.0.0", render });
  window.StudyOSLibraryV150 = module;
  window.StudyOSLibraryModuleV173 = module;
})();
