'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const html = read('index.html');
const shell = read('study-os-app-shell-v161.js');
const answer = read('answer-sheet-core-v146.js');
const study = read('study-space-core-v122.js');
const sync = read('cloud-sync.js');
const sw = read('sw.js');
const review = read('review-module-v154.js');
const reports = read('reports-module-v153.js');
const manual = read('study-os-v93.js');

function section(source, start, end) {
  const a = source.indexOf(start);
  assert.notEqual(a, -1, `Missing start: ${start}`);
  const b = source.indexOf(end, a + start.length);
  assert.notEqual(b, -1, `Missing end: ${end}`);
  return source.slice(a, b);
}

test('Test Center route is critical and its stylesheet loads before its dedicated script', () => {
  const registry = section(shell, 'const MODULES = [', '].map(item => Object.freeze(item))');
  const center = registry.match(/\{ id: "test-center"[^\n]+/);
  assert.ok(center, 'test-center route must exist');
  assert.match(center[0], /critical: true/);
  assert.match(center[0], /study-os-test-center-v146\.css\?v=167/);
  assert.match(center[0], /answer-sheet-core-v146\.js\?v=167/);
  assert.ok(center[0].indexOf('styles:') < center[0].indexOf('scripts:'), 'route declares styles before scripts');
  assert.match(shell, /for \(const href of assets\.styles\) await appendStylesheet/);
  assert.match(shell, /for \(const src of assets\.scripts\) await appendScript/);
  assert.doesNotMatch(html, /<script[^>]+src=["']\.\/answer-sheet-core-v146\.js/);
});

test('Test Center data remains in its dedicated storage key and keeps its nested catalog model', () => {
  assert.match(answer, /const STORE='pasokhBargDigitalV2'/);
  assert.match(answer, /function normalizeDB\(data\)/);
  assert.match(answer, /if\(!Array\.isArray\(b\.chapters\)\)b\.chapters=\[\]/);
  assert.match(answer, /if\(!Array\.isArray\(c\.exams\)\)c\.exams=\[\]/);
  assert.match(answer, /data\.dailyTestLog=\[\.\.\.dayRows\.values\(\)\]/);
  assert.match(answer, /localStorage\.setItem\(STORE,JSON\.stringify\(db\)\)/);
  assert.match(study, /const EXAM_STORAGE='pasokhBargDigitalV2'/);
  assert.match(study, /const STORAGE='pasokhBargStudyOS_v2'/);
});

test('Legacy daily test records merge by date without conflating answer marks and inferred marks', () => {
  const normalize = section(answer, 'function normalizeDB(data){', '\nfunction persist(options={})');
  const context = vm.createContext({
    DEFAULT_SUBJECTS: [{id:'bio',name:'زیست‌شناسی'}],
  });
  vm.runInContext(`${normalize}\nthis.normalizeDB = normalizeDB;`, context);
  const normalized = context.normalizeDB({books:[],dailyTestLog:[
    {date:'2026-12-04',keys:['exam-a:1','exam-a:2']},
    {date:'2026-12-04',keys:['exam-a:3'],autoAnswerKeys:['exam-a:3'],excludedKeys:['exam-a:2']}
  ]});
  assert.equal(normalized.dailyTestLog.length, 1);
  const row = normalized.dailyTestLog[0];
  assert.deepEqual(Array.from(row.keys).sort(), ['exam-a:1','exam-a:2','exam-a:3']);
  assert.deepEqual(Array.from(row.manualKeys), ['exam-a:1','exam-a:2']);
  assert.deepEqual(Array.from(row.autoAnswerKeys), ['exam-a:3']);
  assert.deepEqual(Array.from(row.excludedKeys), ['exam-a:2']);
});

test('Cloud sync allowlist remains limited to the two academic stores', () => {
  assert.match(sync, /var DATA_KEYS = \['pasokhBargDigitalV2', 'pasokhBargStudyOS_v2'\]/);
  assert.match(sync, /if \(this === localStorage && !state\.applying && DATA_KEYS\.indexOf\(String\(key\)\) !== -1\) queueSync\(\)/);
  for (const localKey of ['pasokhBargTheme','studyOS_AI_CHAT_DEVICE_V93','studyOSCloudSessionV79','studyOSDeviceKeyV1']) {
    const allowlist = sync.match(/var DATA_KEYS = \[([^\]]+)\]/)?.[1] || '';
    assert.doesNotMatch(allowlist, new RegExp(localKey));
  }
});

test('Cloud apply refreshes the active Test Center only when its own data key changed', () => {
  assert.match(sync, /studyos:cloud-data-updated/);
  const handler = section(answer, "window.addEventListener('studyos:cloud-data-updated'", "document.addEventListener('focusout'");
  assert.match(handler, /const keys=ev\.detail\?\.changedKeys\|\|\[\]/);
  assert.match(handler, /if\(!keys\.includes\(STORE\)\)return/);
  assert.match(handler, /cloudExamDataPendingV92=true/);
  assert.match(answer, /db=normalizeDB\(raw\?JSON\.parse\(raw\):\{books:\[\],dailyTestLog:\[\]\}\)/);
});

test('External manual-test entries refresh the Test Center daily counter and join report totals', () => {
  assert.match(manual, /state\(\)\.externalTests\.push\(rec\)/);
  assert.match(manual, /study-os-external-tests-updated/);
  assert.match(answer, /document\.addEventListener\('study-os-external-tests-updated'/);
  assert.match(answer, /studyData\.externalTests/);
  const rows = section(study, 'function testRows(testCenterDB){', '\nfunction testsFor(date)');
  assert.match(rows, /db\.dailyTestLog/);
  assert.match(rows, /data\.externalTests/);
  assert.match(rows, /merged\.set\(r\.date/);
});

test('Review is a bidirectional bridge: it reads Test Center questions and opens the selected question', () => {
  const items = section(study, 'function reviewItems(testCenterDB){', '\nfunction countDueReviewItemsV61');
  assert.match(items, /getTestCenterDBSnapshotV164/);
  assert.match(items, /e\.questions/);
  assert.match(items, /e\.resultsApplied/);
  assert.match(items, /data\.reviewSchedule\?\./);
  assert.match(items, /data\.externalReviewItems/);
  assert.match(study, /testCenter:testCenterServiceV164/);
  assert.match(study, /getSnapshot\(\)\{const db=getTestCenterDBSnapshotV164\(\);return \{items:cloneStudyServiceValue\(reviewItems\(db\)\)/);
  assert.match(review, /SERVICES\.review\.openQuestion\(/);
  const openQuestion = section(study, 'openQuestion(id,question){', '\n  }\n }),\n reports:');
  assert.match(openQuestion, /shell\.loadModule\('test-center'\)/);
  assert.match(openQuestion, /shell\.navigate\('test-center'/);
  assert.match(openQuestion, /pasokh-open-exam/);
  assert.match(answer, /window\.addEventListener\('pasokh-open-exam'/);
});

test('Review scheduling writes a linked review plan, not a copy of the Test Center database', () => {
  const scheduler = section(study, 'function scheduleReviewSetV53(rows){', '\nfunction renderReview');
  assert.match(scheduler, /kind:'review'/);
  assert.match(scheduler, /reviewKeys:keys/);
  assert.match(scheduler, /list\.push\(/);
  assert.match(scheduler, /save\(\);setTab\('planner'\)/);
  assert.doesNotMatch(scheduler, /localStorage\.setItem\(EXAM_STORAGE/);
});

test('Reports aggregate daily Test Center attempts and external tests through a read service', () => {
  const rows = section(study, 'function testRows(testCenterDB){', '\nfunction testsFor(date)');
  assert.match(rows, /studySnapshots/);
  assert.match(rows, /bySubjectStatus/);
  assert.match(rows, /statuses\[st\]\+\+/);
  assert.match(reports, /SERVICES\.reports\.getTotals\(/);
  assert.match(study, /getTestRows\(\)\{return cloneStudyServiceValue\(testRows\(getTestCenterDBSnapshotV164\(\)\)\)\}/);
  const totals = section(study, "function getTotals(from,to,subject='all',testCenterDB){", "\nfunction donut");
  assert.match(totals, /testRows\(testCenterDB\)/);
});

test('The exam countdown and the Study OS study stopwatch remain independent state machines', () => {
  assert.match(answer, /let db=normalizeDB\(loadDB\(\)\), activeId=null,[\s\S]*?timerHandle=null/);
  assert.match(answer, /function saveTimerRemaining\(\).*invokeTestCenterSessionV167\('setTimerRemaining'/);
  assert.match(answer, /function createTestCenterSessionAdapterV167/);
  assert.match(answer, /exam\.remaining=seconds/);
  assert.match(answer, /exam\.subtestRemaining/);
  assert.match(study, /data\.settings\.stopwatch/);
  assert.match(study, /function finishStopwatch\(\)/);
  assert.match(study, /data\.sessions\.push\(session\)/);
  assert.doesNotMatch(answer, /StudyOSStudyServicesV\d+\?\.timer/);
});

test('The Test Center assets are included in the offline shell despite route-level lazy loading', () => {
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /answer-sheet-core-v146\.js\?v=167/);
  assert.match(sw, /study-os-test-center-v146\.css\?v=167/);
});
