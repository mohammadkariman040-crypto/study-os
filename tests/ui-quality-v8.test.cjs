const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'ui-quality-v8.css'), 'utf8');

function between(source, start, end) {
  const a = source.indexOf(start);
  assert.notEqual(a, -1, `Missing start marker ${start}`);
  const b = source.indexOf(end, a + start.length);
  assert.notEqual(b, -1, `Missing end marker ${end}`);
  return source.slice(a, b);
}
function evaluate(source, globals = {}, exportNames = []) {
  const context = vm.createContext({
    console, Date, Map, Set, Object, Array, Number, String, Math, Intl,
    ...globals,
  });
  const suffix = exportNames.map(name => `globalThis.__${name}=${name};`).join('\n');
  vm.runInContext(`${source}\n${suffix}`, context, { timeout: 3000 });
  return context;
}
const dateObj = iso => new Date(`${iso}T12:00:00Z`);
const addDays = (iso, n) => {
  const d = dateObj(iso); d.setUTCDate(d.getUTCDate() + n);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
};

const reportRowsSource = between(html, 'function reportRows(r){', '\nfunction recalcPlanActual()');

test('report aggregation uses one pass and preserves all daily totals for a short range', () => {
  const ctx = evaluate(reportRowsSource, { dateObj, addDays }, ['reportRows']);
  const result = ctx.__reportRows({
    from: '2026-01-01', to: '2026-01-03',
    sessions: [
      {date:'2026-01-01',duration:120}, {date:'2026-01-01',duration:30},
      {date:'2026-01-03',duration:60},
    ],
    plans: [{date:'2026-01-01',minutes:45},{date:'2026-01-02',minutes:30}],
    tasks: [{date:'2026-01-01',done:true},{date:'2026-01-01',done:false},{date:'2026-01-03',done:true}],
    tests: [{date:'2026-01-03',count:10,statuses:{correct:6,wrong:2,blank:1,answered:0,unknown:1}}],
  });
  const rows = JSON.parse(JSON.stringify(result));
  assert.deepEqual(rows.map(x=>x.date), ['2026-01-01','2026-01-02','2026-01-03']);
  assert.equal(rows[0].study, 150);
  assert.equal(rows[0].sessions, 2);
  assert.equal(rows[0].planned, 45);
  assert.equal(rows[0].tasks, 2);
  assert.equal(rows[0].tasksDone, 1);
  assert.equal(rows[1].study, 0);
  assert.equal(rows[1].planned, 30);
  assert.equal(rows[2].tests, 10);
  assert.equal(rows[2].correct, 6);
  assert.equal(rows[2].wrong, 2);
  assert.equal(rows[2].blank, 1);
  assert.equal(rows[2].unknown, 1);
});

test('large-range report aggregation remains sparse and retains every source record', () => {
  const ctx = evaluate(reportRowsSource, { dateObj, addDays }, ['reportRows']);
  const sessions = Array.from({length: 12000}, (_, i) => ({date:addDays('2017-01-01', (i*7)%3000), duration:(i%5)+1}));
  const plans = Array.from({length: 1500}, (_, i) => ({date:addDays('2017-01-01', (i*13)%3000), minutes:25}));
  const tasks = Array.from({length: 2400}, (_, i) => ({date:addDays('2017-01-01', (i*17)%3000), done:i%2===0}));
  const tests = Array.from({length: 800}, (_, i) => ({date:addDays('2017-01-01', (i*19)%3000), count:10, statuses:{correct:6,wrong:2,blank:2}}));
  const rows = JSON.parse(JSON.stringify(ctx.__reportRows({from:'2017-01-01',to:'2025-03-19',sessions,plans,tasks,tests})));
  assert.ok(rows.length <= 3000, `Expected sparse daily rows; received ${rows.length}`);
  assert.equal(rows.reduce((n,x)=>n+x.sessions,0), sessions.length);
  assert.equal(rows.reduce((n,x)=>n+x.tasks,0), tasks.length);
  assert.equal(rows.reduce((n,x)=>n+x.tests,0), tests.reduce((n,x)=>n+x.count,0));
  assert.equal(rows.reduce((n,x)=>n+x.planned,0), plans.reduce((n,x)=>n+x.minutes,0));
});

