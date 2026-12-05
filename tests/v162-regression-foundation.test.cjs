const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const html = read('index.html');
const shell = read('study-os-app-shell-v161.js');
const core = read('study-space-core-v122.js');
const testCenter = read('answer-sheet-core-v146.js');
const sync = read('cloud-sync.js');
const sw = read('sw.js');
const assistantEdge = read('supabase/functions/study-ai/index.ts');
const adminEdge = read('supabase/functions/study-admin/index.ts');

function between(source, start, end) {
  const first = source.indexOf(start);
  assert.notEqual(first, -1, `Missing source marker: ${start}`);
  const last = source.indexOf(end, first + start.length);
  assert.notEqual(last, -1, `Missing end marker: ${end}`);
  return source.slice(first, last);
}

test('critical Test Center route stays registered with its dedicated answer-sheet module', () => {
  const registry = between(shell, 'const MODULES = [', '].map(item => Object.freeze(item))');
  assert.match(registry, /id: "test-center"[^\n]+critical: true/);
  assert.match(registry, /answer-sheet-core-v146\.js\?v=167/);
  assert.match(registry, /study-os-test-center-v146\.css\?v=167/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(shell, /\["test", "test-center"\]/);
  assert.match(shell, /function loadModule\(target\)/);
});

test('current route registry preserves all modular study sections and their lazy assets', () => {
  for (const [id, asset] of [
    ['planning', 'planning-module-v157.js'],
    ['calendar', 'calendar-module-v160.js'],
    ['tasks', 'tasks-module-v158.js'],
    ['review', 'review-module-v154.js'],
    ['study-assistant', 'assistant-module-v174.js'],
    ['reports', 'reports-module-v153.js'],
    ['timer', 'timer-module-v152.js'],
    ['library', 'dashboard-library-v150.js'],
  ]) {
    assert.match(shell, new RegExp(`id: "${id}"`));
    assert.ok(fs.existsSync(path.join(ROOT, asset)), `Missing route asset: ${asset}`);
  }
  assert.match(shell, /assistant: "study-assistant"/);
  assert.match(shell, /reports: "reports"/);
  assert.match(shell, /calendar: "calendar"/);
});

test('opening an exam sets subject before rebuilding selectors and selects its exact book and chapter', () => {
  const openExam = between(testCenter, 'function openExam(id){', '\nfunction activeExamById');
  const calls = [];
  const element = () => ({
    value: '', textContent: '', innerHTML: '',
    classList: { add() {}, remove() {}, toggle() {} },
    dispatchEvent(event) { calls.push(['dispatch', event.type, this.value]); },
  });
  const ids = ['shuffleQuestions','subjectFilter','bookSelect','chapterSelect','welcome','examArea','activeExamTitle','activeExamMeta','examNotes','historyPanel','fullExamMode','subtestManager'];
  const elements = Object.fromEntries(ids.map(id => [id, element()]));
  const exam = { id: 'exam-1', name: 'آزمون نمونه', subject: 'fallback', start: 1, end: 20, duration: 1200, remaining: 1200, notes: '' };
  const found = { book: { id: 'book-bio', subject: 'biology', name: 'زیست' }, chapter: { id: 'chapter-2', name: 'فصل دوم' }, exam };
  const context = vm.createContext({
    activeId: null, activeSubtestId: null, editingSubtestId: null, remaining: 0,
    currentQuestionNumberV58: 7, currentKeyQuestionNumberV70: 8, filter: 'wrong',
    shuffleEnabled: true, shuffleOrder: [1], autoStart: false, timerExamId: null,
    renderDailyTests() { calls.push(['renderDailyTests']); }, stopTimer() { calls.push(['stopTimer']); },
    activeExamById(id) { assert.equal(id, 'exam-1'); return found; },
    $(id) { return elements[id]; },
    renderSelectors() { calls.push(['renderSelectors', elements.subjectFilter.value]); },
    Event: function Event(type) { this.type = type; },
    renderSubtests() { calls.push(['renderSubtests']); }, renderExam() { calls.push(['renderExam']); },
    renderKey() { calls.push(['renderKey']); }, renderStats() { calls.push(['renderStats']); }, renderTimer() { calls.push(['renderTimer']); },
    subjectName: value => value,
  });
  vm.runInContext(`${openExam}\nopenExam('exam-1');`, context, { timeout: 1000 });
  assert.equal(context.activeId, 'exam-1');
  assert.equal(context.currentQuestionNumberV58, null);
  assert.equal(context.currentKeyQuestionNumberV70, null);
  assert.equal(elements.subjectFilter.value, 'biology');
  assert.equal(elements.bookSelect.value, 'book-bio');
  assert.equal(elements.chapterSelect.value, 'chapter-2');
  assert.ok(calls.some(([name, subject]) => name === 'renderSelectors' && subject === 'biology'));
  assert.ok(calls.some(([name, type]) => name === 'dispatch' && type === 'change'));
  assert.ok(calls.indexOf(calls.find(entry => entry[0] === 'renderSelectors')) < calls.findIndex(entry => entry[0] === 'dispatch'));
});

test('the current service-worker shell cache precaches existing versioned local modules only', () => {
  const activeCache = sw.match(/const ACTIVE_CACHE = '([^']+)'/)?.[1];
  assert.equal(activeCache, 'study-os-shell-v167');
  const shellArray = between(sw, 'const SHELL = [', '\n];');
  const assets = [...shellArray.matchAll(/'([^']+)'/g)].map(match => match[1]);
  assert.ok(assets.length >= 70, `Expected full offline shell, found ${assets.length} entries`);
  assert.equal(new Set(assets).size, assets.length, 'Duplicate precache entries found');
  const missing = assets
    .map(asset => asset.replace(/^\.\//, '').split('?')[0])
    .filter(asset => asset && asset !== '.' && !fs.existsSync(path.join(ROOT, asset)));
  assert.deepEqual(missing, [], `Missing local precache assets: ${missing.join(', ')}`);
  for (const critical of ['answer-sheet-core-v146.js','study-os-app-shell-v161.js','assistant-module-v174.js','music-module-v174.js','cloud-space-module-v174.js','management-module-v174.js','calendar-module-v173.js','reports-module-v172.js']) {
    assert.ok(assets.some(asset => asset.startsWith(`./${critical}`)), `Not precached: ${critical}`);
  }
});

test('cloud data allowlist excludes device-local assistant history and presentation preferences', () => {
  assert.match(sync, /var DATA_KEYS = \['pasokhBargDigitalV2', 'pasokhBargStudyOS_v2'\]/);
  assert.match(core, /const AI_HISTORY_KEY_V161='studyOS_AI_CHAT_DEVICE_V93'/);
  assert.match(core, /history\.slice\(-80\)/);
  assert.doesNotMatch(sync, /studyOS_AI_CHAT_DEVICE_V93/);
  const allowlist = sync.match(/var DATA_KEYS = \[([^\]]+)\]/)?.[1] || '';
  for (const localKey of ['pasokhBargTheme','studyOSV93DevicePrefs','studyOS_AI_CHAT_DEVICE_V93','studyOSCloudSessionV79']) {
    assert.doesNotMatch(allowlist, new RegExp(localKey));
  }
});

test('server-side AI and management gates fail closed and owner data views require consent plus audit', () => {
  assert.match(assistantEdge, /const appOrigin = Deno\.env\.get\('APP_ORIGIN'\) \|\| ''/);
  assert.match(assistantEdge, /if \(!appOrigin\) return new Response/);
  assert.match(assistantEdge, /guardianApprovedIds\.includes\(userId\)/);
  assert.match(assistantEdge, /body\.guardianApproval !== true/);
  assert.match(adminEdge, /if \(callerProfileError\) return json\(\{ error: 'Account permissions could not be verified' \}, 503\)/);
  assert.match(adminEdge, /const isPrimaryAdmin = callerProfile\?\.role === 'admin'.*approval_status === 'approved'/s);
  assert.match(adminEdge, /if \(!grant\) return json\(\{ error: 'No active owner consent exists for this data' \}, 403\)/);
  assert.match(adminEdge, /await audit\(admin, caller\.id, ownerId, caller\.id, 'view_shared'/);
});
