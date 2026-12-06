'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const core = read('study-space-core-v122.js');
const dashboard = read('dashboard-v106.js');
const html = read('index.html');
const sw = read('sw.js');

function bootServices() {
  const calls = [];
  const listeners = Object.create(null);
  const clockState = { handle: null };
  const data = {
    plans: { '2026-12-03': [{ id: 'p1', title: 'Biology', minutes: 60 }] },
    tasks: { '2026-12-03': [{ id: 't1', title: 'Read', done: false }] },
    sessions: [{ id: 's1', date: '2026-12-03', duration: 120 }],
    reviewSchedule: {}, reviewed: {},
    settings: { stopwatch: { id: 'timer-1', subject: 'Biology', running: false, accumulatedSeconds: 30 }, selectedGoal: 3600, sessionKind: 'study' }
  };
  const examDB = {
    subjects: [{ id: 'bio', name: 'زیست‌شناسی' }, { id: 'chem', name: 'شیمی' }],
    books: [{ id: 'book-bio', name: 'زیست جامع', subject: 'bio', chapters: [{ id: 'chapter-1', name: 'فصل یک', exams: [{ id: 'exam-1', name: 'آزمون اول', subject: 'bio', resultsApplied: true, questions: [{ n: 1, answer: 2, key: 1, important: true }, { n: 2, answer: 1, key: 1 }] }] }] },
      { id: 'book-chem', name: 'شیمی جامع', subject: 'chem', chapters: [{ id: 'chapter-2', name: 'فصل دوم', exams: [] }] }],
    dailyTestLog: [{ date: '2026-12-02', keys: ['exam-1:1'], studySnapshots: { 'exam-1:1': { status: 'wrong' } } }]
  };
  const start = core.indexOf('const legacyStudyApi=window.StudyOSV93=');
  const end = core.indexOf('\n})();', start);
  assert.ok(start >= 0 && end > start, 'service facade block is present');
  const source = core.slice(start, end);
  const window = {
    StudyOSV93: null,
    StudyOSStudyServicesV151: null,
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    removeEventListener(type, fn) { listeners[type] = (listeners[type] || []).filter(x => x !== fn); },
    dispatchEvent(event) { calls.push(event); (listeners[event.type] || []).forEach(fn => fn(event)); return true; }
  };
  class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  const context = vm.createContext({
    window, CustomEvent, data, activeTab: 'dash', selectedDate: '2026-12-03', alarmNeedsClick: false,
    emitStudyCoreEvent: (name, detail) => window.dispatchEvent(new CustomEvent('studyos:study:' + name, { detail })),
    save: () => { calls.push({ type: 'save' }); return true; },
    setTab: tab => calls.push({ type: 'tab', tab }), render: () => calls.push({ type: 'render' }),
    getExamDB: () => examDB, getTestCenterDBSnapshotV164: () => JSON.parse(JSON.stringify(examDB)),
    reviewItems: db => { calls.push({ type: 'review-items-source', db }); return [{ key: 'exam-1:1', tags: ['غلط'] }]; },
    testRows: db => { calls.push({ type: 'test-rows-source', db }); return [{ date: '2026-12-02', count: (db?.dailyTestLog || []).length }]; },
    getTotals: (...args) => { calls.push({ type: 'totals-source', args }); return { sessions: [{ duration: 120 }] }; },
    getSubjects: () => ['Biology'], dateLabel: String,
    makeId: () => 'id1', fa: String, fmt: String, dateFull: String, playChime: () => Promise.resolve(true),
    get clockHandle() { return clockState.handle; }, set clockHandle(value) { clockState.handle = value; },
    startClock: () => { calls.push({ type: 'clock-start' }); clockState.handle = 1; }, clearClock: () => { calls.push({ type: 'clock-clear' }); clockState.handle = null; },
    today: () => '2026-12-03', addDays: (date, count) => `${date}:${count}`,
    saveSelectedDate: date => { context.selectedDate = date; }, plansFor: date => data.plans[date] || [],
    planFind: id => id === 'p1' ? { date: '2026-12-03', item: data.plans['2026-12-03'][0] } : null,
    movePlan: (...args) => calls.push({ type: 'move', args }), tasksFor: date => data.tasks[date] || [],
    sessionsFor: date => data.sessions.filter(x => x.date === date), elapsed: timer => timer?.accumulatedSeconds || 0,
    startStopwatch: config => calls.push({ type: 'start', config }),
    pauseStopwatch: () => calls.push({ type: 'pause' }), finishStopwatch: () => calls.push({ type: 'finish' }),
    resetStopwatch: () => calls.push({ type: 'reset' }), resumeAfterGoalPrompt: () => calls.push({ type: 'goal-resume' }), keepGoalPaused: () => calls.push({ type: 'goal-pause' }),
    getReportRange: () => ({ from: '2026-12-01', to: '2026-12-03' })
  });
  vm.runInContext(source, context, { timeout: 3000 });
  return { window, calls, listeners, data, examDB, clockState };
}

