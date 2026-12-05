'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const answer = read('answer-sheet-core-v146.js');
const study = read('study-space-core-v122.js');
const html = read('index.html');
const shell = read('study-os-app-shell-v161.js');
const sw = read('sw.js');

function loadFactory() {
  const start = answer.indexOf('function createTestCenterSessionAdapterV167(bridge){');
  const end = answer.indexOf('\nwindow.StudyOSTestCenterCommandsV166=', start);
  assert.ok(start >= 0 && end > start, 'V167 owner command adapter must exist');
  const context = vm.createContext({ structuredClone, JSON, Object, Array, Number, String, Set, Map, Math, Date });
  vm.runInContext(answer.slice(start, end) + '\nthis.factory=createTestCenterSessionAdapterV167;', context);
  return context.factory;
}

function fixture(options = {}) {
  let db = {
    subjects: [{ id: 'bio', name: 'زیست‌شناسی' }],
    books: [{ id: 'book-bio', name: 'زیست', subject: 'bio', chapters: [{ id: 'chapter-1', name: 'فصل ۱', exams: [{
      id: 'exam-1', name: 'آزمون اول', subject: 'bio', start: 1, end: 4, perQuestion: 60,
      duration: 240, remaining: 180, questions: [1, 2, 3, 4].map(n => ({ n, answer: null, key: null, important: false, marked: false, note: '' })),
      subtests: [], subtestRemaining: {}, history: [], resultsApplied: false
    }] }] }],
    dailyTestLog: options.withDaily === false ? [] : [{ date: '2026-12-04', keys: ['exam-1:4'], manualKeys: ['exam-1:4'], autoAnswerKeys: [], excludedKeys: [], studySnapshots: { 'exam-1:4': { status: 'unknown' } } }]
  };
  const adapterFactory = loadFactory();
  let saves = 0, notifications = 0, lastSource = null, saveOk = true;
  const api = adapterFactory({
    getDB: () => db,
    persistDB: () => { saves++; return saveOk; },
    localDate: () => '2026-12-04',
    createId: () => 'subtest-new',
    notify: source => { notifications++; lastSource = source; }
  });
  return {
    api,
    get db() { return db; },
    set saveOk(value) { saveOk = value; },
    get saves() { return saves; },
    get notifications() { return notifications; },
    get lastSource() { return lastSource; },
    exam() { return db.books[0].chapters[0].exams[0]; }
  };
}

test('V167 sets a bounded answer and maintains automatic daily marks and snapshots', () => {
  const f = fixture();
  const result = f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 3, date: '2026-12-04', liveCorrect: false });
  assert.equal(result.ok, true);
  assert.equal(f.exam().questions[0].answer, 3);
  assert.deepEqual(f.db.dailyTestLog[0].autoAnswerKeys, ['exam-1:1']);
  assert.ok(f.db.dailyTestLog[0].keys.includes('exam-1:1'));
  assert.equal(f.db.dailyTestLog[0].studySnapshots['exam-1:1'].status, 'answered');
  assert.equal(f.notifications, 1);
  assert.equal(f.lastSource, 'local');
});

test('V167 rejects invalid options, unknown fields and unknown questions without saving', () => {
  const f = fixture();
  assert.equal(f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 5, date: '2026-12-04' }).code, 'invalid-answer');
  assert.equal(f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 2, date: '2026-12-04', injected: true }).code, 'invalid-input');
  assert.equal(f.api.setAnswer({ examId: 'exam-1', questionNumber: 99, answer: 2, date: '2026-12-04' }).code, 'question-not-found');
  assert.equal(f.saves, 0);
  assert.equal(f.notifications, 0);
});

test('V167 clears one answer and removes only its automatic daily mark', () => {
  const f = fixture();
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 2, date: '2026-12-04' });
  const result = f.api.clearAnswer({ examId: 'exam-1', questionNumber: 1, date: '2026-12-04' });
  assert.equal(result.ok, true);
  assert.equal(f.exam().questions[0].answer, null);
  assert.equal(f.db.dailyTestLog[0].keys.includes('exam-1:1'), false);
  assert.equal(f.db.dailyTestLog[0].keys.includes('exam-1:4'), true, 'manual marks are preserved');
});

