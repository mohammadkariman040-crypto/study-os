'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const core = read('study-space-core-v122.js');

function bootServices(options = {}) {
  const calls = [];
  const listeners = Object.create(null);
  let id = 0;
  const data = options.data || {
    plans: {
      '2026-12-03': [
        { id: 'p1', title: 'Biology', kind: 'study', subject: 'Biology', start: '08:00', timeFlexible: false, minutes: 60, done: false, actualSeconds: 0, createdAt: '2026-12-03T07:00:00.000Z' }
      ]
    },
    tasks: {
      '2026-12-03': [
        { id: 't1', title: 'Biology', subject: 'Biology', kind: 'study', done: false, priority: 'normal', planId: 'p1', createdAt: '2026-12-03T07:00:00.000Z' },
        { id: 't2', title: 'Read extra notes', subject: 'Biology', kind: 'custom', done: false, priority: 'normal' }
      ]
    },
    sessions: [], settings: { selectedDate: '2026-12-03', stopwatch: null, selectedGoal: 3600 }
  };
  const listenersByEvent = Object.create(null);
  const window = {
    StudyOSV93: null,
    addEventListener(type, fn) { (listenersByEvent[type] ||= []).push(fn); },
    removeEventListener(type, fn) { listenersByEvent[type] = (listenersByEvent[type] || []).filter(x => x !== fn); },
    dispatchEvent(event) { calls.push(event); (listenersByEvent[event.type] || []).forEach(fn => fn(event)); return true; }
  };
  class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  let selectedDate = '2026-12-03';
  let saveFails = false;
  function plansFor(date) { return data.plans[date] ||= []; }
  function tasksFor(date) { return data.tasks[date] ||= []; }
  function planFind(planId) {
    for (const [date, list] of Object.entries(data.plans)) {
      const item = list.find(x => x.id === planId);
      if (item) return { date, item };
    }
    return null;
  }
  function setPlanTaskStateV58(planId, done, opts = {}) {
    const found = planFind(planId); if (!found) return false;
    const stamp = opts.at || '2026-12-03T12:00:00.000Z';
    found.item.done = !!done; found.item.completedAt = done ? stamp : null; found.item.taskMirrorHidden = false;
    let task = tasksFor(found.date).find(x => x.planId === planId);
    if (!task) { task = { id: `mirror-${++id}`, title: found.item.title, subject: found.item.subject, kind: found.item.kind, done: !!done, priority: 'normal', planId, completedAt: done ? stamp : null }; tasksFor(found.date).push(task); }
    task.done = !!done; task.completedAt = done ? stamp : null;
    task.title = found.item.title; task.subject = found.item.subject; task.kind = found.item.kind;
    return true;
  }
  const context = vm.createContext({
    window, CustomEvent, data, activeTab: 'dash', selectedDate,
    emitStudyCoreEvent: (name, detail) => window.dispatchEvent(new CustomEvent('studyos:study:' + name, { detail })),
    save: () => { calls.push({ type: 'save' }); return !saveFails; },
    setTab: tab => calls.push({ type: 'tab', tab }), render: () => calls.push({ type: 'render' }),
    getExamDB: () => ({ subjects: [{ name: 'Biology' }], books: [] }), getSubjects: () => ['Biology', 'Chemistry'],
    makeId: () => `generated-${++id}`, fa: String, fmt: String, dateFull: String, today: () => '2026-12-03',
    dateLabel: String, addDays: (date, count) => `${date}:${count}`,
    saveSelectedDate: date => { context.selectedDate = date; selectedDate = date; data.settings.selectedDate = date; },
    get selectedDate() { return selectedDate; }, set selectedDate(value) { selectedDate = value; },
    plansFor, tasksFor, planFind, setPlanTaskStateV58,
    movePlan: () => {}, sessionsFor: date => data.sessions.filter(x => x.date === date), elapsed: timer => timer?.accumulatedSeconds || 0,
    startStopwatch: () => {}, pauseStopwatch: () => {}, finishStopwatch: () => {}, resetStopwatch: () => {},
    resumeAfterGoalPrompt: () => {}, keepGoalPaused: () => {}, playChime: () => Promise.resolve(true),
    get clockHandle() { return null; }, startClock: () => {}, clearClock: () => {},
    testRows: () => [], getTotals: () => ({}), getReportRange: () => ({ from: '2026-12-01', to: '2026-12-03' }),
    console
  });
  const start = core.indexOf('const legacyStudyApi=window.StudyOSV93=');
  const end = core.lastIndexOf('\n})();');
  assert.ok(start >= 0 && end > start, 'service facade source is present');
  vm.runInContext(core.slice(start, end), context, { timeout: 3000 });
  return {
    window, calls, data, context,
    get saveFails() { return saveFails; }, set saveFails(value) { saveFails = value; }
  };
}

