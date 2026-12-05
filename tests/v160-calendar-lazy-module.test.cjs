'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const postcss = require('postcss');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const core = read('study-space-core-v122.js');

function bootServices(options = {}) {
  const calls = [];
  const listenersByEvent = Object.create(null);
  let id = 0;
  const data = options.data || {
    plans: {}, tasks: {}, sessions: [], settings: { selectedDate: '2026-12-03', stopwatch: null, selectedGoal: 3600 },
    calendarEvents: [{ id: 'seed-1', source: 'kanoon', kind: 'exam', title: 'Seed exam', date: '2026-12-03', jalaliDate: '1405-09-12', reminderDays: 1 }],
    recurringClasses: [{ id: 'class-1', title: 'Biology', subject: 'Biology', weekday: 4, time: '10:00', color: '#75cfa7', active: true }],
    legacy: {}
  };
  const window = {
    StudyOSV93: {
      calendarDateTools: {
        jalaliParts: () => ({ y: 1405, m: 9, d: 12 }),
        jalaliKey: value => `${value.y}-${String(value.m).padStart(2, '0')}-${String(value.d).padStart(2, '0')}`
      }
    },
    addEventListener(type, fn) { (listenersByEvent[type] ||= []).push(fn); },
    removeEventListener(type, fn) { listenersByEvent[type] = (listenersByEvent[type] || []).filter(item => item !== fn); },
    dispatchEvent(event) { calls.push(event); (listenersByEvent[event.type] || []).forEach(fn => fn(event)); return true; }
  };
  class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  let selectedDate = '2026-12-03';
  let saveFails = false;
  function plansFor(date) { return data.plans[date] ||= []; }
  function tasksFor(date) { return data.tasks[date] ||= []; }
  function planFind() { return null; }
  function setPlanTaskStateV58() { return false; }
  const context = vm.createContext({
    window, CustomEvent, data, activeTab: 'dash', selectedDate,
    emitStudyCoreEvent: (name, detail) => window.dispatchEvent(new CustomEvent('studyos:study:' + name, { detail })),
    save: () => { calls.push({ type: 'save' }); return !saveFails; },
    setTab: tab => calls.push({ type: 'tab', tab }), render: () => calls.push({ type: 'render' }), renderCalendar: () => calls.push({ type: 'render-calendar' }),
    getExamDB: () => ({ subjects: [{ name: 'Biology' }], books: [] }), getSubjects: () => ['Biology', 'Chemistry'],
    makeId: () => `generated-${++id}`, fa: String, fmt: String, dateFull: String, today: () => '2026-12-03',
    dateLabel: String, addDays: (date, count) => `${date}:${count}`,
    saveSelectedDate: date => { context.selectedDate = date; selectedDate = date; data.settings.selectedDate = date; },
    get selectedDate() { return selectedDate; }, set selectedDate(value) { selectedDate = value; },
    plansFor, tasksFor, planFind, setPlanTaskStateV58, movePlan: () => {},
    sessionsFor: date => data.sessions.filter(item => item.date === date), elapsed: timer => timer?.accumulatedSeconds || 0,
    startStopwatch: () => {}, pauseStopwatch: () => {}, finishStopwatch: () => {}, resetStopwatch: () => {},
    resumeAfterGoalPrompt: () => {}, keepGoalPaused: () => {}, playChime: () => Promise.resolve(true),
    get clockHandle() { return null; }, startClock: () => {}, clearClock: () => {},
    testRows: () => [], getTotals: () => ({}), getReportRange: () => ({ from: '2026-12-01', to: '2026-12-03' }), console
  });
  const start = core.indexOf('const legacyStudyApi=window.StudyOSV93=');
  const end = core.lastIndexOf('\n})();');
  assert.ok(start >= 0 && end > start);
  vm.runInContext(core.slice(start, end), context, { timeout: 3000 });
  window.StudyOSV93.calendarDateTools = { jalaliParts: () => ({ y: 1405, m: 9, d: 12 }), jalaliKey: value => `${value.y}-${String(value.m).padStart(2, '0')}-${String(value.d).padStart(2, '0')}` };
  return { window, calls, data, context, listenersByEvent, get saveFails() { return saveFails; }, set saveFails(value) { saveFails = value; } };
}