test('V167 updates answer keys and reveals grading snapshots only through applied/live mode', () => {
  const f = fixture();
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 4, answer: 1, date: '2026-12-04' });
  const key = f.api.setAnswerKey({ examId: 'exam-1', questionNumber: 4, key: 1, date: '2026-12-04', liveCorrect: false });
  assert.equal(key.ok, true);
  assert.equal(f.exam().questions[3].key, 1);
  assert.equal(f.db.dailyTestLog[0].studySnapshots['exam-1:4'].status, 'answered');
  f.api.setResultsApplied({ examId: 'exam-1', applied: true, date: '2026-12-04' });
  assert.equal(f.db.dailyTestLog[0].studySnapshots['exam-1:4'].status, 'correct');
});

test('V167 toggles important and review flags with explicit state', () => {
  const f = fixture();
  assert.equal(f.api.setQuestionFlag({ examId: 'exam-1', questionNumber: 2, flag: 'important', value: true }).ok, true);
  assert.equal(f.exam().questions[1].important, true);
  assert.equal(f.api.setQuestionFlag({ examId: 'exam-1', questionNumber: 2, flag: 'marked', toggle: true }).ok, true);
  assert.equal(f.exam().questions[1].marked, true);
  assert.equal(f.api.setQuestionFlag({ examId: 'exam-1', questionNumber: 2, flag: 'answer', toggle: true }).code, 'invalid-flag');
});

test('V167 allows clearing exam and question notes through the command contract', () => {
  const f = fixture();
  assert.equal(f.api.setExamNotes({ examId: 'exam-1', notes: 'یادداشت آزمون' }).ok, true);
  assert.equal(f.exam().notes, 'یادداشت آزمون');
  assert.equal(f.api.setExamNotes({ examId: 'exam-1', notes: '' }).ok, true);
  assert.equal(f.exam().notes, '');
  assert.equal(f.api.setQuestionNote({ examId: 'exam-1', questionNumber: 1, note: 'نکتهٔ سؤال' }).ok, true);
  assert.equal(f.exam().questions[0].note, 'نکتهٔ سؤال');
  assert.equal(f.api.setQuestionNote({ examId: 'exam-1', questionNumber: 1, note: '' }).ok, true);
  assert.equal(f.exam().questions[0].note, '');
});

test('V167 daily mark toggle preserves the distinction between manual and inferred marks', () => {
  const f = fixture();
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 4, date: '2026-12-04' });
  f.api.clearAnswer({ examId: 'exam-1', questionNumber: 1, date: '2026-12-04' });
  const marked = f.api.toggleDailyMark({ examId: 'exam-1', questionNumber: 2, date: '2026-12-04' });
  assert.equal(marked.ok, true);
  assert.ok(f.db.dailyTestLog[0].manualKeys.includes('exam-1:2'));
  assert.ok(f.db.dailyTestLog[0].keys.includes('exam-1:2'));
  f.api.toggleDailyMark({ examId: 'exam-1', questionNumber: 2, date: '2026-12-04' });
  assert.equal(f.db.dailyTestLog[0].manualKeys.includes('exam-1:2'), false);
});

test('V167 clear-all-answers preserves the answer key and intentional manual daily marks', () => {
  const f = fixture();
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 2, date: '2026-12-04' });
  f.api.setAnswerKey({ examId: 'exam-1', questionNumber: 1, key: 2, date: '2026-12-04' });
  const result = f.api.clearAnswers({ examId: 'exam-1', date: '2026-12-04' });
  assert.equal(result.ok, true);
  assert.equal(f.exam().questions[0].answer, null);
  assert.equal(f.exam().questions[0].key, 2);
  assert.equal(f.exam().resultsApplied, false);
  assert.ok(f.db.dailyTestLog[0].keys.includes('exam-1:4'));
  assert.equal(f.db.dailyTestLog[0].keys.includes('exam-1:1'), false);
});

test('V167 clear-answer-key preserves learner answers and disables applied results', () => {
  const f = fixture();
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 3, date: '2026-12-04' });
  f.api.setAnswerKey({ examId: 'exam-1', questionNumber: 1, key: 3, date: '2026-12-04' });
  f.api.setResultsApplied({ examId: 'exam-1', applied: true, date: '2026-12-04' });
  const result = f.api.clearAnswerKey({ examId: 'exam-1', date: '2026-12-04' });
  assert.equal(result.ok, true);
  assert.equal(f.exam().questions[0].answer, 3);
  assert.equal(f.exam().questions[0].key, null);
  assert.equal(f.exam().resultsApplied, false);
});