test('planned actual time recalculation is one-pass and restores session-completed flags', () => {
  const fn = between(html, 'function recalcPlanActual(){', '\nfunction deleteSession(');
  const plans = Array.from({length:2500}, (_, i) => ({id:`p${i}`, done:false}));
  const sessions = Array.from({length:12000}, (_, i) => ({planId:`p${i%2500}`,duration:(i%7)+1}));
  plans[0] = {id:'p0',done:true,doneBySession:true,doneBeforeSession:false};
  const ctx = evaluate(fn, { data:{sessions,plans:{'2026-01-01':plans}} }, ['recalcPlanActual']);
  ctx.__recalcPlanActual();
  const actuals = plans.map(x=>x.actualSeconds||0);
  assert.equal(actuals.reduce((a,b)=>a+b,0), sessions.reduce((a,b)=>a+b.duration,0));
  assert.equal(plans[0].done, true);
  assert.equal(plans[0].doneBySession, true);
  plans[0].actualSeconds=0;
  ctx.data.sessions=[];
  vm.runInContext(`${fn}\nrecalcPlanActual();`, ctx);
  assert.equal(plans[0].done, false);
  assert.equal(plans[0].doneBySession, undefined);
  assert.equal(plans[0].actualSeconds, 0);
});

test('test aggregation resolves subject names through a precomputed map', () => {
  const fn = between(html, 'function testRows(){', '\nfunction testsFor(date)');
  const db = {
    subjects:[{id:'bio',name:'زیست‌شناسی'},{id:'chem',name:'شیمی'}],
    books:[{subject:'bio',chapters:[{exams:[{id:'e1',name:'آزمون اول'}]}]},{subject:'chem',chapters:[{exams:[{id:'e2',name:'آزمون دوم'}]}]}],
    dailyTestLog:[{date:'2026-11-28',keys:['e1:1','e1:2','e2:1'],studySnapshots:{'e1:1':{status:'correct'},'e1:2':{status:'wrong'},'e2:1':{status:'blank'}}}],
  };
  const ctx = evaluate(fn, {data:{externalTests:[{date:'2026-11-28',subject:'فیزیک',total:4,correct:2,wrong:1,blank:1}]},getExamDB:()=>db}, ['testRows']);
  const rows = JSON.parse(JSON.stringify(ctx.__testRows()));
  assert.equal(rows.length,1);
  assert.equal(rows[0].count,7);
  assert.equal(rows[0].bySubject['زیست‌شناسی'],2);
  assert.equal(rows[0].bySubject['شیمی'],1);
  assert.equal(rows[0].bySubject['فیزیک'],4);
  assert.equal(rows[0].statuses.correct,3);
  assert.equal(rows[0].statuses.wrong,2);
  assert.equal(rows[0].statuses.blank,2);
  assert.doesNotMatch(fn, /subjects\)\.find|subjects\)\?\.find/);
});