test('v151 publishes a versioned service facade and preserves the legacy API object', () => {
  const { window } = bootServices();
  const services = window.StudyOSStudyServicesV151;
  assert.equal(services.version, 1);
  assert.equal(services.contract, 'study-services-v1');
  assert.equal(services.compat.legacy, window.StudyOSV93);
  assert.equal(window.StudyOSStudyServicesV152, services, 'v152 keeps the v1 service contract under a current-version alias');
  assert.equal(window.StudyOSStudyServicesV154, services, 'v154 keeps the shared service contract under the current alias');
  assert.equal(typeof window.StudyOSV93.save, 'function');
  assert.equal(window.StudyOSStudyServicesV164, services, 'v164 keeps the stable shared facade alias');
  assert.equal(window.StudyOSStudyServicesV165, services, 'v165 keeps the stable shared facade alias');
  for (const domain of ['state','dates','catalog','testCenter','plans','tasks','sessions','timer','review','reports','persistence','navigation','events','compat']) {
    assert.ok(services[domain], domain);
    assert.ok(Object.isFrozen(services[domain]), `${domain} service must be stable`);
  }
});

test('read services return snapshots while the explicitly named live bridge retains shared state', () => {
  const { window, data } = bootServices();
  const services = window.StudyOSStudyServicesV151;
  assert.equal(services.state.getLiveData(), data);
  const snapshot = services.state.getSnapshot();
  assert.notEqual(snapshot, data);
  snapshot.plans['2026-12-03'][0].title = 'changed';
  assert.equal(data.plans['2026-12-03'][0].title, 'Biology');
  const absentPlans = services.plans.forDate('2026-12-04');
  assert.equal(absentPlans.length, 0);
  assert.equal(Object.hasOwn(data.plans, '2026-12-04'), false, 'a read must not create a new date bucket');
  const absentTasks = services.tasks.forDate('2026-12-04');
  assert.equal(absentTasks.length, 0);
  assert.equal(Object.hasOwn(data.tasks, '2026-12-04'), false, 'a task read must not create a new date bucket');
  const plans = services.plans.forDate('2026-12-03');
  plans[0].title = 'changed again';
  assert.equal(data.plans['2026-12-03'][0].title, 'Biology');
  const tasks = services.tasks.forDate('2026-12-03');
  tasks[0].done = true;
  assert.equal(data.tasks['2026-12-03'][0].done, false);
});

