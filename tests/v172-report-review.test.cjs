'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');

function extractBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(start, -1, `missing ${startMarker}`);
  assert.notEqual(end, -1, `missing ${endMarker}`);
  return source.slice(start, end);
}

function bootCurrentShell() {
  const listeners = Object.create(null), appended = [];
  const location = { pathname: '/', search: '', hash: '' };
  const head = { appendChild(node) { node.parentNode = head; appended.push(node); queueMicrotask(() => node.onload?.()); return node; }, removeChild(node) { node.parentNode = null; } };
  const document = { head, createElement(tag) { return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } }; }, addEventListener() {} };
  const window = {
    location,
    history: { pushState(state, title, url) { location.hash = '#' + String(url).split('#')[1]; }, replaceState(state, title, url) { location.hash = '#' + String(url).split('#')[1]; } },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  };
  const context = vm.createContext({ window, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console });
  vm.runInContext(read('study-os-app-shell-v161.js'), context, { filename: 'study-os-app-shell-v161.js' });
  return { api: window.StudyOSAppShellV148, appended, window };
}

function analyticsFunction() {
  const source = read('study-space-core-v122.js');
  const block = extractBetween(source, 'function questionAnalyticsV172(', '\nfunction donut(');
  return vm.runInNewContext(`(() => { const data = { externalTests: [] }; ${block}; return questionAnalyticsV172; })()`, { Map, Set, String, Number, Array, Object, Math, Date });
}

const fixtureDB = {
  subjects: [{ id: 'bio', name: 'زیست‌شناسی' }, { id: 'chem', name: 'شیمی' }],
  books: [{ id: 'book-1', name: 'زیست جامع', subject: 'bio', chapters: [{ id: 'chapter-1', name: 'گوارش', exams: [{ id: 'exam-1', name: 'آزمون اول', questions: [] }] }] }],
  dailyTestLog: [
    { date: '2026-12-01', keys: ['exam-1:1', 'exam-1:2'], studySnapshots: { 'exam-1:1': { subjectId: 'bio', subjectName: 'زیست‌شناسی', status: 'wrong' }, 'exam-1:2': { subjectId: 'bio', subjectName: 'زیست‌شناسی', status: 'correct' } } },
    { date: '2026-12-02', keys: ['exam-1:1', 'missing-exam:1'], studySnapshots: { 'exam-1:1': { subjectId: 'bio', subjectName: 'زیست‌شناسی', status: 'blank' }, 'missing-exam:1': { subjectId: 'chem', subjectName: 'شیمی', status: 'unknown' } } }
  ]
};

function reportServices(calls) {
  const analytics = {
    totals: { attempts: 9, correct: 4, wrong: 2, blank: 2, answered: 0, unknown: 1, uniqueQuestions: 2, days: 2, graded: 6, accuracy: 67 },
    chapters: [{ subject: 'زیست‌شناسی', book: 'زیست جامع', chapter: 'گوارش', attempts: 3, correct: 1, wrong: 1, blank: 1, accuracy: 50, uniqueQuestions: 2 }],
    unclassified: [{ subject: 'شیمی', source: 'external', label: 'آزمون ثبت‌شده خارج از پاسخ‌برگ', attempts: 5, correct: 3, wrong: 1, blank: 1 }]
  };
  return {
    dates: {
      today: () => '2026-12-04',
      addDays(date, count) { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + count); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; },
      dateFull: value => value
    },
    catalog: { getSubjects: () => ['زیست‌شناسی', 'شیمی'] },
    reports: {
      getTotals(from, to, subject) { calls.push(['totals', from, to, subject]); return { sessions: [], plans: [], tasks: [], tests: [{ date: '2026-12-02', count: 9, bySubject: { 'زیست‌شناسی': 4, 'شیمی': 5 }, bySubjectStatus: {}, statuses: { correct: 4, wrong: 2, blank: 2, answered: 0, unknown: 1 } }] }; },
      getQuestionAnalytics(from, to, subject) { calls.push(['analytics', from, to, subject]); return structuredClone(analytics); },
      deleteSession(id) { calls.push(['delete', id]); return true; },
      exportExcel() { calls.push(['excel']); }, exportCSV() { calls.push(['csv']); }, printPDF() { calls.push(['pdf']); }, printSevenDailyPDFs() { calls.push(['seven-pdf']); }, exportBackup() { calls.push(['backup']); }
    },
    navigation: { setTab(tab) { calls.push(['navigate', tab]); } }
  };
}