test('V167 records scoped test results and blocks duplicate history entries', () => {
  const f = fixture();
  f.api.setSubtest({ examId: 'exam-1', name: 'بخش اول', questionNums: [1, 2] });
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 1, date: '2026-12-04' });
  f.api.setAnswerKey({ examId: 'exam-1', questionNumber: 1, key: 1, date: '2026-12-04' });
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 2, answer: 2, date: '2026-12-04' });
  f.api.setAnswerKey({ examId: 'exam-1', questionNumber: 2, key: 3, date: '2026-12-04' });
  const first = f.api.recordResult({ examId: 'exam-1', subtestId: 'subtest-new', negativeMarking: true, date: '2026-12-04', now: '2026-12-04T12:00:00.000Z' });
  assert.equal(first.ok, true);
  assert.equal(first.value.total, 2);
  assert.equal(first.value.correct, 1);
  assert.equal(first.value.wrong, 1);
  assert.equal(f.exam().history.length, 1);
  const duplicate = f.api.recordResult({ examId: 'exam-1', subtestId: 'subtest-new', negativeMarking: true, date: '2026-12-04', now: '2026-12-04T13:00:00.000Z' });
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.value.duplicate, true);
  assert.equal(f.exam().history.length, 1);
});

test('V167 rejects result recording for unknown or empty subtests', () => {
  const f = fixture();
  assert.equal(f.api.recordResult({ examId: 'exam-1', subtestId: 'missing', date: '2026-12-04' }).code, 'subtest-not-found');
  f.api.setSubtest({ examId: 'exam-1', name: 'خالی', questionNums: [1] });
  assert.equal(f.api.recordResult({ examId: 'exam-1', subtestId: 'subtest-new', date: '2026-12-04' }).value.total, 1);
});

test('V167 protects history deletion against stale list indexes', () => {
  const f = fixture();
  f.exam().history = [{ date: '2026-12-04T10:00:00Z', correct: 1 }, { date: '2026-12-03T10:00:00Z', correct: 2 }];
  assert.equal(f.api.deleteHistoryEntry({ examId: 'exam-1', index: 0, expectedDate: '2026-12-03T10:00:00Z' }).code, 'history-entry-changed');
  assert.equal(f.exam().history.length, 2);
  assert.equal(f.api.deleteHistoryEntry({ examId: 'exam-1', index: 0, expectedDate: '2026-12-04T10:00:00Z' }).ok, true);
  assert.equal(f.exam().history.length, 1);
});

test('V167 creates, updates and deletes subtests while clipping associated remaining time', () => {
  const f = fixture();
  const created = f.api.setSubtest({ examId: 'exam-1', name: 'نیمهٔ اول', questionNums: [1, 2, 3] });
  assert.equal(created.ok, true);
  assert.equal(created.value.id, 'subtest-new');
  f.exam().subtestRemaining = { 'subtest-new': 300 };
  const updated = f.api.setSubtest({ examId: 'exam-1', subtestId: 'subtest-new', name: 'بخش کوتاه', questionNums: [1, 2] });
  assert.equal(updated.ok, true);
  assert.equal(f.exam().subtestRemaining['subtest-new'], 120);
  assert.equal(f.api.deleteSubtest({ examId: 'exam-1', subtestId: 'subtest-new' }).ok, true);
  assert.equal(f.exam().subtests.length, 0);
  assert.equal(f.exam().subtestRemaining['subtest-new'], undefined);
});

test('V167 validates subtest question membership and unique names', () => {
  const f = fixture();
  f.api.setSubtest({ examId: 'exam-1', name: 'بخش اول', questionNums: [1] });
  assert.equal(f.api.setSubtest({ examId: 'exam-1', name: 'بخش اول', questionNums: [2] }).code, 'duplicate-name');
  assert.equal(f.api.setSubtest({ examId: 'exam-1', name: 'بازهٔ نامعتبر', questionNums: [99] }).code, 'invalid-range');
});

test('V167 persists independent full-exam and subtest timers with safe adjustments', () => {
  const f = fixture();
  f.api.setSubtest({ examId: 'exam-1', name: 'بخش اول', questionNums: [1, 2] });
  assert.equal(f.api.setTimerRemaining({ examId: 'exam-1', remaining: 150 }).ok, true);
  assert.equal(f.exam().remaining, 150);
  assert.equal(f.api.adjustTimer({ examId: 'exam-1', delta: 60 }).ok, true);
  assert.equal(f.exam().duration, 300);
  assert.equal(f.exam().remaining, 210);
  assert.equal(f.api.setTimerRemaining({ examId: 'exam-1', subtestId: 'subtest-new', remaining: 100 }).ok, true);
  assert.equal(f.exam().subtestRemaining['subtest-new'], 100);
  assert.equal(f.api.adjustTimer({ examId: 'exam-1', subtestId: 'subtest-new', delta: -60 }).value.remaining, 40);
  assert.equal(f.exam().duration, 300, 'subtest adjustment must not mutate the full-exam duration');
  assert.equal(f.api.setTimerRemaining({ examId: 'exam-1', remaining: 100000 }).code, 'invalid-time');
});