function bootShell() {
  const appended = [];
  const listeners = Object.create(null);
  const location = { pathname: '/', search: '', hash: '' };
  const head = { appendChild(node) { node.parentNode = head; appended.push(node); queueMicrotask(() => node.onload?.()); return node; }, removeChild(node) { node.parentNode = null; } };
  const document = { head, createElement(tag) { return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } }; }, addEventListener() {} };
  const window = {
    location,
    history: { pushState(_state, _title, url) { location.hash = '#' + String(url).split('#')[1]; }, replaceState(_state, _title, url) { location.hash = '#' + String(url).split('#')[1]; } },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  };
  vm.runInNewContext(read('study-os-app-shell-v161.js'), { window, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console });
  return { api: window.StudyOSAppShellV148, window, appended };
}

test('v160 Calendar facade preserves previous aliases and exposes validated read/write commands', () => {
  const { window } = bootServices();
  const api = window.StudyOSStudyServicesV160;
  assert.ok(api);
  assert.equal(window.StudyOSStudyServicesV151, api);
  assert.equal(window.StudyOSStudyServicesV159, api);
  assert.equal(api.contract, 'study-services-v1');
  for (const method of ['getDateTools', 'getEvents', 'getRecurringClasses', 'createEvent', 'removeEvent', 'createClass', 'removeClass']) assert.equal(typeof api.calendar[method], 'function');
});

test('Calendar reads return immutable snapshots and optional Gregorian date ranges', () => {
  const { window, data } = bootServices();
  const api = window.StudyOSStudyServicesV160.calendar;
  const snapshot = api.getEvents();
  snapshot[0].title = 'Mutated view only'; snapshot.push({ id: 'fake' });
  assert.equal(data.calendarEvents.length, 1);
  assert.equal(data.calendarEvents[0].title, 'Seed exam');
  assert.equal(api.getEvents({ from: '2026-12-03', to: '2026-12-03' }).length, 1);
  assert.equal(api.getEvents({ from: '2026-12-04', to: '2026-12-04' }).length, 0);
  const classes = api.getRecurringClasses(); classes[0].title = 'Changed';
  assert.equal(data.recurringClasses[0].title, 'Biology');
});

test('creating and deleting a personal event uses the core-owned Jalali mapping and transactional persistence', () => {
  const { window, data, calls } = bootServices();
  const api = window.StudyOSStudyServicesV160.calendar;
  const result = api.createEvent({ title: 'School exam', date: '2026-12-04', note: 'Chapter 2', reminderDays: 2 });
  assert.equal(result.ok, true); assert.equal(result.code, 'created');
  assert.equal(result.value.source, 'custom'); assert.equal(result.value.kind, 'custom');
  assert.equal(result.value.jalaliDate, '1405-09-12');
  assert.equal(data.calendarEvents.length, 2);
  assert.equal(calls.filter(item => item.type === 'save').length, 1);
  const savedEvent = calls.find(item => item.type === 'studyos:study:calendar-changed');
  assert.ok(savedEvent, 'successful persistence emits the calendar domain event');
  assert.equal(api.removeEvent(result.value.id).ok, true);
  assert.equal(data.calendarEvents.length, 1);
});

test('Calendar class commands validate weekday, time and color and keep snapshots detached', () => {
  const { window, data } = bootServices();
  const api = window.StudyOSStudyServicesV160.calendar;
  const created = api.createClass({ title: 'Chemistry', subject: 'Chemistry', weekday: 2, time: '15:30', color: '#abc' });
  assert.equal(created.ok, true);
  assert.equal(data.recurringClasses.length, 2);
  assert.equal(api.createClass({ title: 'Bad day', weekday: 7, time: '25:00', color: 'red' }).ok, false);
  assert.equal(api.removeClass(created.value.id).ok, true);
  assert.equal(data.recurringClasses.length, 1);
});

