const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const ext = fs.readFileSync(path.join(ROOT, 'study-os-v93.js'), 'utf8');
const core = fs.readFileSync(path.join(ROOT, 'study-space-core-v122.js'), 'utf8');
const assistantUi = fs.readFileSync(path.join(ROOT, 'assistant-module-v161.js'), 'utf8');
const answerSheet = fs.readFileSync(path.join(ROOT, 'answer-sheet-core-v146.js'), 'utf8');
const reviewModule = fs.readFileSync(path.join(ROOT, 'review-module-v154.js'), 'utf8');
const reportsModule = fs.readFileSync(path.join(ROOT, 'reports-module-v153.js'), 'utf8');
const appShell = fs.readFileSync(path.join(ROOT, 'study-os-app-shell-v161.js'), 'utf8');
const sync = fs.readFileSync(path.join(ROOT, 'cloud-sync.js'), 'utf8');
const adminFn = fs.readFileSync(path.join(ROOT, 'supabase/functions/study-admin/index.ts'), 'utf8');
const aiFn = fs.readFileSync(path.join(ROOT, 'supabase/functions/study-ai/index.ts'), 'utf8');
const stableHtmlPath = process.env.STUDY_OS_V91_INDEX || '/mnt/data/compare-v91/index.html';
const stableHtml = fs.existsSync(stableHtmlPath) ? fs.readFileSync(stableHtmlPath, 'utf8') : null;