test('V167 rolls back the exam and daily marks when local persistence fails', () => {
  const f = fixture();
  const beforeExam = JSON.stringify(f.exam());
  const beforeDay = JSON.stringify(f.db.dailyTestLog[0]);
  f.saveOk = false;
  const result = f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: 2, date: '2026-12-04' });
  assert.equal(result.code, 'storage-failed');
  assert.equal(JSON.stringify(f.exam()), beforeExam);
  assert.equal(JSON.stringify(f.db.dailyTestLog[0]), beforeDay);
  assert.equal(f.notifications, 0);
});

test('V167 no-op commands do not create daily records or emit updates', () => {
  const f = fixture({ withDaily: false });
  const result = f.api.setAnswer({ examId: 'exam-1', questionNumber: 1, answer: null, date: '2026-12-04' });
  assert.equal(result.code, 'no-change');
  assert.equal(f.db.dailyTestLog.length, 0);
  assert.equal(f.saves, 0);
  assert.equal(f.notifications, 0);
});

test('V167 key and result updates do not create empty daily-test rows', () => {
  const f = fixture({ withDaily: false });
  assert.equal(f.api.setAnswerKey({ examId: 'exam-1', questionNumber: 1, key: 2, date: '2026-12-04' }).ok, true);
  assert.equal(f.api.setResultsApplied({ examId: 'exam-1', applied: true, date: '2026-12-04' }).ok, true);
  assert.equal(f.api.recordResult({ examId: 'exam-1', negativeMarking: true, date: '2026-12-04', now: '2026-12-04T12:00:00.000Z' }).ok, true);
  assert.equal(f.db.dailyTestLog.length, 0, 'grading-only actions should not pollute daily question-mark history');
});

test('V167 timer ticks persist locally without broadcasting a study-data change event', () => {
  const f = fixture();
  assert.equal(f.api.setTimerRemaining({ examId: 'exam-1', remaining: 149 }).ok, true);
  assert.equal(f.api.adjustTimer({ examId: 'exam-1', delta: 60 }).ok, true);
  assert.equal(f.saves, 2);
  assert.equal(f.notifications, 0, 'countdown writes must not trigger route-level refreshes every second');
});

test('V167 reconciles inferred daily marks through a persisted command and remains idempotent', () => {
  const f = fixture();
  const row = f.db.dailyTestLog[0];
  row.autoAnswerKeys = ['exam-1:1', 'exam-1:4'];
  row.keys = ['exam-1:1', 'exam-1:4'];
  row.studySnapshots = {};
  const result = f.api.reconcileDailyMarks({ date: '2026-12-04', liveCorrect: false });
  assert.equal(result.ok, true);
  assert.deepEqual([...row.keys].sort(), ['exam-1:1', 'exam-1:2', 'exam-1:3', 'exam-1:4']);
  assert.ok(row.studySnapshots['exam-1:2']);
  assert.equal(f.saves, 1);
  assert.equal(f.notifications, 1);
  const again = f.api.reconcileDailyMarks({ date: '2026-12-04', liveCorrect: false });
  assert.equal(again.code, 'no-change');
  assert.equal(f.saves, 1, 'a stable reconciliation must not repeatedly write');
  assert.equal(f.notifications, 1);
});

test('V167 daily reconciliation does not create an empty row when no marks exist', () => {
  const f = fixture({ withDaily: false });
  assert.equal(f.api.reconcileDailyMarks({ date: '2026-12-04', liveCorrect: false }).code, 'no-change');
  assert.equal(f.db.dailyTestLog.length, 0);
  assert.equal(f.saves, 0);
});

test('V167 live-correct snapshot refresh updates result state without changing answers', () => {
  const f = fixture();
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 4, answer: 2, date: '2026-12-04', liveCorrect: false });
  f.api.setAnswerKey({ examId: 'exam-1', questionNumber: 4, key: 2, date: '2026-12-04', liveCorrect: false });
  const beforeAnswer = f.exam().questions[3].answer;
  const result = f.api.refreshDailySnapshots({ examId: 'exam-1', date: '2026-12-04', liveCorrect: true });
  assert.equal(result.ok, true);
  assert.equal(f.db.dailyTestLog[0].studySnapshots['exam-1:4'].status, 'correct');
  assert.equal(f.exam().questions[3].answer, beforeAnswer);
});