test('failed Calendar persistence rolls back state and does not announce success', () => {
  const env = bootServices(); env.saveFails = true;
  const before = JSON.stringify(env.data);
  const result = env.window.StudyOSStudyServicesV160.calendar.createClass({ title: 'No save', weekday: 0, time: '', color: '#fff' });
  assert.equal(result.ok, false); assert.equal(result.code, 'persistence-failed');
  assert.equal(JSON.stringify(env.data), before);
  assert.equal(env.calls.some(item => item.type === 'studyos:study:calendar-changed'), false);
});

test('Calendar rejects malformed inputs and never writes unsupported event metadata', () => {
  const { window, data } = bootServices();
  const api = window.StudyOSStudyServicesV160.calendar;
  assert.equal(api.createEvent({ title: 'Invalid date', date: '2026-02-31' }).code, 'invalid-input');
  assert.equal(api.createEvent({ title: '', date: '2026-12-03' }).code, 'invalid-input');
  assert.equal(api.createEvent({ title: 'Too many days', date: '2026-12-03', reminderDays: 31 }).code, 'invalid-input');
  assert.equal(api.createEvent({ title: 'Not custom', date: '2026-12-03', source: 'kanoon' }).code, 'invalid-input');
  assert.equal(data.calendarEvents.length, 1);
});

test('Calendar route loads its stylesheet before renderer and remains absent from the initial shell', async () => {
  const { api, appended } = bootShell();
  const module = api.modules.find(item => item.id === 'calendar');
  assert.ok(module);
  assert.equal(JSON.stringify(module.assets.styles), JSON.stringify(['./calendar-module-v160.css?v=160', './study-os-learning-workflow-v173.css?v=173']));
  assert.equal(JSON.stringify(module.assets.scripts), JSON.stringify(['./calendar-module-v173.js?v=173']));
  await api.loadModule('calendar');
  assert.deepEqual(appended.map(item => item.href || item.src), ['./calendar-module-v160.css?v=160', './study-os-learning-workflow-v173.css?v=173', './calendar-module-v173.js?v=173']);
  assert.equal(api.isModuleLoaded('calendar'), true);
  const core = read('study-space-core-v122.js');
  assert.match(core, /loadModule\('calendar'\)\.then\(\(\)=>\{if\(activeTab==='calendar'&&shell\.getCurrentModule\?\.\(\)\?\.id==='calendar'\)window\.StudyOSCalendarModuleV160/);
});

test('Calendar renderer reads service snapshots and renders the Solar Hijri month and seeded event', () => {
  const html = { value: '' };
  const panel = {};
  Object.defineProperty(panel, 'innerHTML', { get() { return html.value; }, set(value) { html.value = value; } });
  const elements = new Map();
  const dayButton = { dataset: { calendarDay: '1405-09-12' }, onclick: null };
  const document = {
    getElementById(id) { if (id === 'sPanel') return panel; if (!elements.has(id)) elements.set(id, { value: '', onclick: null, focus() {}, scrollIntoView() {} }); return elements.get(id); },
    querySelectorAll(selector) { return selector === '[data-calendar-day]' ? [dayButton] : []; }
  };
  const tools = {
    jalaliParts: () => ({ y: 1405, m: 9, d: 12 }), jalaliKey: value => `${value.y}-${String(value.m).padStart(2, '0')}-${String(value.d).padStart(2, '0')}`,
    dateIsoFromJalali: () => '2026-12-03', weekdayFromISO: () => 4, daysInJalaliMonth: () => 2,
    parseJ: value => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value)); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; },
    formatJalali: value => `${value.d} مهر ${value.y}`, shiftJalaliMonth: (y, m, delta) => ({ y, m: m + delta })
  };
  const window = {
    StudyOSStudyServicesV160: { compat: { legacy: { fa: String } }, calendar: {
      getDateTools: () => tools,
      getEvents: () => [{ id: 'e1', source: 'kanoon', kind: 'exam', title: 'Seed biology exam', date: '2026-12-03', jalaliDate: '1405-09-12', reminderDays: 1 }],
      getRecurringClasses: () => [{ id: 'c1', title: 'Biology class', subject: 'Biology', weekday: 4, time: '10:00', color: '#75cfa7' }],
      createEvent: () => ({ ok: true, value: { jalaliDate: '1405-09-12' } }), createClass: () => ({ ok: true }), removeEvent: () => ({ ok: true }), removeClass: () => ({ ok: true })
    } }, alert() {}, confirm: () => true
  };
  vm.runInNewContext(read('calendar-module-v160.js'), { window, document, Date, String, Number, Math, Set, Object, Array, Promise, console });
  window.StudyOSCalendarModuleV160.render();
  dayButton.onclick();
  assert.match(html.value, /تقویم آزمون‌ها و کلاس‌ها/);
  assert.match(html.value, /Seed biology exam/);
  assert.match(html.value, /Biology class/);
  assert.match(html.value, /1405/);
});