function extractBetween(source, start, end) {
  const a = source.indexOf(start);
  assert.notEqual(a, -1, `Missing start marker: ${start}`);
  const b = source.indexOf(end, a + start.length);
  assert.notEqual(b, -1, `Missing end marker: ${end}`);
  return source.slice(a, b);
}
function extractFunction(source, functionName, nextMarker) {
  return extractBetween(source, `function ${functionName}(`, nextMarker);
}
function evalInContext(code, values = {}) {
  const ctx = vm.createContext({ ...values, console, Intl, Date, Map, Set, URL, URLSearchParams });
  vm.runInContext(code, ctx, { timeout: 1000 });
  return ctx;
}
function datesIn(block) {
  // Source schedules use both tuple arrays ['YYYY-MM-DD', note] and object rows {date:'...'};
  // match the date values themselves instead of assuming one representation.
  return [...block.matchAll(/['\"]((?:1405|1406)-\d{2}-\d{2})['\"]/g)].map(m => m[1]);
}

// 1. Basic syntax and packaging invariants.
test('active app modules, sync layer and service worker parse and are wired to the v161 shell', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const [name, source] of [
    ['extension', ext], ['sync', sync], ['study core', core], ['answer sheet', answerSheet],
    ['assistant', assistantUi], ['app shell', appShell], ['service worker', sw]
  ]) new vm.Script(source, { filename: `${name}.js` });
  assert.match(html, /cloud-sync\.js\?v=142/);
  assert.match(html, /study-os-v93\.base-v161\.css\?v=161/);
  assert.match(html, /study-os-v93\.js\?v=161/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(sync, /function registerWorker\(\)/);
  assert.match(sync, /sw\.js\?v=143/);
  assert.match(ext, /alertVolume/);
  const examTone = extractFunction(answerSheet, 'playTimerEndChime', 'function startTimer');
  assert.match(examTone, /prefs\.alertTone/);
  assert.match(examTone, /StudyOSMediaV93\?\.duck/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
});
test('Persian timer digit formatting remains byte-identical to stable v91', { skip: !stableHtml }, () => {
  const faLine = s => s.match(/^const fa=n=>String\(n\)\.replace\(\\\/d\\\/g,d=>.*?;$/m)?.[0];
  const fmtLine = s => s.match(/^function fmt\(sec\)\{.*?\}$/m)?.[0];
  assert.equal(faLine(html), faLine(stableHtml));
  assert.equal(fmtLine(html), fmtLine(stableHtml));
  assert.match(fmtLine(html), /padStart\(2,'۰'\)/);
});

// 2. Off-platform tests are subtracted from the aggregated report rows before AI context lists them separately.
test('AI context does not double-count manual tests included in API.testRows', () => {
  const helper = extractFunction(ext, 'answerSheetRowsOnly', 'function buildPerformanceSummary()');
  const summaryFn = extractFunction(ext, 'buildPerformanceSummary', 'async function sendAiMessage()');
  const manual = [{
    id: 'm1', date: '2026-11-27', name: 'نمونه ماز', source: 'ماز', subject: 'زیست‌شناسی',
    total: 25, correct: 16, wrong: 7, blank: 2, percent: 54.67, percentIsOfficial: true,
    computedPercent: 54.6667, taraz: 8768, rank: 78
  }];
  const aggregate = [{
    date: '2026-11-27', count: 30, bySubject: { 'زیست‌شناسی': 30 },
    bySubjectStatus: { 'زیست‌شناسی': { correct: 19, wrong: 8, blank: 3, answered: 0, unknown: 0 } },
    statuses: { correct: 19, wrong: 8, blank: 3, answered: 0, unknown: 0 }
  }];
  const ctx = evalInContext(`${helper}\n${summaryFn}`, { API: { testRows: aggregate }, state: () => ({ externalTests: manual }) });
  const result = ctx.buildPerformanceSummary();
  assert.match(result, /کل 5 \| درست 3، غلط 1، نزده 1/);
  assert.match(result, /نمونه ماز \(ماز\)/);
  assert.match(result, /درصد رسمی درج‌شده 54\.67٪/);
  assert.match(result, /تراز رسمی 8768/);
  assert.match(result, /رتبه رسمی 78/);
  assert.equal((result.match(/نمونه ماز/g) || []).length, 1);
});

test('AI target range is withheld until three comparable manual results exist', () => {
  const helper = extractFunction(ext, 'answerSheetRowsOnly', 'function buildPerformanceSummary()');
  const summaryFn = extractFunction(ext, 'buildPerformanceSummary', 'async function sendAiMessage()');
  const makeTest = (date, percent) => ({ id: date, date, name: 'آزمون', source: 'ماز', subject: 'فیزیک', total: 20, correct: 10, wrong: 5, blank: 5, percent, percentIsOfficial: true, taraz: null, rank: null });
  const two = [makeTest('2026-10-01', 40), makeTest('2026-10-15', 50)];
  const c2 = evalInContext(`${helper}\n${summaryFn}`, { API: { testRows: [] }, state: () => ({ externalTests: two }) });
  const r2 = c2.buildPerformanceSummary();
  assert.match(r2, /فقط 2 نتیجهٔ ثبت‌شده/);
  assert.doesNotMatch(r2, /هدف تمرینی شخصیِ پیشنهادی با افزودن/);
  const three = [...two, makeTest('2026-10-29', 60)];
  const c3 = evalInContext(`${helper}\n${summaryFn}`, { API: { testRows: [] }, state: () => ({ externalTests: three }) });
  const r3 = c3.buildPerformanceSummary();
  assert.match(r3, /میانگین سه آزمون اخیر 50\.00٪/);
  assert.match(r3, /هدف تمرینی شخصیِ پیشنهادی با افزودن ۵ تا ۱۰ واحد درصد: 55\.00 تا 60\.00٪/);
});

// 3. Source-derived calendar schedule: 23 Kanoon, 17 Maz, 17 Arman stages.
test('calendar seed date counts and test-day weekdays match the source schedules', () => {
  const jalaliHelpers = extractBetween(ext.slice(ext.indexOf('function pad(')), 'function pad(', 'function shiftJalaliMonth(');
  const calendarFns = evalInContext(jalaliHelpers);
  const allKanoon = [
    ...datesIn(extractBetween(ext, 'const kanoonAutumn=[', 'const kanoonWinter=[')),
    ...datesIn(extractBetween(ext, 'const kanoonWinter=[', 'const kanoonSpring=[')),
    ...datesIn(extractBetween(ext, 'const kanoonSpring=[', "add('kanoon',kanoonAutumn)") )
  ];
  const maz = datesIn(extractBetween(ext, 'const mazStages=[', '// Dates and stage order'));
  const arman = [...extractBetween(ext, 'const armanDates=[', '];').matchAll(/'((?:1405|1406)-\d{2}-\d{2})'/g)].map(m => m[1]);
  assert.equal(allKanoon.length, 23);
  assert.ok(allKanoon.includes('1405-10-04'), 'Kanoon winter online exam is 4 Dey in the source PDF');
  assert.ok(!allKanoon.includes('1405-10-02'), 'Do not import the incorrect 2 Dey date');
  assert.equal(maz.length, 17);
  assert.equal(arman.length, 17);
  for (const date of maz) {
    const [y,m,d] = date.split('-').map(Number);
    const g = calendarFns.jalaliToGregorian(y,m,d);
    assert.equal(calendarFns.weekdayFromISO(`${g.y}-${String(g.m).padStart(2,'0')}-${String(g.d).padStart(2,'0')}`), 6, `${date} should be Friday`);
  }
  for (const date of arman) {
    const [y,m,d] = date.split('-').map(Number);
    const g = calendarFns.jalaliToGregorian(y,m,d);
    assert.equal(calendarFns.weekdayFromISO(`${g.y}-${String(g.m).padStart(2,'0')}-${String(g.d).padStart(2,'0')}`), 4, `${date} should be Wednesday`);
  }
});

// 4. Sync separation: local presentation settings are filtered out of the cloud snapshot.
test('cloud sync shares the two educational stores and strips per-device preference fields', () => {
  assert.match(sync, /var DATA_KEYS = \['pasokhBargDigitalV2', 'pasokhBargStudyOS_v2'\]/);
  assert.match(sync, /function stripDeviceLocalStudyFields/);
  for (const pref of ['selectedDate','plannerSubject','taskSubject','selectedGoal','sessionKind','alarmEnabled']) {
    assert.match(sync, new RegExp(`'${pref}'`));
  }
  assert.match(sync, /focusGoalModeV68/);
});

// 5. Timer and report rules are present in the implementation.
test('goal prompt pauses measured time for 10 seconds then auto-resumes', () => {
  const notify = extractFunction(core, 'notifyGoal', 'function checkClock');
  const clock = extractFunction(core, 'checkClock', 'function startClock');
  const keepPaused = extractFunction(core, 'keepGoalPaused', 'function notifyGoal');
  assert.match(notify, /goalPromptUntil=Date\.now\(\)\+10000/);
  assert.match(notify, /autoPausedForGoal=true/);
  assert.match(clock, /if\(left<=0\)resumeAfterGoalPrompt\(\)/);
  assert.match(keepPaused, /t\.running=false/);
  assert.match(keepPaused, /clearClock\(\)/);
});
test('multi-day PDF is one aggregate report; seven daily PDFs are selected separately', () => {
  const aggregate = extractFunction(core, 'printPDF', 'function printSevenDailyPDFsV93');
  const dailyChooser = extractFunction(core, 'printSevenDailyPDFsV93', 'function openDailyPdfV93');
  assert.match(aggregate, /dailySheet=allSheets\.find\(sh=>sh\.name==='خلاصه روزانه'\)/);
  assert.match(aggregate, /dailySummary=dailySheet\?/);
  assert.match(dailyChooser, /هفت گزارش روزانهٔ جداگانه/);
  assert.match(dailyChooser, /selectedDays!==7/);
  assert.match(dailyChooser, /openDailyPdfV93\(btn\.dataset\.pdfDay\)/);
});
test('question and key cards update in place for one answer or key change', () => {
  assert.match(answerSheet, /function refreshQuestionCardV93\(/);
  assert.match(answerSheet, /function refreshKeyCardV93\(/);
  const keyShortcuts = extractFunction(answerSheet, 'handleAnswerKeyShortcutsV70', 'function handleTestShortcutsV58');
  assert.match(keyShortcuts, /refreshKeyCardV93\(n,eventDoc\)/);
  assert.match(keyShortcuts, /refreshQuestionCardV93\(n,eventDoc\)/);
  assert.doesNotMatch(keyShortcuts, /renderKey\(\)/);
  const questionRefresh = extractFunction(answerSheet, 'refreshQuestionCardV93', 'function refreshKeyCardV93');
  assert.match(questionRefresh, /querySelector/);
});
test('external review questions are included in subject, source and chapter filters', () => {
  assert.match(core, /bookId:`external:\$\{String\(x\.source\|\|'unknown'\)\}`/);
  assert.match(core, /for\(const x of \(Array\.isArray\(data\.externalReviewItems\)/);
  assert.match(reviewModule, /all\.filter\(item => state\.subject === "all"/);
  assert.match(reviewModule, /state\.book === "all"/);
  assert.match(reviewModule, /state\.chapter !== "all"/);
  assert.match(reviewModule, /all\.filter\(item => \(state\.book === "all"/);
});
test('music panel has verified long-form selections and a non-bypass fallback link', () => {
  for (const id of ['tRawQPTCxbQ','vGaZXoBnnyQ','hZp6yTZ7Gus','MCbv_RIBJqU']) assert.ok(ext.includes(id));
  assert.match(ext, /https:\/\/www\.youtube\.com\/@QuietQuest/);
  assert.match(ext, /youtube-nocookie\.com\/embed/);
  assert.match(ext, /func:'setVolume'/);
  assert.match(ext, /func:'pauseVideo'/);
});


test('account-data access is owner-consented, audited and summary scope returns counts only', () => {
  assert.match(adminFn, /if \(!grant\) return json\(\{ error: 'No active owner consent exists for this data' \}, 403\)/);
  assert.match(adminFn, /await audit\(admin, caller\.id, ownerId, caller\.id, 'view_shared'/);
  assert.match(adminFn, /if \(grant\.scope === 'summary'\) return json\(\{ summary: summarizePayload\(sync\.payload\)/);
  const summary = extractBetween(adminFn, 'function summarizePayload(payload: any)', '\n}');
  assert.match(summary, /summaryOnly: true/);
  assert.match(summary, /bookCount:/);
  assert.match(summary, /studySeconds:/);
  assert.doesNotMatch(summary, /email:|phone:|questionText:|studentName:/);
  assert.match(adminFn, /callerProfile\?\.role === 'admin'.*callerProfile\?\.approved === true.*approval_status === 'approved'/s);
  assert.match(adminFn, /if \(callerProfileError\) return json\(\{ error: 'Account permissions could not be verified' \}, 503\)/);
  assert.match(aiFn, /store: false/);
  assert.match(aiFn, /OPENAI_API_KEY/);
});
test('AI use requires a server-side guardian-approved account and separate file anonymization confirmation', () => {
  assert.match(aiFn, /STUDY_OS_AI_GUARDIAN_APPROVED_USER_IDS/);
  assert.match(aiFn, /guardianApprovedIds\.includes\(userId\)/);
  assert.match(aiFn, /body\.guardianApproval !== true/);
  assert.match(aiFn, /body\.fileIdentifiersRemoved !== true/);
  assert.match(core, /input\.consent!==true/);
  assert.match(core, /input\.guardianApproval!==true/);
  assert.match(core, /input\.identifiersRemoved!==true/);
  assert.match(core, /fileIdentifiersRemoved:file\?true:false/);
  assert.match(assistantUi, /v93AiGuardianConsent/);
  assert.match(assistantUi, /v93AiIdentifiersRemoved/);
  assert.match(sync, /pasokhBargStudyOS_v2/);
  assert.doesNotMatch(sync, /studyOS_AI_CHAT_DEVICE_V93/);
  assert.match(fs.readFileSync(path.join(ROOT, 'supabase/functions/.env.example'), 'utf8'), /STUDY_OS_AI_GUARDIAN_APPROVED_USER_IDS=/);
});

test('music preference always falls back to a real verified selection and presents checked durations', () => {
  assert.match(ext, /playlist:'quietLatest'/);
  assert.match(ext, /value="quietLatest">تازه‌ترین موسیقی تمرکز · ۳:۵۷:۵۲/);
  assert.match(ext, /value="quietNoVocals">تمرکز بدون آواز · ۳:۵۴:۱۲/);
  assert.match(ext, /value="quietThinking">موسیقی Ambient برای تفکر · ۳:۵۳:۳۶/);
});

test('music control is placed inside the navigation rail, not as a fixed floating obstruction', () => {
  assert.match(ext, /id='v93MusicNavButton'/);
  assert.match(ext, /nav\.insertBefore\(musicButton,railBottom\|\|null\)/);
  assert.match(ext, /musicButton\.onclick=openPanel/);
  assert.match(ext, /const closePanel=\(\)=>\{overlay\.hidden=true/);
  assert.doesNotMatch(ext, /v93MusicFab|v93-music-fab/);
  const css = fs.readFileSync(path.join(ROOT, 'study-os-v93.base-v161.css'), 'utf8');
  assert.match(css, /#studyNavPortalV67 #sTabs \.v93-music-nav-button/);
  assert.doesNotMatch(css, /\.v93-music-fab\s*\{/);
});

test('daily PDF includes sessions, plans, tasks and subject-wise test breakdown', () => {
  const dailyPdf = extractFunction(core, 'openDailyPdfV93', 'function fullBackup');
  for (const section of ['Test details by subject', 'Saved sessions', 'Daily plan', 'Task checklist']) assert.ok(dailyPdf.includes(section), `Missing PDF section: ${section}`);
  assert.match(dailyPdf, /display:table-header-group/);
  assert.match(dailyPdf, /<html lang="en" dir="ltr"/);
});
test('AI prompt requires source-grounded topic-level analysis and suppresses personal identifiers', () => {
  assert.match(aiFn, /تحلیل تک‌تک مبحث‌ها\/فصل‌ها/);
  assert.match(aiFn, /هیچ مقداری نساز/);
  assert.match(aiFn, /اطلاعات هویتی، نام، شماره تماس، شناسه، بارکد/);
});

test('primary admin profile initialization fails closed when its database write fails', () => {
  assert.match(aiFn, /primaryProfileWriteError/);
  assert.match(aiFn, /if \(primaryProfileWriteError\) return json\(\{ error: 'Primary admin profile could not be initialized' \}, 503\)/);
  assert.match(adminFn, /if \(callerProfileError\) return json\(\{ error: 'Account permissions could not be verified' \}, 503\)/);
  assert.match(adminFn, /const isPrimaryAdmin = callerProfile\?\.role === 'admin'/);
  assert.doesNotMatch(adminFn, /upsert\(\{ user_id: caller\.id, email: caller\.email, role: 'admin'/);
});
test('active shell inline scripts parse and all current local dependencies exist', () => {
  const blocks = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m => !/(?:src\s*=)/i.test(m[1]) && m[2].trim());
  assert.equal(blocks.length, 2);
  blocks.forEach((m, i) => new vm.Script(m[2], { filename: `inline-${i + 1}.js` }));
  const assets = [
    'cloud-sync.js', 'study-os-v93.base-v161.css', 'study-os-v93.js', 'study-os-app-shell-v161.js',
    'study-space-core-v122.js', 'answer-sheet-core-v146.js', 'manifest.webmanifest',
    'study-os-four-drops.svg', 'study-os-symbol-v120.png', 'study-os-mark.svg', 'apple-touch-icon.png'
  ];
  for (const name of assets) assert.ok(fs.existsSync(path.join(ROOT, name)), `Missing current asset ${name}`);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.doesNotThrow(() => JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8')));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
});
test('v95 migration is additive and does not rewrite the existing cloud snapshot table', () => {
  const migration = fs.readFileSync(path.join(ROOT, 'supabase/migrations/202611270001_study_os_ai_and_access.sql'), 'utf8');
  assert.match(migration, /create table if not exists public\.study_os_user_profiles/);
  assert.match(migration, /create table if not exists public\.study_os_access_grants/);
  assert.match(migration, /create table if not exists public\.study_os_access_audit/);
  assert.match(migration, /create table if not exists public\.study_os_ai_usage_daily/);
  assert.doesNotMatch(migration, /alter table public\.study_os_sync|drop table public\.study_os_sync|truncate table public\.study_os_sync/i);
  assert.match(migration, /revoke all on public\.study_os_ai_usage_daily from anon, authenticated/);
  assert.match(migration, /grant execute on function public\.study_os_consume_ai_quota\(uuid, integer\) to service_role/);
});

test('local-only appearance, device layout and media preferences are not added to the cloud allowlist', () => {
  const keys = sync.match(/var DATA_KEYS = \[([^\]]+)\]/)?.[1] || '';
  assert.match(keys, /pasokhBargDigitalV2/);
  assert.match(keys, /pasokhBargStudyOS_v2/);
  for (const localKey of ['pasokhBargTheme', 'pasokhBargSidebarCollapsed', 'pasokhBargAmbientMotion_v1', 'studyOSV93DevicePrefs']) {
    assert.doesNotMatch(keys, new RegExp(localKey));
  }
});


test('filtered cloud snapshot excludes local UI preferences and preserves them on remote apply', () => {
  const helperBlock = extractBetween(sync, 'function safeParse(', 'function hasMeaningfulLocalData()');
  const prelude = `var DATA_KEYS=['pasokhBargDigitalV2','pasokhBargStudyOS_v2'];
    var STUDY_DATA_KEY='pasokhBargStudyOS_v2';
    var DEVICE_LOCAL_STUDY_SETTINGS=['selectedDate','focusRangeV68','focusFromV68','focusToV68','plannerSubject','taskSubject','selectedGoal','sessionKind','alarmEnabled'];
    var DEVICE_LOCAL_GOAL_SETTINGS=['focusGoalModeV68'];`;
  const ctx = evalInContext(prelude + '\n' + helperBlock);
  const payload = {
    pasokhBargDigitalV2: JSON.stringify({ books: [{ id: 'b1' }] }),
    pasokhBargStudyOS_v2: JSON.stringify({ sessions: [{ id: 's1' }], settings: { selectedDate: '1405-09-06', alarmEnabled: true, sharedPreference: 'x' }, goals: { focusGoalModeV68: 'daily', count: 4 } }),
    pasokhBargTheme: 'dark',
    pasokhBargPrismModeV60: 'on'
  };
  const filtered = ctx.normalizeSyncPayload(payload);
  assert.deepEqual(Object.keys(filtered).sort(), ['pasokhBargDigitalV2','pasokhBargStudyOS_v2'].sort());
  const filteredStudy = JSON.parse(filtered.pasokhBargStudyOS_v2);
  assert.deepEqual(filteredStudy.settings, { sharedPreference: 'x' });
  assert.deepEqual(filteredStudy.goals, { count: 4 });
  const incoming = JSON.stringify({ sessions: [{ id: 'remote' }], settings: { sharedPreference: 'remote' }, goals: { count: 9 } });
  const current = JSON.stringify({ settings: { selectedDate: '1405-09-06', plannerSubject: 'bio', alarmEnabled: true }, goals: { focusGoalModeV68: 'weekly' } });
  const restored = JSON.parse(ctx.preserveDeviceLocalStudyFields(incoming, current));
  assert.deepEqual(restored.settings, { sharedPreference: 'remote', selectedDate: '1405-09-06', plannerSubject: 'bio', alarmEnabled: true });
  assert.deepEqual(restored.goals, { count: 9, focusGoalModeV68: 'weekly' });
});

test('production build preserves existing Supabase account and keeps signup approval server-controlled', () => {
  assert.doesNotMatch(sync, /LOCAL_PREVIEW_ONLY/);
  for (const key of ['studyOSCloudConfigV79','studyOSCloudSessionV79','studyOSCloudMetaV79']) assert.match(sync, new RegExp(key));
  assert.match(sync, /url: 'https:\/\/mekwowszoevgyrsguhxo\.supabase\.co'/);
  assert.match(sync, /sb_publishable_/);
  assert.doesNotMatch(sync, /key:\s*['\"][^'\"]*(?:service_role|sb_secret_)/i);
  assert.match(sync, /var DATA_KEYS = \['pasokhBargDigitalV2', 'pasokhBargStudyOS_v2'\]/);
  assert.match(sync, /function normalizeSyncPayload/);
  assert.match(sync, /function preserveDeviceLocalStudyFields/);
  assert.match(ext, /studyOSCloudConfigV79/);
  assert.match(ext, /studyOSCloudSessionV79/);
  assert.match(sync, /function captureAuthCallback/);
  assert.doesNotMatch(sync, /studyOSCloudInvitePendingV79|function setInvitePassword|sosCloudInviteSetup/);
  assert.match(sync, /auth\/v1\/signup/);
  assert.match(adminFn, /Direct invitations are disabled/);
  assert.match(sync, /sosCloudInviteOnly/);
  assert.match(sync, /id="sosCloudSignup"/);
  assert.match(sync, /approval_status/);
  assert.match(sync, /dataset\.restoreDevice = row\.id/);
  assert.match(adminFn, /study_os_admin_restore_device/);
  assert.match(sync, /function registerWorker\(\)/);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /study-os-v93\.js\?v=161/);
  assert.match(aiFn, /const appOrigin = Deno\.env\.get\('APP_ORIGIN'\) \|\| ''/);
  assert.match(aiFn, /if \(!appOrigin\) return new Response/);
  assert.match(adminFn, /const appOrigin = 'https:\/\/mohammadkariman040-crypto\.github\.io'/);
  assert.doesNotMatch(adminFn, /Deno\.env\.get\('APP_ORIGIN'\)/);
  const env = fs.readFileSync(path.join(ROOT, 'supabase/functions/.env.example'), 'utf8');
  assert.match(env, /APP_ORIGIN=https:\/\/YOUR_ACCOUNT\.github\.io/);
  assert.match(env, /OPENAI_MODEL=SET_A_MODEL_CURRENTLY_AVAILABLE/);
  assert.doesNotMatch(env, /sb_publishable_|sk-[A-Za-z0-9]/);
});
test('Study OS brand assets are wired into the current Persian RTL shell', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const dashboard = fs.readFileSync(path.join(ROOT, 'dashboard-v106.js'), 'utf8');
  assert.match(html, /study-os-four-drops\.svg/);
  assert.match(html, /answer-brand-signature/);
  assert.match(html, /os-brand-mark-v95/);
  assert.match(html, /launch-mark-v95/);
  assert.match(dashboard, /v106-rail-brand/);
  assert.match(dashboard, /study-os-four-drops\.svg/);
  assert.equal(manifest.name, 'Study OS — محیط هوشمند مطالعه و کنکور');
  assert.equal(manifest.lang, 'fa');
  assert.equal(manifest.dir, 'rtl');
  assert.ok(manifest.icons.some(icon => icon.sizes === '192x192' && icon.purpose.split(' ').includes('maskable')));
  for (const asset of ['study-os-four-drops.svg','study-os-symbol-v120.png','study-os-mark.svg','apple-touch-icon.png','favicon-v106.svg','app-icon-v106.svg','study-os-wordmark-banner.svg']) {
    assert.ok(fs.existsSync(path.join(ROOT, asset)), `Missing current brand asset: ${asset}`);
    assert.ok(sw.includes(`./${asset}`), `Service Worker does not precache: ${asset}`);
  }
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
});
