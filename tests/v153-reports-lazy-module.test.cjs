'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const core = read('study-space-core-v122.js');
const shell = read('study-os-app-shell-v154.js');
const moduleSource = read('reports-module-v153.js');

function bootShell(hash = '') {
  const listeners = Object.create(null);
  const location = { pathname: '/', search: '', hash };
  const appended = [];
  const head = {
    appendChild(node) { node.parentNode = head; appended.push(node); queueMicrotask(() => node.onload?.()); return node; },
    removeChild(node) { node.parentNode = null; }
  };
  const document = {
    head,
    createElement(tag) { return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } }; },
    addEventListener() {}
  };
  const window = {
    location,
    history: {
      pushState(state, title, url) { location.hash = '#' + String(url).split('#')[1]; },
      replaceState(state, title, url) { location.hash = '#' + String(url).split('#')[1]; }
    },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  };
  const context = vm.createContext({ window, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console });
  vm.runInContext(shell, context, { filename: 'study-os-app-shell-v154.js' });
  return { api: window.StudyOSAppShellV148, window, appended, context };
}

function reportServices(calls = []) {
  const totals = {
    sessions: [
      { id: 's1', date: '2026-12-02', subject: 'زیست‌شناسی', duration: 3600, createdAt: '2026-12-02T10:00:00Z', kind: 'study' }
    ],
    plans: [{ date: '2026-12-02', title: 'فصل یک', subject: 'زیست‌شناسی', minutes: 60, done: true }],
    tasks: [{ date: '2026-12-02', title: 'مرور فصل', subject: 'زیست‌شناسی', done: true }],
    tests: [{ date: '2026-12-02', count: 10, bySubject: { 'زیست‌شناسی': 10 }, bySubjectStatus: { 'زیست‌شناسی': { correct: 7, wrong: 2, blank: 1 } }, statuses: { correct: 7, wrong: 2, blank: 1, answered: 0, unknown: 0 } }]
  };
  return {
    dates: {
      today: () => '2026-12-03',
      addDays(date, count) { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + count); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; },
      dateFull: value => value
    },
    catalog: { getSubjects: () => ['زیست‌شناسی', 'شیمی'] },
    reports: {
      getTotals(from, to, subject) {
        calls.push(['totals', from, to, subject]);
        return structuredClone(totals);
      },
      deleteSession(id) { calls.push(['delete', id]); return true; },
      exportExcel() { calls.push(['excel']); },
      exportCSV() { calls.push(['csv']); },
      printPDF() { calls.push(['pdf']); },
      printSevenDailyPDFs() { calls.push(['seven-pdf']); },
      exportBackup() { calls.push(['backup']); }
    }
  };
}

function bootReportsModule() {
  const calls = [];
  const elements = Object.create(null);
  const makeElement = id => ({
    id, innerHTML: '', textContent: '', value: '', checked: true, hidden: false,
    dataset: {}, onclick: null, onchange: null, classList: { toggle() {} },
    querySelectorAll(selector) {
      if (id === 'reportSessionList' && selector === '[data-delete-session]') return [deleteButton];
      return [];
    },
    insertAdjacentHTML(position, value) { this.innerHTML += value; }
  });
  const deleteButton = { dataset: { deleteSession: 's1' }, onclick: null };
  const periodButtons = [];
  const panel = makeElement('sPanel');
  panel.querySelectorAll = selector => selector === '[data-period]' ? periodButtons : [];
  elements.sPanel = panel;
  for (const id of ['reportBody','reportFrom','reportTo','reportSubject','exSessions','exPlans','exTasks','exTests','exDaily','reportSessionList','reportDailyRows','reportDailyMore','reportSessionsMore','exportExcel','exportCSV','exportPDF','exportDailyWeekPDF','exportJSON']) {
    elements[id] = makeElement(id);
  }
  elements.reportFrom.value = '2026-12-01';
  elements.reportTo.value = '2026-12-03';
  elements.reportSubject.value = 'all';
  const document = { getElementById(id) { return elements[id] || null; } };
  const window = { StudyOSStudyServicesV151: reportServices(calls), alert(message) { calls.push(['alert', message]); } };
  const context = vm.createContext({ window, document, Object, Array, String, Number, Math, Date, Set, Map, Promise, structuredClone, console });
  vm.runInContext(moduleSource, context, { filename: 'reports-module-v153.js' });
  return { module: window.StudyOSReportsModuleV153, elements, calls, deleteButton, context };
}

