'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');

const modules = {
  library: ['dashboard-library-v173.js', 'StudyOSLibraryModuleV173', 'StudyOSLibraryV150'],
  planning: ['planning-module-v173.js', 'StudyOSPlanningModuleV173', 'StudyOSPlanningModuleV157'],
  tasks: ['tasks-module-v173.js', 'StudyOSTasksModuleV173', 'StudyOSTasksModuleV158'],
  calendar: ['calendar-module-v173.js', 'StudyOSCalendarModuleV173', 'StudyOSCalendarModuleV160'],
  timer: ['timer-module-v173.js', 'StudyOSTimerModuleV173', 'StudyOSTimerModuleV152']
};

test('v173 registers five learning routes as lazy modules and caches their shared CSS and scripts offline', () => {
  const shell = read('study-os-app-shell-v161.js');
  const sw = read('sw.js');
  const html = read('index.html');
  for (const [route, [file]] of Object.entries(modules)) {
    assert.match(shell, new RegExp(`id: "${route}"[\\s\\S]*?${file.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}\\?v=173`));
    assert.ok(sw.includes(`'./${file}?v=173'`), `${file} is precached`);
    assert.doesNotMatch(html, new RegExp(`<script[^>]+${file}`));
    assert.doesNotMatch(html, new RegExp(`rel="preload"[^>]+${file}`));
  }
  assert.ok(sw.includes("'./study-os-learning-workflow-v173.css?v=173'"));
  assert.match(shell, /study-os-learning-workflow-v173\.css\?v=173/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
});

test('v173 modules expose compatibility aliases without replacing their historical source files', () => {
  for (const [route, [file, modern, legacy]] of Object.entries(modules)) {
    const source = read(file);
    assert.match(source, new RegExp(`window\\.${legacy} = module`), `${route} keeps the core callback alias`);
    assert.match(source, new RegExp(`window\\.${modern} = module`), `${route} exposes its v173 module`);
    assert.doesNotMatch(source, /localStorage\.(setItem|removeItem)|sessionStorage|indexedDB|pasokhBargDigitalV2/);
  }
  assert.doesNotMatch(read('dashboard-library-v150.js'), /v173-plan-chapter/);
  assert.doesNotMatch(read('planning-module-v157.js'), /v173-planner-class/);
});

test('Library chapter action creates one core-owned study plan and routes to Planning', () => {
  const handlers = Object.create(null);
  const planButton = {
    dataset: { bookTitle: 'زیست‌شناسی', chapterTitle: 'تنظیم عصبی', bookSubject: 'bio' },
    addEventListener(type, fn) { handlers[type] = fn; }
  };
  const panel = {
    innerHTML: '',
    querySelectorAll(selector) { return selector === '[data-v173-plan-chapter]' ? [planButton] : []; }
  };
  const db = { subjects: [{ id: 'bio', name: 'زیست‌شناسی' }], books: [{ name: 'زیست‌شناسی', subject: 'bio', chapters: [{ name: 'تنظیم عصبی', exams: [] }] }] };
  const created = [];
  const calls = [];
  const plans = {
    forDate: () => created,
    create(input) { created.push({ ...input, done: false }); calls.push(['create', input]); return { ok: true }; },
    selectDate(date) { calls.push(['select', date]); }
  };
  const services = {
    testCenter: null,
    state: { getSelectedDate: () => '2026-12-04' },
    dates: { today: () => '2026-12-04', setSelectedDate: date => calls.push(['date', date]) },
    plans,
    navigation: { setTab: tab => calls.push(['tab', tab]) }
  };
  const window = {
    StudyOSV93: { getExamDB: () => db, fa: String },
    StudyOSStudyServicesV167: services,
    StudyOSAppShellV148: { navigate: (id, options) => calls.push(['navigate', id, options.source]) },
    alert: message => calls.push(['alert', message])
  };
  const document = {
    documentElement: { lang: 'fa' },
    getElementById: id => id === 'sPanel' ? panel : null
  };
  const context = vm.createContext({ window, document, console, Object, Array, String, Number, Math, CustomEvent: function () {} });
  vm.runInContext(read('dashboard-library-v173.js'), context, { timeout: 3000 });
  assert.equal(window.StudyOSLibraryModuleV173.render(), true);
  assert.match(panel.innerHTML, /data-v173-plan-chapter/);
  assert.equal(typeof handlers.click, 'function');
  handlers.click();
  handlers.click();
  assert.equal(calls.filter(call => call[0] === 'create').length, 1, 'repeated clicks do not create duplicate active chapter plans');
  assert.deepEqual(calls.filter(call => call[0] === 'navigate'), [['navigate', 'planning', 'library-chapter-plan'], ['navigate', 'planning', 'library-chapter-plan']]);
  assert.equal(created[0].kind, 'study');
  assert.equal(created[0].minutes, 45);
  assert.equal(created[0].timeFlexible, true);
  assert.equal(created[0].subject, 'زیست‌شناسی');
});

test('Planning class helper filters inactive rows, matches Saturday-first weekday and sorts by time', () => {
  const window = { StudyOSStudyServicesV167: {} };
  const context = vm.createContext({ window, document: { getElementById: () => null }, Object, Array, String, Number, Math, Date, Set, Map, Promise, console });
  vm.runInContext(read('planning-module-v173.js'), context, { timeout: 3000 });
  const module = window.StudyOSPlanningModuleV173;
  const api = {
    calendar: {
      getDateTools: () => ({ weekdayFromISO: () => 2 }),
      getRecurringClasses: () => [
        { id: 'late', title: 'Late', weekday: 2, time: '12:00' },
        { id: 'off', title: 'Inactive', weekday: 2, time: '08:00', active: false },
        { id: 'wrong-day', title: 'Wrong day', weekday: 3, time: '07:00' },
        { id: 'early', title: 'Early', weekday: 2, time: '09:00' }
      ]
    },
    sessions: { forDate: date => [{ duration: 1200 }, { duration: 900 }] }
  };
  assert.deepEqual(module.helpers.classesForDate(api, '2026-12-01').map(item => item.id), ['early', 'late']);
  assert.equal(module.helpers.sessionsForDate(api, '2026-12-01').length, 2);
  assert.equal(module.helpers.sessionsForDate({}, '2026-12-01').length, 0);
  assert.match(read('planning-module-v173.js'), /مدت کلاس در اطلاعات تقویم ثبت نشده/);
  assert.match(read('planning-module-v173.js'), /جلسهٔ واقعی/);
});

test('Calendar selected-day workflow is wired to the shared date selection and Planning route', () => {
  const source = read('calendar-module-v173.js');
  assert.match(source, /const todayParts = tools\.jalaliParts\(new Date\(\)\)/);
  assert.match(source, /selectedCalendarDay = current\.y === todayParts\.y && current\.m === todayParts\.m \? todayKey/);
  assert.match(source, /selectedCalendarDay = tools\.jalaliKey\(\{ \.\.\.selectedCalendarMonth, d: 1 \}\)/);
  assert.match(source, /data-calendar-plan-day=/);
  assert.match(source, /services\?\.dates\?\.setSelectedDate\?\.\(date\)/);
  assert.match(source, /shell\.navigate\("planning", \{ source: "calendar-plan-day" \}\)/);
  assert.doesNotMatch(source, /v93EventSource/);
});

test('Tasks and Timer expose contextual cross-navigation while preserving the core timer and task commands', () => {
  const tasks = read('tasks-module-v173.js');
  const timer = read('timer-module-v173.js');
  for (const route of ['planning', 'calendar', 'timer']) assert.ok(tasks.includes(`data-task-route="${route}"`));
  for (const route of ['planning', 'tasks', 'library', 'review', 'reports']) assert.ok(timer.includes(`data-go="${route}"`));
  assert.match(tasks, /api\.tasks\.applyTemplate/);
  assert.match(tasks, /api\.tasks\.setDone/);
  assert.match(tasks, /api\.timer\.start/);
  assert.match(timer, /SERVICES\.timer\.finish\(\)/);
  assert.match(timer, /SERVICES\.timer\.reset\(\)/);
});

test('Timer navigation controls invoke the current route shell through the established data-go handler', () => {
  const handlers = Object.create(null);
  const routes = ['planning', 'tasks', 'library', 'review', 'reports'].map(route => ({
    dataset: { go: route }, onclick: null
  }));
  const panel = { innerHTML: '', querySelectorAll(selector) { return selector === '[data-go]' ? routes : []; } };
  const calls = [];
  const services = {
    timer: { getSnapshot: () => null, syncClock() {}, getPreferences: () => ({ selectedGoal: 3600, sessionKind: 'study' }), elapsed: () => 0 },
    sessions: { all: () => [] },
    catalog: { getSubjects: () => ['زیست‌شناسی'] },
    navigation: { setTab: id => calls.push(['fallback', id]) }
  };
  const window = {
    StudyOSStudyServicesV167: services,
    StudyOSAppShellV148: { navigate: (id, options) => calls.push(['navigate', id, options.source]) },
    alert() {}
  };
  const document = {
    documentElement: { lang: 'fa' },
    getElementById: id => id === 'sPanel' ? panel : null
  };
  const context = vm.createContext({ window, document, Object, Array, String, Number, Math, Promise, console });
  vm.runInContext(read('timer-module-v173.js'), context, { timeout: 3000 });
  assert.equal(window.StudyOSTimerModuleV173.render(), undefined);
  assert.match(panel.innerHTML, /data-go="planning"/);
  for (const button of routes) button.onclick();
  assert.deepEqual(calls.map(call => call[1]), ['planning', 'tasks', 'library', 'review', 'reports']);
  assert.ok(calls.every(call => call[0] === 'navigate' && call[2] === 'timer-module'));
});

test('Calendar initializes on today and hands the selected day to Planning without the ignored source field', () => {
  const elements = Object.create(null);
  const html = { value: '' };
  const panel = {};
  Object.defineProperty(panel, 'innerHTML', { get() { return html.value; }, set(value) { html.value = String(value); } });
  const planButton = { dataset: { calendarPlanDay: '2026-12-04' }, onclick: null };
  const tools = {
    jalaliParts: () => ({ y: 1405, m: 9, d: 13 }),
    jalaliKey: value => `${value.y}-${String(value.m).padStart(2, '0')}-${String(value.d).padStart(2, '0')}`,
    dateIsoFromJalali: value => value.d === 13 ? '2026-12-04' : '2026-12-01',
    weekdayFromISO: () => 4,
    daysInJalaliMonth: () => 30,
    parseJ: value => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value)); return m ? { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) } : null; },
    formatJalali: value => `${value.d} مهر ${value.y}`,
    shiftJalaliMonth: (y, m, delta) => ({ y: m + delta < 1 ? y - 1 : y, m: (m + delta - 1 + 12) % 12 + 1 })
  };
  const calls = [];
  const services = {
    dates: { setSelectedDate: date => { calls.push(['date', date]); return date; } },
    navigation: { setTab: id => calls.push(['fallback', id]) },
    calendar: { getDateTools: () => tools, getEvents: () => [], getRecurringClasses: () => [], createEvent: () => ({ ok: true }), createClass: () => ({ ok: true }), removeEvent: () => ({ ok: true }), removeClass: () => ({ ok: true }) }
  };
  const document = {
    getElementById(id) { if (id === 'sPanel') return panel; return elements[id] ||= { value: '', onclick: null, focus() {}, scrollIntoView() {} }; },
    querySelectorAll(selector) { return selector === '[data-calendar-plan-day]' ? [planButton] : []; }
  };
  const window = {
    StudyOSStudyServicesV167: services,
    StudyOSAppShellV148: { navigate: (id, options) => calls.push(['navigate', id, options.source]) },
    alert() {}, confirm: () => true
  };
  const context = vm.createContext({ window, document, Date, String, Number, Math, Set, Object, Array, Promise, console });
  vm.runInContext(read('calendar-module-v173.js'), context, { timeout: 3000 });
  const module = window.StudyOSCalendarModuleV173;
  module.render();
  assert.equal(module.getState().selectedCalendarDay, '1405-09-13');
  assert.match(html.value, /data-calendar-plan-day="2026-12-04"/);
  assert.doesNotMatch(html.value, /v93EventSource|منبع \/ دسته/);
  planButton.onclick();
  assert.deepEqual(calls, [['date', '2026-12-04'], ['navigate', 'planning', 'calendar-plan-day']]);
  elements.v93NextMonth.onclick();
  assert.equal(module.getState().selectedCalendarDay.slice(0, 8), `${module.getState().selectedCalendarMonth.y}-${String(module.getState().selectedCalendarMonth.m).padStart(2, '0')}-`);
});