const date1 = '2026-12-03';
const date2 = '2026-12-04';

test('v156 adds a typed mutation surface without removing previous service aliases', () => {
  const { window } = bootServices();
  const services = window.StudyOSStudyServicesV156;
  assert.ok(services);
  assert.equal(window.StudyOSStudyServicesV151, services);
  assert.equal(window.StudyOSStudyServicesV155, services);
  assert.equal(services.contract, 'study-services-v1');
  for (const method of ['create', 'update', 'remove', 'setDone', 'move', 'moveTo', 'reorder', 'copyDate']) assert.equal(typeof services.plans[method], 'function');
  for (const method of ['create', 'update', 'remove', 'setDone', 'setPriority', 'cyclePriority', 'markAll', 'clearDone', 'copyDate', 'applyTemplate', 'reorder']) assert.equal(typeof services.tasks[method], 'function');
  const legacyEnv = bootServices();
  assert.equal(typeof legacyEnv.window.StudyOSStudyServicesV151.plans.move('p1', date2), 'boolean', 'the pre-v156 move API keeps its original boolean result');
});

test('plan creation creates its checklist mirror through the existing V58 link contract', () => {
  const { window, data, calls } = bootServices();
  const result = window.StudyOSStudyServicesV156.plans.create({ date: date2, title: 'Chemistry', kind: 'study', subject: 'Chemistry', start: '09:30', minutes: 75 });
  assert.equal(result.ok, true); assert.equal(result.code, 'created');
  const created = result.value;
  assert.equal(created.title, 'Chemistry');
  assert.equal(data.plans[date2].length, 1);
  assert.equal(data.tasks[date2].length, 1);
  assert.equal(data.tasks[date2][0].planId, created.id);
  assert.equal(calls.filter(x => x.type === 'save').length, 1);
});

test('plan update propagates mirrored fields and completion toggles both records', () => {
  const { window, data } = bootServices(); const services = window.StudyOSStudyServicesV156;
  const updated = services.plans.update('p1', { title: 'Biology chapter 2', minutes: 90 });
  assert.equal(updated.ok, true);
  assert.equal(data.tasks[date1][0].title, 'Biology chapter 2');
  assert.equal(data.plans[date1][0].minutes, 90);
  const completed = services.plans.setDone('p1', true);
  assert.equal(completed.ok, true);
  assert.equal(data.plans[date1][0].done, true);
  assert.equal(data.tasks[date1][0].done, true);
  const reopened = services.tasks.setDone('t1', false, date1);
  assert.equal(reopened.ok, true);
  assert.equal(data.plans[date1][0].done, false);
});

test('moving a plan moves its linked task mirror and updates the selected date', () => {
  const { window, data, context } = bootServices();
  const moved = window.StudyOSStudyServicesV156.plans.moveTo('p1', date2);
  assert.equal(moved.ok, true);
  assert.equal(data.plans[date1], undefined);
  assert.equal(data.plans[date2][0].id, 'p1');
  assert.equal(data.tasks[date1].length, 1, 'unlinked tasks stay on their original day');
  assert.equal(data.tasks[date1][0].id, 't2');
  assert.equal(data.tasks[date2][0].planId, 'p1');
  assert.equal(context.selectedDate, date2);
});