test('service domains expose stable read and command entry points for study modules', () => {
  const { window, calls, data, clockState } = bootServices();
  const s = window.StudyOSStudyServicesV151;
  assert.equal(s.dates.today(), '2026-12-03');
  assert.deepEqual(Array.from(s.catalog.getSubjects()), ['Biology']);
  assert.equal(s.plans.find('p1').item.title, 'Biology');
  assert.equal(s.sessions.forDate('2026-12-03')[0].duration, 120);
  assert.equal(s.timer.getSnapshot().elapsedSeconds, 30);
  assert.equal(s.timer.getPreferences().selectedGoal, 3600);
  assert.equal(s.timer.getPreferences().sessionKind, 'study');
  data.settings.stopwatch.running = true;
  assert.equal(s.timer.syncClock(), true);
  assert.equal(clockState.handle, 1);
  assert.equal(s.timer.syncClock(), true, 'an existing clock must not be duplicated');
  s.timer.start({ subject: 'Biology' });
  s.timer.pause(); s.timer.finish(); s.timer.reset();
  s.navigation.setTab('planner');
  s.persistence.save();
  assert.deepEqual(calls.filter(x => x.type).map(x => x.type), ['clock-start','start','pause','finish','reset','tab','save']);
  data.settings.stopwatch = null;
  assert.equal(s.timer.setSelectedGoal(2700), true);
  assert.equal(s.timer.setSessionKind('review'), true);
  assert.equal(data.settings.selectedGoal, 2700);
  assert.equal(data.settings.sessionKind, 'review');
  assert.equal(s.timer.setSessionKind('unknown'), false);
});

test('service events have a namespaced subscription and unsubscribe contract', () => {
  const { window } = bootServices();
  const s = window.StudyOSStudyServicesV151;
  let count = 0;
  const handler = event => { count += event.detail.value; };
  const off = s.events.on('data-saved', handler);
  s.events.emit('data-saved', { value: 2 });
  off();
  s.events.emit('data-saved', { value: 3 });
  assert.equal(count, 2);
});

test('successful persistence emits a data-saved event without changing storage identifiers', () => {
  assert.match(core, /localStorage\.setItem\(STORAGE,JSON\.stringify\(data\)\);[\s\S]{0,250}emitStudyCoreEvent\('data-saved'/);
  assert.match(core, /const STORAGE='pasokhBargStudyOS_v2'/);
  assert.match(core, /const EXAM_STORAGE='pasokhBargDigitalV2'/);
  assert.match(core, /const OLD_STORAGE='pasokhBargStudyOS_v1'/);
});


test('core save broadcasts only after the study record is successfully persisted', () => {
  const start = core.indexOf('function emitStudyCoreEvent(');
  const end = core.indexOf('function getExamDB()', start);
  assert.ok(start >= 0 && end > start, 'save/event implementation is present');
  const source = core.slice(start, end);
  const sent = [];
  let shouldFail = false;
  const context = vm.createContext({
    window: { dispatchEvent(event) { sent.push(event); return true; } },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } },
    $: () => null,
    STORAGE: 'pasokhBargStudyOS_v2',
    data: { version: 3, plans: {}, tasks: {}, sessions: [] },
    localStorage: { setItem() { if (shouldFail) throw new Error('quota'); } },
    JSON, Date, String
  });
  vm.runInContext(source, context, { timeout: 3000 });
  assert.equal(context.save(), true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].type, 'studyos:study:data-saved');
  assert.equal(sent[0].detail.key, 'pasokhBargStudyOS_v2');
  shouldFail = true;
  context.localStorage.setItem = () => { throw new Error('quota'); };
  assert.equal(context.save(), false);
  assert.equal(sent.length, 1, 'failed storage writes must not emit a data-saved event');
});

test('dashboard prefers the v151 facade and retains the v93 compatibility fallback', () => {
  assert.match(dashboard, /const SERVICES = window\.StudyOSStudyServicesV151 \|\| null/);
  assert.match(dashboard, /SERVICES\?\.compat\?\.legacy \|\| window\.StudyOSV93/);
  assert.match(dashboard, /SERVICES\?\.state\?\.getLiveData\?\.\(\)/);
  assert.match(dashboard, /SERVICES\?\.reports\?\.getTestRows\?\.\(\)/);
  assert.match(dashboard, /SERVICES\?\.persistence\?\.save/);
});

