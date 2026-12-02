'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const core = fs.readFileSync('answer-sheet-core-v146.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('study-os-test-center-v146.css', 'utf8');
const glass = fs.readFileSync('study-os-liquid-glass-v145.css', 'utf8');

function extract(name, nextName) {
  const start = core.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'missing ' + name);
  const end = core.indexOf('function ' + nextName + '(', start + 1);
  assert.notEqual(end, -1, 'missing boundary after ' + name);
  return core.slice(start, end);
}
function harness(rows = []) {
  const db = { dailyTestLog: rows };
  const calls = { persisted: 0, snapshots: 0 };
  const ctx = {
    db,
    DEFAULT_SUBJECTS: [],
    localDateKey: () => '2026-12-02',
    dailyTestRow(date = '2026-12-02') {
      let row = db.dailyTestLog.find(x => x.date === date);
      if (!row) { row = { date, keys: [], manualKeys: [], autoAnswerKeys: [], excludedKeys: [], studySnapshots: {} }; db.dailyTestLog.push(row); }
      for (const key of ['keys','manualKeys','autoAnswerKeys','excludedKeys']) if (!Array.isArray(row[key])) row[key] = [];
      return row;
    },
    persist() { calls.persisted++; },
    captureDailyTestSnapshots() { calls.snapshots++; },
    renderDailyTests() {}, renderExam() {}, renderKey() {}, renderStats() {},
    console
  };
  const source = [
    extract('syncDailyTestAutoMarks', 'clearExamAutoMarks'),
    extract('clearExamAutoMarks', 'removeExamDailyTestData'),
    extract('removeExamDailyTestData', 'isAutoDailyTestMark'),
    extract('isAutoDailyTestMark', 'toggleDailyTest'),
    extract('toggleDailyTest', 'renderDailyTests')
  ].join('\n');
  vm.runInNewContext(source, ctx);
  return { ctx, db, calls };
}

test('answered questions are auto-counted and the bounded gap inference remains deterministic', () => {
  const row = { date:'2026-12-02', keys:[], manualKeys:[], autoAnswerKeys:['e:1','e:5'], excludedKeys:[] };
  const h = harness([row]);
  h.ctx.syncDailyTestAutoMarks();
  assert.deepEqual(Array.from(row.keys).sort(), ['e:1','e:2','e:3','e:4','e:5']);
});

test('manual exclusion suppresses an inferred auto tick without suppressing neighboring marks', () => {
  const row = { date:'2026-12-02', keys:[], manualKeys:[], autoAnswerKeys:['e:1','e:5'], excludedKeys:['e:3'] };
  const h = harness([row]);
  h.ctx.syncDailyTestAutoMarks();
  assert.deepEqual(Array.from(row.keys).sort(), ['e:1','e:2','e:4','e:5']);
});

test('clearing an exam removes only its answer-derived ticks and preserves manual marks and other exams', () => {
  const row = { date:'2026-12-02', keys:[], manualKeys:['e:10'], autoAnswerKeys:['e:1','other:3'], excludedKeys:['e:2'], studySnapshots:{} };
  const h = harness([row]);
  h.ctx.syncDailyTestAutoMarks();
  const changed = h.ctx.clearExamAutoMarks('e');
  assert.equal(changed, true);
  assert.deepEqual(Array.from(row.autoAnswerKeys), ['other:3']);
  assert.ok(row.manualKeys.includes('e:10'));
  assert.ok(row.keys.includes('e:10'));
  assert.ok(row.keys.includes('other:3'));
  assert.ok(!row.keys.includes('e:1'));
});

test('deleting exams cleans all daily tick sources and snapshots but keeps unrelated exam history', () => {
  const row = {
    date:'2026-12-02', keys:['gone:1','keep:2'], manualKeys:['gone:1','keep:2'],
    autoAnswerKeys:['gone:3','keep:4'], excludedKeys:['gone:5','keep:6'],
    studySnapshots:{'gone:1':{status:'wrong'},'keep:2':{status:'correct'}}
  };
  const h = harness([row]);
  const changed = h.ctx.removeExamDailyTestData(new Set(['gone']));
  assert.equal(changed, true);
  assert.deepEqual(Array.from(row.keys), ['keep:2']);
  assert.deepEqual(Array.from(row.manualKeys), ['keep:2']);
  assert.deepEqual(Array.from(row.autoAnswerKeys), ['keep:4']);
  assert.deepEqual(Array.from(row.excludedKeys), ['keep:6']);
  assert.deepEqual(Object.keys(row.studySnapshots), ['keep:2']);
});

test('clear-all answers invalidates applied grading and rebuilds the daily test counter', () => {
  assert.match(core, /\$\('clearAnswers'\)\.onclick=.*e\.resultsApplied=false;clearExamAutoMarks\(e\.id\);captureDailyTestSnapshots\(localDateKey\(\),e\.id\);persist\(\);renderDailyTests\(\);renderExam\(\);renderKey\(\);renderStats\(\)/);
});

test('all exam deletion paths clean their daily test references', () => {
  assert.match(core, /function deleteExamById\(id\)[\s\S]*?removeExamDailyTestData\(\[id\]\)/);
  assert.match(core, /deleteSelectedSubject\(\)[\s\S]*?removeExamDailyTestData\(removedIds\)/);
  assert.match(core, /deleteSelectedBook\(\)[\s\S]*?removeExamDailyTestData\(removedIds\)/);
  assert.match(core, /deleteSelectedChapter\(\)[\s\S]*?removeExamDailyTestData\(removedIds\)/);
});

test('daily tick controls expose their actual state and remain visible on touch screens', () => {
  assert.match(core, /aria-pressed="\$\{state\.dailyMarked\?'true':'false'\}"/);
  assert.match(core, /mark\.setAttribute\('aria-pressed',String\(!!visual\.dailyMarked\)\)/);
  assert.match(css, /#questions \.daily-test-mark[\s\S]*?opacity:\.86!important/);
  assert.match(css, /@media\(max-width:600px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(html, /answer-sheet-core-v146\.js\?v=146/);
  assert.match(glass, /study-os-test-center-v146\.css\?v=146/);
});

test('legacy daily keys migrate to manual keys instead of disappearing on normalization', () => {
  const start = core.indexOf('function normalizeDB(');
  const end = core.indexOf('function persist()', start);
  const ctx = { DEFAULT_SUBJECTS: [] };
  vm.runInNewContext(core.slice(start, end), ctx);
  const legacy = ctx.normalizeDB({ books:[], dailyTestLog:[{date:'2026-12-02',keys:['old:1','old:2']}] });
  assert.deepEqual(Array.from(legacy.dailyTestLog[0].manualKeys), ['old:1','old:2']);
  assert.deepEqual(Array.from(legacy.dailyTestLog[0].autoAnswerKeys), []);
  const current = ctx.normalizeDB({ books:[], dailyTestLog:[{date:'2026-12-02',keys:['new:3'],manualKeys:[],autoAnswerKeys:['new:3']}] });
  assert.deepEqual(Array.from(current.dailyTestLog[0].manualKeys), []);
});

test('both edges of the three-question inferred gap can be manually unticked', () => {
  for (const question of [2,4]) {
    const row = {date:'2026-12-02',keys:[],manualKeys:[],autoAnswerKeys:['e:1','e:5'],excludedKeys:[]};
    const h = harness([row]);
    h.ctx.syncDailyTestAutoMarks();
    assert.ok(row.keys.includes('e:'+question));
    h.ctx.toggleDailyTest('e',question);
    assert.ok(row.excludedKeys.includes('e:'+question));
    assert.ok(!row.keys.includes('e:'+question));
  }
});
