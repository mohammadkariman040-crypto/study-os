'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const core = fs.readFileSync('answer-sheet-core-v146.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('study-os-test-center-v146.css', 'utf8');
const glass = fs.readFileSync('study-os-liquid-glass-v145.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const cloud = fs.readFileSync('cloud-sync.js', 'utf8');

function extract(name, nextName) {
  const start = core.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'missing ' + name);
  const end = core.indexOf('function ' + nextName + '(', start + 1);
  assert.notEqual(end, -1, 'missing boundary after ' + name);
  return core.slice(start, end);
}
function harness(rows = [], study = {}) {
  const db = { dailyTestLog: rows };
  const calls = { persisted: 0, snapshots: 0, studySaved: 0, studyRendered: 0 };
  const ctx = {
    db,
    window: {
      StudyOSV93: {
        data: study,
        save() { calls.studySaved++; },
        render() { calls.studyRendered++; }
      }
    },
    document: { body: { classList: { contains: () => false } } },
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
    extract('dailyTestAutoMarksV146', 'syncDailyTestAutoMarks'),
    extract('syncDailyTestAutoMarks', 'clearExamAutoMarks'),
    extract('clearExamAutoMarks', 'pruneStudySpaceReviewMetadataV146'),
    extract('pruneStudySpaceReviewMetadataV146', 'removeExamDailyTestData'),
    extract('removeExamDailyTestData', 'removeExamQuestionDailyTestDataV146'),
    extract('removeExamQuestionDailyTestDataV146', 'toggleDailyTest'),
    extract('toggleDailyTest', 'renderDailyTests')
  ].join('\n');
  vm.runInNewContext(source, ctx);
  return { ctx, db, calls, study };
}

test('core v146 parses as a complete JavaScript file', () => {
  assert.doesNotThrow(() => new vm.Script(core));
});

test('legacy daily test keys migrate to manual marks without losing merged daily history', () => {
  const normalize = extract('normalizeDB', 'persist');
  const context = vm.createContext({
    DEFAULT_SUBJECTS: [
      {id:'bio',name:'زیست‌شناسی'},{id:'chem',name:'شیمی'},{id:'physics',name:'فیزیک'},
      {id:'math',name:'ریاضی'},{id:'earth',name:'زمین‌شناسی'},{id:'other',name:'سایر / عمومی'}
    ]
  });
  vm.runInContext(normalize + '\nthis.normalizeDB = normalizeDB;', context);
  const migrated = context.normalizeDB({
    books: [],
    dailyTestLog: [
      {date:'2026-12-02',keys:['e:1']},
      {date:'2026-12-02',keys:['e:2']}
    ]
  });
  assert.equal(migrated.dailyTestLog.length, 1, 'rows for the same date should merge');
  assert.deepEqual(Array.from(migrated.dailyTestLog[0].keys).sort(), ['e:1','e:2']);
  assert.deepEqual(Array.from(migrated.dailyTestLog[0].manualKeys).sort(), ['e:1','e:2']);
  assert.deepEqual(Array.from(migrated.dailyTestLog[0].autoAnswerKeys), []);
});

test('answered questions are auto-counted and bounded gap inference is deterministic', () => {
  const row = { date:'2026-12-02', keys:[], manualKeys:[], autoAnswerKeys:['e:1','e:5'], excludedKeys:[] };
  const h = harness([row]);
  h.ctx.syncDailyTestAutoMarks();
  assert.deepEqual(Array.from(row.keys).sort(), ['e:1','e:2','e:3','e:4','e:5']);
});

test('manual exclusion suppresses an inferred tick without suppressing neighboring marks', () => {
  const row = { date:'2026-12-02', keys:[], manualKeys:[], autoAnswerKeys:['e:1','e:5'], excludedKeys:['e:3'] };
  const h = harness([row]);
  h.ctx.syncDailyTestAutoMarks();
  assert.deepEqual(Array.from(row.keys).sort(), ['e:1','e:2','e:4','e:5']);
});