test('v151 core is cache-busted consistently and remains available in the offline shell', () => {
  assert.match(html, /study-space-core-v122\.js\?v=181/);
  assert.match(sw, /study-space-core-v122\.js\?v=167/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(html, /dashboard-v106\.js\?v=178/);
  assert.match(sw, /dashboard-v106\.js\?v=178/);
});


test('v164 Test Center service exposes immutable catalog, exam, question and daily-row snapshots', () => {
  const { window, examDB } = bootServices();
  const api = window.StudyOSStudyServicesV164.testCenter;
  assert.equal(api.version, 1);
  assert.equal(api.contract, 'test-center-read-v1');
  assert.ok(Object.isFrozen(api));
  const snapshot = api.getSnapshot();
  assert.equal(snapshot.subjects.length, 2);
  assert.equal(snapshot.books.length, 2);
  const databaseSnapshot = api.getDatabase();
  databaseSnapshot.books[0].name = 'تغییر مستقل';
  assert.equal(examDB.books[0].name, 'زیست جامع', 'the compatibility catalog database also comes from a detached service snapshot');
  snapshot.books[0].chapters[0].exams[0].questions[0].answer = 4;
  snapshot.dailyRows[0].keys.push('fake:99');
  assert.equal(examDB.books[0].chapters[0].exams[0].questions[0].answer, 2);
  assert.deepEqual(examDB.dailyTestLog[0].keys, ['exam-1:1']);
  assert.deepEqual(Array.from(api.getBooks('bio').map(item => item.id)), ['book-bio']);
  assert.equal(api.getExam('exam-1').exam.name, 'آزمون اول');
  assert.equal(api.getQuestion('exam-1', 1).question.key, 1);
  assert.equal(api.getQuestion('exam-1', 999), null);
  assert.equal(api.getExam('missing'), null);
  assert.deepEqual(Array.from(api.getDailyRows('2026-12-02', '2026-12-02').map(item => item.date)), ['2026-12-02']);
  assert.equal(api.getDailyRows('bad-date', null).length, 0);
  assert.equal(api.createExam, undefined, 'the v164 facade is explicitly read-only');
  assert.equal(api.save, undefined, 'storage writes remain owned by Test Center');
});

test('v165 Test Center write facade delegates narrow commands and fails closed before lazy route load', () => {
  const { window } = bootServices();
  const api = window.StudyOSStudyServicesV165.testCenter;
  assert.equal(api.commands.createSubject({ name: 'شیمی' }).code, 'test-center-not-loaded');
  const createSubject = api.commands.createSubject;
  assert.equal(createSubject({ name: 'شیمی' }).code, 'test-center-not-loaded', 'command methods are safe to pass as callbacks');
  const received = [];
  window.StudyOSTestCenterCommandsV165 = {
    createSubject(input) { received.push(['subject', input]); return { ok: true, code: 'created', value: { id: 'subject-1' } }; },
    createBook(input) { received.push(['book', input]); return { ok: true, code: 'created' }; },
    createChapter(input) { received.push(['chapter', input]); return { ok: true, code: 'created' }; },
    createExam(input) { received.push(['exam', input]); return { ok: true, code: 'created' }; },
    renameExam(input) { received.push(['rename', input]); return { ok: true, code: 'updated' }; }
  };
  const commandInput = { name: 'زیست' };
  assert.equal(api.commands.createSubject(commandInput).ok, true);
  commandInput.name = 'دست‌کاری‌شده';
  assert.equal(received[0][1].name, 'زیست', 'the facade passes a detached command payload');
  assert.equal(api.commands.createBook({ name: 'منبع', subjectId: 'bio' }).ok, true);
  assert.equal(api.commands.createChapter({ name: 'فصل', bookId: 'b1' }).ok, true);
  assert.equal(api.commands.createExam({ name: 'آزمون', chapterId: 'c1', subjectId: 'bio', start: 1, end: 2 }).ok, true);
  assert.equal(api.commands.renameExam({ examId: 'e1', name: 'آزمون تازه' }).ok, true);
  assert.equal(api.commands.invoke('deleteExam', { examId: 'e1' }).code, 'unsupported-command');
  assert.equal(api.commands.deleteExam, undefined);
  assert.deepEqual(received.map(row => row[0]), ['subject', 'book', 'chapter', 'exam', 'rename']);
});

test('Review and Reports source Test Center read models from the v164 adapter snapshot', () => {
  const { window, calls } = bootServices();
  window.StudyOSStudyServicesV164.review.getSnapshot();
  window.StudyOSStudyServicesV164.reports.getTestRows();
  window.StudyOSStudyServicesV164.reports.getTotals('2026-12-01', '2026-12-03', 'all');
  const reviewSource = calls.find(item => item.type === 'review-items-source');
  const rowsSource = calls.find(item => item.type === 'test-rows-source');
  const totalsSource = calls.find(item => item.type === 'totals-source');
  assert.ok(reviewSource?.db?.books?.length, 'Review receives the Test Center snapshot');
  assert.ok(rowsSource?.db?.dailyTestLog?.length, 'Reports rows receive the Test Center snapshot');
  assert.ok(totalsSource?.args?.[3]?.dailyTestLog?.length, 'Report totals receive the same adapter snapshot');
});

test('Test Center subscriptions are namespaced, snapshot-based and detachable', () => {
  const { window } = bootServices();
  const api = window.StudyOSStudyServicesV164.testCenter;
  const received = [];
  const off = api.subscribe(event => received.push(event));
  window.dispatchEvent(new (class { constructor() { this.type = 'studyos:test-center:data-changed'; this.detail = { source: 'local' }; } })());
  assert.equal(received.length, 1);
  assert.equal(received[0].source, 'local');
  assert.equal(received[0].snapshot.version, 1);
  off();
  window.dispatchEvent(new (class { constructor() { this.type = 'studyos:test-center:data-changed'; this.detail = { source: 'cloud' }; } })());
  assert.equal(received.length, 1);
  assert.throws(() => api.subscribe(null), /subscriber must be a function/);
});

test('Test Center facade keeps both legacy storage identifiers and the two-key cloud allowlist', () => {
  assert.match(core, /const EXAM_STORAGE='pasokhBargDigitalV2'/);
  assert.match(core, /const STORAGE='pasokhBargStudyOS_v2'/);
  assert.match(core, /testCenter:testCenterServiceV164/);
  assert.match(core, /window\.StudyOSStudyServicesV164=studyServicesV151/);
  const sync = read('cloud-sync.js');
  assert.match(sync, /var DATA_KEYS = \['pasokhBargDigitalV2', 'pasokhBargStudyOS_v2'\]/);
});

test('v166 publishes destructive commands in a separate facade while preserving the v165 compatibility surface', () => {
  const { window } = bootServices();
  const legacy = window.StudyOSStudyServicesV165.testCenter.commands;
  const current = window.StudyOSStudyServicesV166.testCenter.commands;
  assert.equal(legacy.deleteExam, undefined);
  assert.equal(legacy.updateExam, undefined);
  assert.equal(current.deleteExam({ examId: 'exam-1' }).code, 'test-center-not-loaded');
  assert.equal(current.updateExam({ examId: 'exam-1' }).code, 'test-center-not-loaded');
  const received = [];
  window.StudyOSTestCenterCommandsV166 = {
    deleteExam(input) { received.push(input); return { ok: true, code: 'deleted' }; },
    updateExam(input) { received.push(input); return { ok: true, code: 'updated' }; }
  };
  const payload = { examId: 'exam-1', range: { start: 2, end: 10 } };
  assert.equal(current.deleteExam(payload).ok, true);
  assert.equal(current.updateExam(payload).ok, true);
  payload.range.start = 999;
  assert.equal(received[0].range.start, 2);
  assert.equal(received[1].range.start, 2);
  assert.ok(Object.isFrozen(window.StudyOSStudyServicesV166.testCenter));
  assert.ok(Object.isFrozen(current));
});
