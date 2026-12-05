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
  let ctx;
  ctx = {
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
    liveCorrectMode: false,
    invokeTestCenterSessionV167(name, input) {
      if (name === 'reconcileDailyMarks') {
        const row = db.dailyTestLog.find(item => item.date === input.date);
        if (!row) return {ok:true,code:'no-change',value:{autoKeys:[]}};
        const auto = ctx.dailyTestAutoMarksV146(row), excluded = new Set(row.excludedKeys || []);
        const next = [...new Set([...auto, ...(row.manualKeys || [])].map(String).filter(key => !excluded.has(key)))];
        row.keys = next;
        row.studySnapshots = row.studySnapshots || {};
        for (const key of Object.keys(row.studySnapshots)) if (!next.includes(key)) delete row.studySnapshots[key];
        return {ok:true,code:'daily-marks-reconciled',value:{autoKeys:[...auto]}};
      }
      if (name !== 'toggleDailyMark') return { ok:false, code:'unsupported-command' };
      const row = ctx.dailyTestRow(input.date), key = String(input.examId)+':'+String(input.questionNumber);
      const auto = ctx.dailyTestAutoMarksV146(row), marked = row.keys.includes(key);
      if (marked) { row.manualKeys = row.manualKeys.filter(value=>value!==key); if (auto.has(key) && !row.excludedKeys.includes(key)) row.excludedKeys.push(key); }
      else { row.excludedKeys = row.excludedKeys.filter(value=>value!==key); if (!auto.has(key) && !row.manualKeys.includes(key)) row.manualKeys.push(key); }
      ctx.syncDailyTestAutoMarks(); ctx.captureDailyTestSnapshots(); ctx.persist(); return {ok:true};
    },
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
  ctx.globalThis = ctx;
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

test('clear-all routes through V167 and refreshes all answer-sheet views without direct DB writes', () => {
  const start=core.indexOf("$('clearAnswers').onclick="),end=core.indexOf("$('saveNotes').onclick=",start),handler=core.slice(start,end);
  assert.match(handler, /invokeTestCenterSessionV167\('clearAnswers'/);
  assert.match(handler, /renderDailyTests\(\);renderExam\(\);renderKey\(\);renderStats\(\)/);
  assert.doesNotMatch(handler, /e\.resultsApplied=false|clearExamAutoMarks|persist\(\)/);
});

test('all exam hierarchy deletion paths use the v166 transactional command service', () => {
  const start=core.indexOf('function deleteExamById(id){'),end=core.indexOf('\nfunction showCategoryMessage',start);
  const handlers=core.slice(start,end);
  for(const command of ['deleteExam','deleteSubject','deleteBook','deleteChapter'])assert.ok(handlers.includes('.'+command+'('),command+' must use the shared command service');
  assert.match(core, /\$\('deleteExam'\)\.onclick=.*deleteExamById\(activeId\)/);
  assert.match(core, /function removeLinkedRecords\(db,study,examIds,questionMap\)/);
  assert.match(core, /for\(const field of \[?'keys'|'manualKeys'|'autoAnswerKeys'|'excludedKeys'/);
});

test('editing an exam range uses the transactional command and asks before pruning linked question data', () => {
  const start=core.indexOf('function saveEditedExam(){'),end=core.indexOf('\nfunction deleteExamById',start),edit=core.slice(start,end);
  assert.match(edit, /\.updateExam\(/);
  assert.match(edit, /نشان‌های تست روزانه و زمان‌بندی مرور مرتبط نیز پاک می‌شوند/);
  assert.doesNotMatch(edit, /removeExamQuestionDailyTestDataV146|exam\.questions=/);
  assert.match(core, /questionNums:\[\.\.\.new Set\(\(Array\.isArray\(st\.questionNums\)/);
});

test('daily tick controls expose their real state and remain visible on touch screens', () => {
  assert.match(core, /aria-pressed="\$\{state\.dailyMarked\?'true':'false'\}"/);
  assert.match(core, /mark\.setAttribute\('aria-pressed',String\(!!visual\.dailyMarked\)\)/);
  assert.match(css, /#questions \.daily-test-mark[\s\S]*?opacity:\.86!important/);
  assert.match(css, /@media\(max-width:600px\)/);
  assert.match(css, /:focus-visible/);
  const shell = fs.readFileSync('study-os-app-shell-v161.js', 'utf8');
  assert.doesNotMatch(html, /<script[^>]+src=[\"']\.\/answer-sheet-core-v146\.js\?v=167/);
  assert.match(shell, /study-os-test-center-v146\.css\?v=167/);
  assert.match(shell, /answer-sheet-core-v146\.js\?v=167/);
  assert.doesNotMatch(glass, /study-os-test-center-v146\.css/, 'Test Center styles must not be imported globally');
});

test('the Test Center offline shell uses a matching versioned asset set', () => {
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /answer-sheet-core-v146\.js\?v=167/);
  assert.match(sw, /study-os-test-center-v146\.css\?v=167/);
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


test('Test Center change notifications fire after successful local persistence only', () => {
  const start = core.indexOf('function notifyTestCenterDataChangedV164(');
  const end = core.indexOf('\nfunction localDateKey', start);
  assert.ok(start >= 0 && end > start, 'v164 notification and persistence functions must exist');
  const source = core.slice(start, end);
  const sent = [];
  let fail = false;
  const context = vm.createContext({
    window: { dispatchEvent(event) { sent.push(event); return true; } },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } },
    localStorage: { setItem() { if (fail) throw new Error('quota'); } },
    db: { books: [] }, STORE: 'pasokhBargDigitalV2', Date, JSON, console,
    showCategoryMessage() {}
  });
  vm.runInContext(source + '\nthis.persist = persist;', context);
  assert.equal(context.persist(), true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].type, 'studyos:test-center:data-changed');
  assert.equal(sent[0].detail.source, 'local');
  fail = true;
  context.persist();
  assert.equal(sent.length, 1, 'failed persistence must not announce a Test Center change');
});

test('remote Test Center snapshots announce only after the in-memory DB has refreshed', () => {
  const handler = core.slice(core.indexOf('function refreshExamAfterCloudV89()'), core.indexOf("window.addEventListener('studyos:cloud-data-updated'"));
  assert.match(handler, /db=normalizeDB\(raw\?JSON\.parse\(raw\):\{books:\[\],dailyTestLog:\[\]\}\);cloudExamDataPendingV92=false;notifyTestCenterDataChangedV164\('cloud'\)/);
});