test('a question inside the three-question inferred gap can be manually unticked and restored', () => {
  const row = { date:'2026-12-02', keys:[], manualKeys:[], autoAnswerKeys:['e:1','e:5'], excludedKeys:[] };
  const h = harness([row]);
  h.ctx.syncDailyTestAutoMarks();
  assert.ok(row.keys.includes('e:2'));
  h.ctx.toggleDailyTest('e', 2);
  assert.ok(!row.keys.includes('e:2'), 'manual override should suppress the inferred mark');
  assert.ok(row.keys.includes('e:3') && row.keys.includes('e:4'), 'other inferred marks should remain');
  assert.ok(row.excludedKeys.includes('e:2'));
  h.ctx.toggleDailyTest('e', 2);
  assert.ok(row.keys.includes('e:2'), 'the user should be able to restore the mark');
  assert.ok(!row.excludedKeys.includes('e:2'));
});

test('clearing answers removes only this exam current-day answer ticks and preserves manual and historical records', () => {
  const today = { date:'2026-12-02', keys:[], manualKeys:['e:10'], autoAnswerKeys:['e:1','e:2','other:3'], excludedKeys:['e:2'], studySnapshots:{'e:1':{status:'answered'},'e:10':{status:'unknown'}} };
  const yesterday = { date:'2026-12-01', keys:['e:1'], manualKeys:[], autoAnswerKeys:['e:1'], excludedKeys:[], studySnapshots:{'e:1':{status:'answered'}} };
  const h = harness([today, yesterday]);
  h.ctx.syncDailyTestAutoMarks();
  h.ctx.clearExamAutoMarks('e');
  assert.deepEqual(Array.from(today.autoAnswerKeys), ['other:3']);
  assert.deepEqual(Array.from(today.excludedKeys), []);
  assert.ok(today.keys.includes('e:10'));
  assert.ok(today.keys.includes('other:3'));
  assert.ok(!today.keys.includes('e:1'));
  assert.ok(!Object.hasOwn(today.studySnapshots, 'e:1'));
  assert.deepEqual(Array.from(yesterday.autoAnswerKeys), ['e:1']);
  assert.ok(yesterday.keys.includes('e:1'));
});

test('deleting an exam removes all daily tick sources, snapshots and review metadata but keeps unrelated records', () => {
  const row = {
    date:'2026-12-02', keys:['gone:1','keep:2'], manualKeys:['gone:1','keep:2'],
    autoAnswerKeys:['gone:3','keep:4'], excludedKeys:['gone:5','keep:6'],
    studySnapshots:{'gone:1':{status:'wrong'},'keep:2':{status:'correct'}}
  };
  const study = {
    reviewSchedule:{'gone:1':{dueDate:'2026-12-03'},'keep:2':{dueDate:'2026-12-03'}},
    reviewed:{'gone:1':'2026-12-02','keep:2':'2026-12-02'}
  };
  const h = harness([row], study);
  h.ctx.removeExamDailyTestData(new Set(['gone']));
  assert.deepEqual(Array.from(row.keys), ['keep:2']);
  assert.deepEqual(Array.from(row.manualKeys), ['keep:2']);
  assert.deepEqual(Array.from(row.autoAnswerKeys), ['keep:4']);
  assert.deepEqual(Array.from(row.excludedKeys), ['keep:6']);
  assert.deepEqual(Object.keys(row.studySnapshots), ['keep:2']);
  assert.deepEqual(Object.keys(study.reviewSchedule), ['keep:2']);
  assert.deepEqual(Object.keys(study.reviewed), ['keep:2']);
  assert.equal(h.calls.studySaved, 1);
});