test('Calendar reminders, non-destructive seed and the shared cloud data key remain in the always-on extension', () => {
  const v93 = read('study-os-v93.js');
  const cloud = read('cloud-sync.js');
  assert.match(v93, /function seedCalendar\(d\)/);
  assert.match(v93, /const seedVersion=4/);
  assert.match(v93, /function maybeNotify\(\)/);
  assert.match(v93, /maybeNotify\(\);reminderTimer=setInterval\(\(\)=>\{if\(!document\.hidden\)maybeNotify\(\)\},60000\)/);
  assert.match(v93, /studyOSCalendarReminderLedgerV93/);
  assert.match(v93, /API\.calendarDateTools=Object\.freeze/);
  assert.match(cloud, /pasokhBargStudyOS_v2/);
  assert.match(read('study-space-core-v122.js'), /function renderCalendar\(\)[\s\S]*loadModule\('calendar'\)/);
});

test('Calendar-only selectors are route CSS, while common v93 forms stay global', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const shell = read('study-os-app-shell-v161.js');
  const routeCss = postcss.parse(read('calendar-module-v160.css'));
  const globalV93 = postcss.parse(read('study-os-v93.base-v161.css'));
  const globalDashboard = postcss.parse(read('dashboard-v106.base-v161.css'));
  const v93Extension = read('study-os-v93.js');
  assert.match(html, /id="studyOsV93Style"[^>]+study-os-v93\.base-v161\.css\?v=161/);
  assert.match(v93Extension, /function appendStyles\(\)[\s\S]*study-os-v93\.base-v161\.css\?v=161/);
  assert.doesNotMatch(v93Extension, /study-os-v93\.css\?v=93\.2\.1-preview/);
  assert.doesNotMatch(html, /calendar-module-v160\.css/);
  assert.doesNotMatch(html, /calendar-module-v160\.js/);
  assert.match(shell, /calendar-module-v160\.css\?v=160[\s\S]*study-os-learning-workflow-v173\.css\?v=173[\s\S]*calendar-module-v173\.js\?v=173/);
  assert.match(sw, /calendar-module-v160\.css\?v=160/);
  assert.match(sw, /calendar-module-v160\.js\?v=160/);
  let routeCalendar = 0;
  routeCss.walkRules(rule => { if (/\.v93-calendar|\.v93-cal-|\.v93-dot|\.v93-source|\.v93-month-head|data-v106-section=["']calendar/.test(rule.selector)) routeCalendar++; });
  assert.ok(routeCalendar >= 50, `expected calendar styles in route file, got ${routeCalendar}`);
  const globalText = globalV93.toString() + globalDashboard.toString();
  assert.doesNotMatch(globalText, /\.v93-calendar|\.v93-cal-|\.v93-dot|\.v93-source|\.v93-month-head/);
  assert.match(globalV93.toString(), /\.v93-form-grid/);
});