test('Reports module is registered for its route but absent from initial HTML and preload', () => {
  assert.match(shell, /id: "reports", path: "\/reports"[\s\S]*reports-module-v153\.js\?v=153/);
  assert.doesNotMatch(html, /<script[^>]+reports-module-v153\.js/);
  assert.doesNotMatch(html, /rel="preload"[^>]+reports-module-v153\.js/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /'\.\/reports-module-v153\.js\?v=153'/);
});

test('Reports code loads only on report navigation and aliases share one in-flight load', async () => {
  const { api, appended, window } = bootShell();
  await api.loadModule('library');
  assert.equal(appended.length, 1);
  assert.match(appended[0].src, /dashboard-library-v150\.js\?v=150$/);
  const first = api.loadModule('reports');
  const second = api.loadModule('reports');
  assert.equal(first, second);
  const module = await first;
  assert.equal(module.id, 'reports');
  assert.equal(appended.length, 2);
  assert.match(appended[1].src, /reports-module-v153\.js\?v=153$/);
  assert.equal(api.isModuleLoaded('reports'), true);
  assert.equal(window.StudyOSAppShellV153, api);
});

test('Reports renderer uses read-only report services and preserves chart, table and export controls', () => {
  const { module, elements, calls, deleteButton } = bootReportsModule();
  assert.equal(module.version, '153.0.0');
  assert.equal(module.render(), true);
  assert.match(elements.reportBody.innerHTML, /زمان مطالعه/);
  assert.match(elements.reportBody.innerHTML, /برنامه در برابر مطالعه/);
  assert.match(elements.reportBody.innerHTML, /نتیجه تست‌ها/);
  assert.match(elements.reportDailyRows.innerHTML, /۱ ساعت/);
  assert.match(elements.reportSessionList.innerHTML, /زیست‌شناسی/);
  assert.deepEqual(calls[0], ['totals', '2026-12-01', '2026-12-03', 'all']);
  deleteButton.onclick();
  elements.exportExcel.onclick();
  elements.exportCSV.onclick();
  elements.exportPDF.onclick();
  elements.exportDailyWeekPDF.onclick();
  elements.exportJSON.onclick();
  assert.ok(calls.some(x => x[0] === 'delete' && x[1] === 's1'));
  for (const action of ['excel','csv','pdf','seven-pdf','backup']) assert.ok(calls.some(x => x[0] === action), action);
});

test('Reports module has no direct data-store ownership and core delegates its renderer', () => {
  assert.doesNotMatch(moduleSource, /localStorage|pasokhBargStudyOS_v2|StudyOSV93|StudyOSV94/);
  assert.match(core, /function renderReports\(\)\{[\s\S]{0,220}StudyOSReportsModuleV153/);
  assert.doesNotMatch(core, /function renderReports\(\)\{[\s\S]{0,1200}REPORTS & ANALYTICS/);
  assert.match(core, /getTotals\(from,to,subject='all'\)/);
  assert.match(core, /deleteSession\(id\)\{const before=data\.sessions\.length;deleteSession\(id\);return data\.sessions\.length<before\}/);
  assert.match(core, /exportCSV\(\)\{return exportCSV\(\)\}/);
  assert.match(core, /exportExcel\(\)\{return exportExcel\(\)\}/);
  assert.match(core, /printPDF\(\)\{return printPDF\(\)\}/);
  assert.match(core, /exportBackup\(\)\{return fullBackup\(\)\}/);
});