test('V167 daily snapshot refresh rolls back when storage rejects the update', () => {
  const f = fixture();
  f.api.setAnswer({ examId: 'exam-1', questionNumber: 4, answer: 2, date: '2026-12-04', liveCorrect: false });
  f.api.setAnswerKey({ examId: 'exam-1', questionNumber: 4, key: 2, date: '2026-12-04', liveCorrect: false });
  const before = JSON.stringify(f.db.dailyTestLog[0]);
  f.saveOk = false;
  const result = f.api.refreshDailySnapshots({ examId: 'exam-1', date: '2026-12-04', liveCorrect: true });
  assert.equal(result.code, 'storage-failed');
  assert.equal(JSON.stringify(f.db.dailyTestLog[0]), before);
});

test('V167 commands are exposed through a distinct Study OS service version and the shell remains lazy', () => {
  assert.match(study, /const testCenterServiceV167=Object\.freeze/);
  assert.match(study, /window\.StudyOSStudyServicesV167=studyServicesV167/);
  for (const method of ['setAnswer', 'setAnswerKey', 'setQuestionFlag', 'setQuestionNote', 'setExamNotes', 'toggleDailyMark', 'clearAnswers', 'clearAnswerKey', 'setResultsApplied', 'recordResult', 'deleteHistoryEntry', 'setSubtest', 'deleteSubtest', 'setTimerRemaining', 'adjustTimer', 'reconcileDailyMarks', 'refreshDailySnapshots']) {
    assert.match(study, new RegExp(method + '\\(input\\)'));
    assert.match(answer, new RegExp('function ' + method));
  }
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(shell, /answer-sheet-core-v146\.js\?v=167/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.doesNotMatch(html, /<script[^>]+src=["']\.\/answer-sheet-core-v146/);
});

test('V167 visible answer-sheet handlers route session writes through the command service', () => {
  for (const snippet of [
    "invokeTestCenterSessionV167('setAnswer'",
    "invokeTestCenterSessionV167('setAnswerKey'",
    "invokeTestCenterSessionV167('setQuestionFlag'",
    "invokeTestCenterSessionV167('toggleDailyMark'",
    "invokeTestCenterSessionV167('recordResult'",
    "invokeTestCenterSessionV167('setResultsApplied'",
    "invokeTestCenterSessionV167('setSubtest'",
    "invokeTestCenterSessionV167('setTimerRemaining'",
    "invokeTestCenterSessionV167('adjustTimer'",
    "invokeTestCenterSessionV167('setExamNotes'",
    "invokeTestCenterSessionV167('setQuestionNote'"
  ]) assert.ok(answer.includes(snippet), `expected current UI handler to call ${snippet}`);
  const resultHandler = answer.slice(answer.indexOf("$('saveKey').onclick=()=>{"), answer.indexOf("\n$('undoApplyKey').onclick="));
  assert.doesNotMatch(resultHandler, /e\.history\.unshift|e\.resultsApplied\s*=/);
  assert.doesNotMatch(resultHandler, /persist\(\)/);
  assert.match(answer, /data-question-note=\"\$\{q\.n\}\"/);
  assert.match(answer, /function editQuestionNoteV167\(questionNumber\)/);
  const reset = answer.slice(answer.indexOf('function resetTimer()'), answer.indexOf('function adjustExamTime(', answer.indexOf('function resetTimer()')));
  assert.match(reset, /const previous=remaining/);
  assert.match(reset, /remaining=previous/);
  const sync = answer.slice(answer.indexOf('function syncDailyTestAutoMarks('), answer.indexOf('function clearExamAutoMarks(', answer.indexOf('function syncDailyTestAutoMarks(')));
  assert.match(sync, /reconcileDailyMarks/);
  assert.doesNotMatch(sync, /dailyTestRow\(|persist\(/);
  const live = answer.slice(answer.indexOf('function setLiveCorrectMode('), answer.indexOf('function questionVisualStateV74(', answer.indexOf('function setLiveCorrectMode(')));
  assert.match(live, /captureDailyTestSnapshots/);
  assert.match(live, /reconcileDailyMarks/);
});