test('shrinking an exam range removes only deleted question keys, including review metadata', () => {
  const row = { date:'2026-12-02', keys:['e:1','e:2','e:12','other:2'], manualKeys:['e:2'], autoAnswerKeys:['e:12'], excludedKeys:['e:2'], studySnapshots:{'e:2':{},'e:12':{},'other:2':{}} };
  const study = { reviewSchedule:{'e:2':{},'e:12':{},'other:2':{}}, reviewed:{'e:2':'x','e:12':'y'} };
  const h = harness([row], study);
  h.ctx.removeExamQuestionDailyTestDataV146('e', [2]);
  assert.deepEqual(Array.from(row.keys), ['e:1','e:12','other:2']);
  assert.deepEqual(Array.from(row.manualKeys), []);
  assert.deepEqual(Array.from(row.autoAnswerKeys), ['e:12']);
  assert.deepEqual(Array.from(row.excludedKeys), []);
  assert.deepEqual(Object.keys(row.studySnapshots).sort(), ['e:12','other:2']);
  assert.deepEqual(Object.keys(study.reviewSchedule), ['e:12','other:2']);
  assert.deepEqual(Object.keys(study.reviewed), ['e:12']);
});

test('clear-all invalidates grading, clears answer-derived marks and refreshes all answer-sheet views', () => {
  assert.match(core, /\$\('clearAnswers'\)\.onclick=.*e\.resultsApplied=false;clearExamAutoMarks\(e\.id\);captureDailyTestSnapshots\(localDateKey\(\),e\.id\);persist\(\);renderDailyTests\(\);renderExam\(\);renderKey\(\);renderStats\(\)/);
});

test('all exam deletion paths clean the associated daily test references', () => {
  assert.match(core, /function deleteExamById\(id\)[\s\S]*?removeExamDailyTestData\(\[id\]\)/);
  assert.match(core, /function deleteSelectedSubject\(\)[\s\S]*?removeExamDailyTestData\(removedIds\)/);
  assert.match(core, /function deleteSelectedBook\(\)[\s\S]*?removeExamDailyTestData\(removedIds\)/);
  assert.match(core, /function deleteSelectedChapter\(\)[\s\S]*?removeExamDailyTestData\(removedIds\)/);
  assert.match(core, /\$\('deleteExam'\)\.onclick=.*removeExamDailyTestData\(\[activeId\]\)/);
});

test('editing an exam range prunes removed questions and repairs subtest membership', () => {
  assert.match(core, /removeExamQuestionDailyTestDataV146\(exam\.id,removedQuestionNums\)/);
  assert.match(core, /exam\.subtests=exam\.subtests\.map\(st=>\(\{\.\.\.st,questionNums:/);
});

test('daily tick controls expose their real state and remain visible on touch screens', () => {
  assert.match(core, /aria-pressed="\$\{state\.dailyMarked\?'true':'false'\}"/);
  assert.match(core, /mark\.setAttribute\('aria-pressed',String\(!!visual\.dailyMarked\)\)/);
  assert.match(css, /#questions \.daily-test-mark[\s\S]*?opacity:\.86!important/);
  assert.match(css, /@media\(max-width:600px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(html, /answer-sheet-core-v146\.js\?v=146/);
  assert.match(glass, /study-os-test-center-v146\.css\?v=146/);
});

test('the Test Center offline shell uses a matching versioned asset set', () => {
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v146'/);
  assert.match(sw, /answer-sheet-core-v146\.js\?v=146/);
  assert.match(sw, /study-os-test-center-v146\.css\?v=146/);
  assert.match(html, /cloud-sync\.js\?v=142/);
  assert.match(sw, /cloud-sync\.js\?v=142/);
  assert.match(cloud, /register\('\.\/sw\.js\?v=143'/);
});

test('answer progress gives calm, scoped feedback without replacing the existing stats', () => {
  assert.match(core, /progressPercent=qs\.length\?Math\.round\(answers\/qs\.length\*100\):0/);
  assert.match(core, /examProgressFill/);
  assert.match(html, /id="examProgress" role="progressbar"/);
  assert.match(html, /id="examProgressLabel"/);
  assert.match(css, /#examProgressFill/);
  assert.match(css, /#examProgressLabel/);
});

test('phone daily tick targets meet the 44px touch target while desktop stays compact', () => {
  assert.match(css, /html\.sos-device-phone #questions \.daily-test-mark\{[^}]*width:44px!important/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});