function bootReports() {
  const calls = [], elements = Object.create(null);
  const makeElement = id => ({ id, innerHTML: '', textContent: '', value: '', checked: true, hidden: false, dataset: {}, onclick: null, onchange: null, addEventListener(type, fn) { this[`on${type}`] = fn; }, querySelectorAll() { return []; }, insertAdjacentHTML(position, value) { this.innerHTML += value; } });
  const panel = makeElement('sPanel');
  panel.querySelectorAll = () => [];
  elements.sPanel = panel;
  for (const id of ['reportBody','reportFrom','reportTo','reportSubject','exSessions','exPlans','exTasks','exTests','exDaily','reportSessionList','reportDailyRows','reportDailyMore','reportSessionsMore','exportExcel','exportCSV','exportPDF','exportDailyWeekPDF','exportJSON','reportOpenReview']) elements[id] = makeElement(id);
  elements.reportFrom.value = '2026-12-01'; elements.reportTo.value = '2026-12-04'; elements.reportSubject.value = 'all';
  const document = { getElementById: id => elements[id] || null };
  const window = { StudyOSStudyServicesV151: reportServices(calls), alert(message) { calls.push(['alert', message]); } };
  vm.runInNewContext(read('reports-module-v172.js'), { window, document, Object, Array, String, Number, Math, Date, Set, Map, Promise, structuredClone, console }, { filename: 'reports-module-v172.js' });
  return { module: window.StudyOSReportsModuleV172, calls, elements };
}

test('v172 analytics aggregates actual per-question snapshots by subject and chapter without inventing missing attribution', () => {
  const analyze = analyticsFunction();
  const external = [null, { date: '2026-12-02', subject: 'شیمی', total: 5, correct: 3, wrong: 1, blank: 1 }];
  const all = analyze('2026-12-01', '2026-12-02', 'all', structuredClone(fixtureDB), external);
  assert.deepEqual({ attempts: all.totals.attempts, correct: all.totals.correct, wrong: all.totals.wrong, blank: all.totals.blank, unknown: all.totals.unknown, accuracy: all.totals.accuracy }, { attempts: 9, correct: 4, wrong: 2, blank: 2, unknown: 1, accuracy: 67 });
  assert.equal(all.chapters.length, 1);
  assert.equal(all.chapters[0].chapter, 'گوارش');
  assert.equal(all.chapters[0].attempts, 3);
  assert.equal(all.chapters[0].uniqueQuestions, 2);
  assert.equal(all.chapters[0].accuracy, 50);
  assert.equal(all.unclassified.length, 2);
  assert.ok(all.unclassified.some(row => row.source === 'external' && row.attempts === 5));
  assert.ok(all.unclassified.some(row => row.source === 'answer-sheet' && row.attempts === 1));
  const bio = analyze('2026-12-01', '2026-12-02', 'زیست‌شناسی', structuredClone(fixtureDB), external);
  assert.equal(bio.totals.attempts, 3);
  assert.equal(bio.unclassified.length, 0);
});