test('deleting a plan detaches but preserves its task as a standalone checklist item', () => {
  const { window, data } = bootServices();
  const result = window.StudyOSStudyServicesV156.plans.remove('p1');
  assert.equal(result.ok, true);
  assert.equal(data.plans[date1], undefined);
  assert.equal(data.tasks[date1].length, 2);
  assert.equal(data.tasks[date1][0].planId, undefined);
  assert.equal(data.tasks[date1][0].title, 'Biology');
});

test('copying plans creates fresh identifiers and fresh linked checklist mirrors', () => {
  const { window, data } = bootServices();
  const result = window.StudyOSStudyServicesV156.plans.copyDate(date1, date2);
  assert.equal(result.ok, true); assert.equal(result.value.length, 1);
  assert.notEqual(result.value[0].id, 'p1');
  assert.equal(result.value[0].done, false);
  assert.equal(data.tasks[date2][0].planId, result.value[0].id);
  assert.equal(window.StudyOSStudyServicesV156.plans.copyDate(date1, date2).code, 'destination-not-empty');
});

test('task commands create, update, reprioritize and complete checklist items', () => {
  const { window, data } = bootServices(); const tasks = window.StudyOSStudyServicesV156.tasks;
  const created = tasks.create({ date: date2, title: 'Read chemistry', subject: 'Chemistry', kind: 'book' });
  assert.equal(created.ok, true);
  assert.equal(tasks.update(created.value.id, { title: 'Read chemistry notes' }, date2).ok, true);
  assert.equal(tasks.setPriority(created.value.id, 'high', date2).ok, true);
  assert.equal(tasks.setDone(created.value.id, true, date2).ok, true);
  const item = data.tasks[date2][0];
  assert.equal(item.title, 'Read chemistry notes'); assert.equal(item.priority, 'high'); assert.equal(item.done, true);
});

test('task deletion and clear-completed hide only linked mirrors, never delete their plan', () => {
  const first = bootServices();
  assert.equal(first.window.StudyOSStudyServicesV156.tasks.remove('t1', date1).ok, true);
  assert.equal(first.data.plans[date1][0].taskMirrorHidden, true);
  assert.equal(first.data.plans[date1].length, 1);
  assert.equal(first.data.tasks[date1].some(x => x.id === 't1'), false);

  const second = bootServices();
  assert.equal(second.window.StudyOSStudyServicesV156.tasks.clearDone(date1).code, 'no-completed-tasks');
  second.data.tasks[date1][0].done = true;
  const cleared = second.window.StudyOSStudyServicesV156.tasks.clearDone(date1);
  assert.equal(cleared.ok, true);
  assert.equal(second.data.plans[date1][0].taskMirrorHidden, true);
  assert.equal(second.data.plans[date1].length, 1);
  assert.equal(second.data.tasks[date1].some(x => x.done), false);
});

test('task copy strips plan links and de-duplicates by title and subject', () => {
  const { window, data } = bootServices();
  const result = window.StudyOSStudyServicesV156.tasks.copyDate(date1, date2);
  assert.equal(result.ok, true);
  assert.equal(result.value.some(x => x.planId), false);
  assert.equal(data.tasks[date2].length, 2);
  assert.equal(window.StudyOSStudyServicesV156.tasks.copyDate(date1, date2).code, 'nothing-to-copy');
});

