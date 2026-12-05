'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const shell = read('study-os-app-shell-v161.js');
const dashboard = read('dashboard-v106.js');
const library = read('dashboard-library-v150.js');

test('Library is registered as an on-demand module and is not part of initial HTML execution', () => {
  assert.match(shell, /id: "library", path: "\/library"[\s\S]*dashboard-library-v173\.js\?v=173/);
  assert.doesNotMatch(html, /<script[^>]+dashboard-library-v173\.js/);
  assert.doesNotMatch(html, /rel="preload"[^>]+dashboard-library-v173\.js/);
  assert.match(sw, /'\.\/dashboard-library-v173\.js\?v=173'/);
});

test('Dashboard delegates Library rendering to the lazy module instead of carrying the renderer', () => {
  assert.match(dashboard, /window\.StudyOSLibraryV150/);
  assert.doesNotMatch(dashboard, /function renderLibrary\(\)[\s\S]{0,600}data-v109-open-exam=/);
  assert.match(html, /dashboard-v106\.js\?v=178/);
});

test('Library renderer reads the existing exam database and preserves the current exam-opening contract', () => {
  assert.match(library, /getExamDB\(\)/);
  assert.match(library, /data-v109-open-exam=/);
  assert.match(library, /pasokh-open-exam/);
  assert.match(library, /loadModule\("test-center"\)/);
  assert.doesNotMatch(library, /localStorage\.(setItem|removeItem)/);
});

test('Library renderer produces the expected book, chapter, exam and question details without mutating source data', () => {
  const examDB = {
    subjects: [{ id: 'bio', name: 'زیست‌شناسی' }],
    books: [{
      id: 'book-1', name: 'منبع زیست', subject: 'bio',
      chapters: [{ name: 'تنظیم عصبی', exams: [{ id: 'exam-1', name: 'آزمون اول', start: 1, end: 20 }] }]
    }]
  };
  const original = JSON.stringify(examDB);
  const panel = { innerHTML: '', querySelectorAll() { return []; } };
  const document = {
    documentElement: { lang: 'fa' },
    getElementById(id) { return id === 'sPanel' ? panel : null; },
    querySelectorAll() { return []; }
  };
  const window = {
    StudyOSV93: { getExamDB: () => examDB, fa: value => String(value) },
    StudyOSAppShellV148: { navigate() {}, loadModule() { return Promise.resolve(); } }
  };
  const context = vm.createContext({ window, document, console, Object, Array, String, Number, Math, CustomEvent: function CustomEvent() {} });
  vm.runInContext(library, context, { timeout: 3000 });
  const result = window.StudyOSLibraryV150.render();
  assert.equal(result, true);
  assert.match(panel.innerHTML, /منبع زیست/);
  assert.match(panel.innerHTML, /تنظیم عصبی/);
  assert.match(panel.innerHTML, /آزمون اول/);
  assert.match(panel.innerHTML, /20/);
  assert.match(panel.innerHTML, /data-v109-open-exam="exam-1"/);
  assert.equal(JSON.stringify(examDB), original, 'rendering must not mutate the existing exam database');
});

test('Library output escapes user-controlled book, chapter, exam and id values', () => {
  const examDB = {
    subjects: [],
    books: [{ name: '<img src=x onerror=alert(1)>', chapters: [{ name: '<script>x</script>', exams: [{ id: '" onclick="bad', name: '<b>unsafe</b>', start: 1, end: 2 }] }] }]
  };
  const panel = { innerHTML: '', querySelectorAll() { return []; } };
  const document = {
    documentElement: { lang: 'en' },
    getElementById(id) { return id === 'sPanel' ? panel : null; },
    querySelectorAll() { return []; }
  };
  const window = { StudyOSV93: { getExamDB: () => examDB, fa: String } };
  const context = vm.createContext({ window, document, console, Object, Array, String, Number, Math });
  vm.runInContext(library, context, { timeout: 3000 });
  window.StudyOSLibraryV150.render();
  assert.doesNotMatch(panel.innerHTML, /<img src=x onerror/);
  assert.ok(!panel.innerHTML.includes('<script>x</script>'));
  assert.ok(panel.innerHTML.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(panel.innerHTML.includes('&lt;script&gt;x&lt;/script&gt;'));
  assert.match(panel.innerHTML, /&quot; onclick=&quot;bad/);
});

test('Lazy Library script is syntactically valid and cached for offline first use', () => {
  assert.doesNotThrow(() => new vm.Script(library));
  assert.match(sw, /dashboard-library-v173\.js\?v=173/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
});


test('Direct Library deep links load the Library module before the navigation adapter runs', async () => {
  const listeners = Object.create(null);
  const appended = [];
  const location = { pathname: '/', search: '', hash: '#/library' };
  const document = {
    head: {
      appendChild(node) {
        appended.push(node);
        queueMicrotask(() => node.onload?.());
      },
      removeChild() {}
    },
    createElement(tag) {
      return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } };
    },
    addEventListener() {}
  };
  const window = {
    location,
    history: { pushState() {}, replaceState() {} },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } }
  };
  const context = vm.createContext({ window, document, console, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout });
  vm.runInContext(shell, context, { timeout: 3000 });
  const calls = [];
  window.StudyOSAppShellV148.setNavigationAdapter(module => calls.push(module.id));
  window.StudyOSAppShellV148.dispatchCurrent({ source: 'direct-link' });
  assert.deepEqual(calls, []);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, ['library']);
  assert.equal(appended.length, 2);
  assert.match(appended[0].href, /study-os-learning-workflow-v173\.css\?v=173$/);
  assert.match(appended[1].src, /dashboard-library-v173\.js\?v=173$/);
});

test('The v150 shell retains the established app-shell compatibility global and Test Center lazy contract', () => {
  assert.match(shell, /window\.StudyOSAppShellV148 = Object\.freeze\(api\)/);
  assert.match(shell, /window\.StudyOSAppShellV149 = window\.StudyOSAppShellV148/);
  assert.match(shell, /answer-sheet-core-v146\.js\?v=167/);
  assert.match(shell, /dashboard-library-v173\.js\?v=173/);
});