test('v172 analytics handles empty ranges, legacy missing snapshots and date filters explicitly', () => {
  const analyze = analyticsFunction();
  const empty = analyze('2026-12-04', '2026-12-04', 'all', { subjects: [], books: [], dailyTestLog: [] }, []);
  assert.equal(empty.totals.attempts, 0);
  assert.equal(empty.totals.accuracy, null);
  assert.equal(empty.chapters.length, 0);
  const legacy = analyze('2026-12-01', '2026-12-01', 'all', {
    subjects: [{ id: 'bio', name: 'زیست‌شناسی' }],
    books: [{ id: 'b', name: 'کتاب', subject: 'bio', chapters: [{ id: 'c', name: 'فصل', exams: [{ id: 'e', name: 'قدیمی', questions: [] }] }] }],
    dailyTestLog: [{ date: '2026-12-01', keys: ['e:1'], studySnapshots: {} }]
  }, []);
  assert.equal(legacy.chapters[0].unknown, 1);
  assert.equal(legacy.totals.accuracy, null);
});

test('v172 Reports route loads new analysis assets lazily and service keeps the read-only facade', () => {
  const shell = read('study-os-app-shell-v161.js'), sw = read('sw.js'), html = read('index.html'), core = read('study-space-core-v122.js');
  assert.match(shell, /id: "reports", path: "\/reports"[\s\S]*?study-os-analytics-review-v172\.css\?v=172[\s\S]*?reports-module-v172\.js\?v=172/);
  assert.match(sw, /'\.\/reports-module-v172\.js\?v=172'/);
  assert.match(sw, /'\.\/study-os-analytics-review-v172\.css\?v=172'/);
  assert.doesNotMatch(html, /<script[^>]+reports-module-v172\.js/);
  assert.match(core, /getQuestionAnalytics\(from,to,subject='all'\)/);
  assert.match(core, /StudyOSReportsModuleV172\|\|window\.StudyOSReportsModuleV153/);
  assert.doesNotMatch(read('reports-module-v172.js'), /localStorage|sessionStorage|indexedDB|pasokhBargStudyOS_v2/);
});

test('v172 Reports renderer presents accuracy definition, chapter performance and unmapped results separately', () => {
  const { module, elements, calls } = bootReports();
  assert.equal(module.version, '172.0.0');
  assert.equal(module.render(), true);
  assert.match(elements.reportBody.innerHTML, /کارنامه و تحلیل مبحثی/);
  assert.match(elements.reportBody.innerHTML, /درست ÷ \(درست \+ غلط\)/);
  assert.match(elements.reportBody.innerHTML, /گوارش/);
  assert.match(elements.reportBody.innerHTML, /آزمون‌های بدون جزئیات فصل/);
  elements.reportOpenReview.onclick();
  assert.ok(calls.some(row => row[0] === 'navigate' && row[1] === 'review'));
  for (const id of ['exportExcel','exportCSV','exportPDF','exportDailyWeekPDF','exportJSON']) assert.equal(typeof elements[id].onclick, 'function', id);
});

test('v172 Review assigns transparent priorities from real question status and sorts the due list accordingly', () => {
  const source = read('review-module-v172.js');
  const priorities = extractBetween(source, '  function priorityInfo(', '  function groupItems(');
  const visible = extractBetween(source, '  function visibleItems(', '  function itemCard(');
  const { priorityInfo, visibleItems } = vm.runInNewContext(`(() => { const fa = value => String(value); const safe = value => String(value ?? ''); const state = { period: 'due', subject: 'all', book: 'all', chapter: 'all', search: '', causes: [] }; ${priorities} ${visible} return { priorityInfo, visibleItems }; })()`, { String, Number, Math, Date, Set, Map, Array });
  const items = [
    { question: 1, dueDate: '2026-12-01', isWrong: true, isBlank: false, isImportant: true, isMarked: false, lastRating: 'hard', lastReviewedAt: null },
    { question: 2, dueDate: '2026-12-04', isWrong: false, isBlank: true, isImportant: false, isMarked: false, lastReviewedAt: null },
    { question: 3, dueDate: '2026-12-04', isWrong: false, isBlank: false, isImportant: false, isMarked: true, lastReviewedAt: null },
    { question: 4, dueDate: '2026-12-05', isWrong: true, isBlank: false, isImportant: true, isMarked: false, lastReviewedAt: null }
  ];
  assert.equal(priorityInfo(items[0], '2026-12-04').level, 'high');
  assert.match(priorityInfo(items[0], '2026-12-04').detail, /غلط/);
  const due = visibleItems(items, '2026-12-04');
  assert.deepEqual(due.map(item => item.question), [1, 2, 3]);
});