test('review queue maps subject ids once, including external review items', () => {
  const fn = between(html, 'function reviewItems(){', '\nfunction updateReviewNavBadgeV53');
  const questions = Array.from({length:6000}, (_, i) => ({n:i+1,marked:i%20===0,key:1,answer:1}));
  const db = {subjects:[{id:'bio',name:'زیست‌شناسی'}],dailyTestLog:[],books:[{id:'b1',name:'کتاب',subject:'bio',chapters:[{id:'c1',name:'فصل',exams:[{id:'e1',name:'آزمون',resultsApplied:true,questions}]}]}]};
  const data = {reviewSchedule:{},reviewed:{},externalReviewItems:[{key:'x1',source:'ماز',subject:'زیست‌شناسی',question:7,dueDate:'2026-11-28'}]};
  const ctx = evaluate(fn, {getExamDB:()=>db,data,today:()=> '2026-11-28'}, ['reviewItems']);
  const items = JSON.parse(JSON.stringify(ctx.__reviewItems()));
  assert.equal(items.length,301); // 300 marked questions + one external item.
  assert.ok(items.every(x=>x.subjectId==='bio'));
  assert.equal(items.filter(x=>x.external).length,1);
  assert.doesNotMatch(fn, /subjects\.find\(/);
});

test('due-review badge counter matches the full review queue without allocating or sorting it', () => {
  const full = between(html, 'function reviewItems(){', '\nfunction countDueReviewItemsV61');
  const counter = between(html, 'function countDueReviewItemsV61(){', '\nfunction updateReviewNavBadgeV53');
  const questions = [
    {n:1,marked:true,key:1,answer:null},
    {n:2,important:true,key:1,answer:1},
    {n:3,key:1,answer:0},
    {n:4,key:1,answer:1},
    {n:5,marked:true,key:1,answer:null},
  ];
  const db = {subjects:[{id:'bio',name:'زیست‌شناسی'}],dailyTestLog:[{keys:['e1:1']}],books:[{name:'کتاب',subject:'bio',chapters:[{name:'فصل',exams:[{id:'e1',name:'آزمون',resultsApplied:true,questions}]}]}]};
  const data = {reviewSchedule:{'e1:2':{dueDate:'2026-12-05'},'e1:3':{dueDate:'2026-11-20'}},reviewed:{},externalReviewItems:[{key:'ext1',dueDate:'2026-11-28'},{key:'ext2',dueDate:'2026-12-15'}]};
  const globals = {getExamDB:()=>db,data,today:()=> '2026-11-28'};
  const ctx = evaluate(`${full}\n${counter}`, globals, ['reviewItems','countDueReviewItemsV61']);
  const expected = ctx.__reviewItems().filter(x=>x.dueDate<='2026-11-28').length;
  assert.equal(ctx.__countDueReviewItemsV61(), expected);
  assert.match(counter, /for\(const book of Array\.isArray\(db\.books\)/);
  assert.doesNotMatch(counter, /\.sort\(|\.localeCompare\(/);
  assert.match(html, /const dueCount=countDueReviewItemsV61\(\)/);
});

test('large task, review, planner and report lists are progressively rendered without truncating exports', () => {
  const effectiveTasks = between(html.slice(html.lastIndexOf('function renderTasks(){')), 'function renderTasks(){', '\n\n// Keep the time planner');
  assert.match(effectiveTasks, /visibleTasks=list\.slice\(0,taskVisibleLimitV61\)/);
  assert.match(effectiveTasks, /taskVisibleLimitV61\+=100/);
  assert.match(effectiveTasks, /نمایش \$\{fa\(Math\.min\(100,list\.length-visibleTasks\.length\)\)\} کار دیگر/);
  const planner = between(html, 'function renderPlanner(){', '\nfunction renderTasks(){');
  assert.match(planner, /selectedVisible=selected\.slice\(0,planVisibleLimitV60\)/);
  assert.match(planner, /planShowMoreV60/);
  const review = between(html, 'function drawReviewResultsV53(all){', '\n\n\n// V56:');
  assert.match(review, /visibleRows=rows\.slice\(0,visibleLimit\)/);
  assert.match(review, /reviewVisibleLimitV60\+=120/);
  const reports = between(html, 'function renderReportSessionList(sessions){', '\nfunction renderReports()');
  assert.match(reports, /sorted\.slice\(0,reportSessionsLimitV60\)/);
  assert.match(reports, /reportDailyLimitV60/);
  const exports = between(html, 'function exportTables(range=null){', '\nfunction downloadFile');
  assert.match(exports, /r\.sessions\.map/);
  assert.match(exports, /r\.plans\.map/);
  assert.match(exports, /r\.tasks\.map/);
  assert.match(exports, /r\.tests\.flatMap/);
  assert.doesNotMatch(exports, /reportSessionsLimitV60|reportDailyLimitV60|reviewVisibleLimitV60|planVisibleLimitV60|taskVisibleLimitV61/);
});

test('daily report paging reuses one sorted row snapshot and export guards warn without truncating data', () => {
  const daily = between(html, 'let reportDailyRowsSourceV61=null;', '\nfunction renderReports()');
  assert.match(daily, /if\(rows!==reportDailyRowsSourceV61\)/);
  assert.match(daily, /reportDailyRowsSortedV61=\(rows\|\|\[\]\)\.slice\(\)\.reverse\(\)/);
  assert.match(daily, /visible=sorted\.slice\(0,reportDailyLimitV60\)/);
  const guard = between(html, 'function preflightLargeTabularExportV61(range,format){', '\nfunction exportCSV');
  assert.match(guard, /total<=50000/);
  assert.match(guard, /confirm\(/);
  assert.match(html, /preflightLargeTabularExportV61\(range,'CSV'\)/);
  assert.match(html, /preflightLargeTabularExportV61\(range,'Excel'\)/);
});

test('dashboard report aggregation no longer rescans all sessions for each weekday', () => {
  const dash = html.slice(html.lastIndexOf('function renderDash(){'), html.lastIndexOf('function renderTasks(){'));
  assert.match(dash, /sessionsByDay=new Map\(week\.map/);
  assert.match(dash, /for\(const session of data\.sessions\|\|\[\]\)/);
  assert.match(dash, /testByDay=new Map\(testRows\(\)\.map/);
  assert.doesNotMatch(dash, /week\.flatMap\(d=>sessionsFor\(d\)\)/);
  assert.doesNotMatch(dash, /week\.filter\(d=>sessionsFor\(d\)/);
});

test('PDF report keeps complete export data, repeated table headers, and guarded large-print generation', () => {
  const fn = between(html, 'function printPDF(){', '\nfunction printSevenDailyPDFsV93');
  assert.match(fn, /exportTables\(r\)/);
  assert.match(fn, /printRowCount>25000/);
  assert.match(fn, /@page\{size:A4 landscape/);
  assert.match(fn, /thead\{display:table-header-group\}/);
  assert.match(fn, /id="printNow"/);
  assert.match(fn, /document\.fonts\?\.ready/);
  assert.doesNotMatch(fn, /window\.onload=\(\)=>setTimeout\(\(\)=>window\.print/);
});

test('v8 progressive controls are accessible, touch-sized, and follow reduced-motion preferences', () => {
  assert.match(html, /ui-quality-v7\.css\?v=7/);
  assert.match(html, /ui-quality-v8\.css\?v=8/);
  assert.match(css, /\.task-more-v61[\s\S]*?min-height:44px/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /@media\(max-width:620px\)/);
});

test('large Excel worksheets split into safe sheets with repeated headers and no lost rows', () => {
  const fn = between(html, 'function splitExcelSheetsV62(', '\nfunction exportExcel');
  const ctx = evaluate(fn, {}, ['splitExcelSheetsV62']);
  const body = Array.from({length:120005}, (_, i) => [`row-${i+1}`, i+1]);
  const parts = JSON.parse(JSON.stringify(ctx.__splitExcelSheetsV62([{name:'جلسه‌ها',rows:[['عنوان','شماره'],...body]}])));
  assert.equal(parts.length, 3);
  assert.deepEqual(parts.map(x => x.rows.length), [60001, 60001, 6]);
  assert.deepEqual(parts.map(x => x.rows[0]), [['عنوان','شماره'],['عنوان','شماره'],['عنوان','شماره']]);
  assert.deepEqual(parts.map(x => x.name), ['جلسه‌ها 1','جلسه‌ها 2','جلسه‌ها 3']);
  assert.ok(parts.every(x => x.rows.length <= 60001 && x.name.length <= 31));
  assert.equal(parts.reduce((n,x) => n + x.rows.length - 1, 0), body.length);
  assert.equal(parts[2].rows.at(-1)[0], 'row-120005');
});

test('PDF report follows selected daily-summary section and protects very large print jobs', () => {
  const fn = between(html, 'function printPDF(){', '\nfunction printSevenDailyPDFsV93');
  assert.match(fn, /dailySheet=allSheets\.find\(sh=>sh\.name==='خلاصه روزانه'\)/);
  assert.match(fn, /dailySummary=dailySheet\?/);
  assert.match(fn, /if\(printRowCount>50000\)/);
  assert.match(fn, /خروجی Excel به چند برگه تقسیم می‌شود/);
  assert.match(fn, /thead\{display:table-header-group\}/);
  assert.match(fn, /window\.print\(\)/);
});