test('task templates and ordering are deterministic and duplicate-safe', () => {
  const { window, data } = bootServices(); const tasks = window.StudyOSStudyServicesV156.tasks;
  const result = tasks.applyTemplate(date2, 'light', 'Biology');
  assert.equal(result.ok, true); assert.equal(result.value.length, 3);
  assert.equal(tasks.applyTemplate(date2, 'light', 'Biology').code, 'template-already-present');
  const ids = data.tasks[date2].map(x => x.id).reverse();
  assert.equal(tasks.reorder(date2, ids).ok, true);
  assert.deepEqual(Array.from(tasks.forDate(date2), x => x.id), ids);
  assert.equal(tasks.cyclePriority(ids[0], date2).ok, true);
});

test('bulk task completion propagates linked plan states without creating a second store', () => {
  const { window, data } = bootServices();
  assert.equal(window.StudyOSStudyServicesV156.tasks.markAll(date1, true).ok, true);
  assert.equal(data.plans[date1][0].done, true);
  assert.ok(data.tasks[date1].every(x => x.done));
  assert.equal(window.StudyOSStudyServicesV156.tasks.markAll(date1, false).ok, true);
  assert.equal(data.plans[date1][0].done, false);
});

test('failed persistence rolls back all in-memory plan and task changes', () => {
  const { window, data, calls, saveFails } = bootServices();
  const original = JSON.stringify(data);
  const env = bootServices();
  const before = JSON.stringify(env.data);
  env.saveFails = true;
  const result = env.window.StudyOSStudyServicesV156.plans.create({ date: date2, title: 'Do not persist', kind: 'study', subject: 'Biology', start: '08:00', minutes: 60 });
  assert.equal(result.ok, false); assert.equal(result.code, 'persistence-failed');
  assert.equal(JSON.stringify(env.data), before);
  assert.equal(env.calls.filter(x => x.type === 'save').length, 1);
});

test('invalid command input is rejected before storage changes', () => {
  const { window, data } = bootServices(); const before = JSON.stringify(data); const s = window.StudyOSStudyServicesV156;
  assert.equal(s.plans.create({ date: '2026-02-31', title: 'Invalid date' }).code, 'invalid-date');
  assert.equal(s.plans.create({ date: date2, title: '', kind: 'study', subject: 'Biology', start: '08:00', minutes: 60 }).code, 'invalid-input');
  assert.equal(s.tasks.create({ date: date2, title: 'bad priority', subject: 'Biology', kind: 'custom', priority: 'urgent' }).code, 'invalid-input');
  assert.equal(s.tasks.setPriority('t1', 'urgent', date1).code, 'invalid-priority');
  assert.equal(s.plans.create({ date: date2, title: 'Bad flexible flag', kind: 'study', subject: 'Biology', start: '08:00', minutes: 60, timeFlexible: 'false' }).code, 'invalid-input');
  assert.equal(s.plans.setDone('p1', true, { at: 'not-a-date' }).code, 'invalid-input');
  assert.equal(JSON.stringify(data), before);
});

test('commands emit domain events only after successful persistence and preserve storage contract', () => {
  const { window, calls } = bootServices(); const s = window.StudyOSStudyServicesV156; let eventCount = 0;
  const off = s.events.on('plans-changed', () => eventCount++);
  assert.equal(s.plans.setDone('p1', true).ok, true);
  off();
  assert.equal(eventCount, 1);
  assert.match(core, /const STORAGE='pasokhBargStudyOS_v2'/);
  assert.match(core, /const EXAM_STORAGE='pasokhBargDigitalV2'/);
  assert.match(core, /window\.StudyOSStudyServicesV156=studyServicesV151/);
});

test('v156 app shell, core and service-worker cache versions are aligned', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const shell = read('study-os-app-shell-v161.js');
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.ok(sw.includes("'./study-os-app-shell-v161.js?v=180'"));
  assert.ok(sw.includes("'./study-space-core-v122.js?v=167'"));
  assert.match(shell, /const VERSION = "180\.0\.0"/);
  assert.match(shell, /window\.StudyOSAppShellV156 = window\.StudyOSAppShellV148/);
});