test('v172 route loader fetches the new Review and Reports assets only when each route is opened', async () => {
  const { api, appended } = bootCurrentShell();
  await api.loadModule('home');
  assert.equal(appended.length, 0);
  await api.loadModule('reports');
  assert.equal(appended.length, 2);
  assert.match(appended[0].href, /study-os-analytics-review-v172\.css\?v=172$/);
  assert.match(appended[1].src, /reports-module-v172\.js\?v=172$/);
  await api.loadModule('review');
  assert.equal(appended.length, 4, 'shared v172 stylesheet is reused instead of fetched twice');
  assert.match(appended[2].href, /review-module-v155\.css\?v=155$/);
  assert.match(appended[3].src, /review-module-v172\.js\?v=172$/);
});

test('v172 Review priority cards explain their evidence and point to the original answer-sheet question', () => {
  const source = read('review-module-v172.js');
  const priorities = extractBetween(source, '  function priorityInfo(', '  function groupItems(');
  const { priorityFocusMarkup } = vm.runInNewContext(`(() => { const fa = value => String(value); const safe = value => String(value ?? '').replace(/[&<>]/g, ''); ${priorities} return { priorityFocusMarkup }; })()`, { String, Number, Math, Date, Set, Map, Array });
  const rows = [
    { examId: 'exam-1', question: 4, dueDate: '2026-12-01', isWrong: true, isBlank: false, isImportant: true, isMarked: false, lastRating: 'hard', lastReviewedAt: null, chapter: 'گوارش', subject: 'زیست‌شناسی', exam: 'آزمون فصل اول', external: false },
    { examId: null, question: 2, dueDate: '2026-12-04', isWrong: false, isBlank: true, isImportant: true, isMarked: false, lastRating: '', lastReviewedAt: null, chapter: 'پیوندها', subject: 'شیمی', exam: 'آزمون خارجی', external: true }
  ];
  const markup = priorityFocusMarkup(rows, '2026-12-04', value => value);
  assert.match(markup, /اولویت بالا/);
  assert.match(markup, /پاسخ غلط ثبت شده/);
  assert.match(markup, /data-priority-open="exam-1" data-priority-question="4"/);
  assert.match(markup, /ثبت‌شده خارج از پاسخ‌برگ/);
  assert.match(markup, /سؤال رسیده/);
});

test('v172 Review keeps the core queue and schedule as the only data owner and exposes its new lazy module', () => {
  const core = read('study-space-core-v122.js'), shell = read('study-os-app-shell-v161.js'), sw = read('sw.js'), moduleSource = read('review-module-v172.js'), css = read('study-os-analytics-review-v172.css');
  assert.match(shell, /id: "review", path: "\/review"[\s\S]*?study-os-analytics-review-v172\.css\?v=172[\s\S]*?review-module-v172\.js\?v=172/);
  assert.match(sw, /'\.\/review-module-v172\.js\?v=172'/);
  assert.match(core, /StudyOSReviewModuleV172\|\|window\.StudyOSReviewModuleV154/);
  assert.match(core, /review:Object\.freeze\([\s\S]*getSnapshot\(\)[\s\S]*rateQuestion\([\s\S]*scheduleSet\(/);
  assert.match(core, /function rateReviewQuestionV53[\s\S]*?save\(\);renderReview\(\)/);
  assert.doesNotMatch(moduleSource, /localStorage|sessionStorage|indexedDB|pasokhBargStudyOS_v2/);
  assert.match(moduleSource, /اولویت بالا/);
  assert.match(moduleSource, /ثبت‌شده خارج از پاسخ‌برگ/);
  assert.match(css, /review-priority-list-v172/);
  assert.match(css, /@media\(max-width:600px\)/);
});
