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
const core = read('study-space-core-v122.js');
const shell = read('study-os-app-shell-v155.js');
const moduleSource = read('review-module-v154.js');

function bootShell(hash = '') {
  const listeners = Object.create(null);
  const location = { pathname: '/', search: '', hash };
  const appended = [];
  const head = {
    appendChild(node) { node.parentNode = head; appended.push(node); queueMicrotask(() => node.onload?.()); return node; },
    removeChild(node) { node.parentNode = null; }
  };
  const document = {
    head,
    createElement(tag) { return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } }; },
    addEventListener() {}
  };
  const window = {
    location,
    history: {
      pushState(state, title, url) { location.hash = '#' + String(url).split('#')[1]; },
      replaceState(state, title, url) { location.hash = '#' + String(url).split('#')[1]; }
    },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  };
  const context = vm.createContext({ window, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console });
  vm.runInContext(shell, context, { filename: 'study-os-app-shell-v155.js' });
  return { api: window.StudyOSAppShellV148, window, appended, context };
}

function attrValue(tag, name) {
  const match = tag.match(new RegExp('\\b' + name + '="([^"]*)"'));
  return match ? match[1] : '';
}
function makeElement(id = '') {
  const listeners = Object.create(null);
  const classes = new Set();
  let cachedMarkup = null;
  let cachedButtons = Object.create(null);
  const element = {
    id, innerHTML: '', textContent: '', value: '', checked: true, disabled: false, title: '', hidden: false,
    dataset: {}, onclick: null, onchange: null, oninput: null,
    classList: { toggle(name, force) { const on = force === undefined ? !classes.has(name) : !!force; on ? classes.add(name) : classes.delete(name); return on; }, contains(name) { return classes.has(name); } },
    addEventListener(type, fn) { listeners[type] = fn; },
    dispatch(type, event = {}) { listeners[type]?.({ target: this, ...event }); },
    setAttribute(name, value) { this[name] = value; },
    querySelectorAll(selector) { if (cachedMarkup !== this.innerHTML) { cachedMarkup = this.innerHTML; cachedButtons = Object.create(null); } return cachedButtons[selector] || (cachedButtons[selector] = findButtons(this.innerHTML, selector)); },
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  };
  return element;
}
function findButtons(markup, selector) {
  const dataName = selector.match(/\[data-([a-z-]+)(?:=["']?[^\]]+)?\]/)?.[1];
  if (!dataName) return [];
  const out = [];
  for (const match of markup.matchAll(/<button\b[^>]*>/g)) {
    const tag = match[0];
    const attr = 'data-' + dataName;
    const value = attrValue(tag, attr);
    if (!tag.includes(attr)) continue;
    const button = makeElement();
    for (const dataMatch of tag.matchAll(/\bdata-([a-z-]+)="([^"]*)"/g)) button.dataset[dataMatch[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = dataMatch[2];
    button.disabled = /\sdisabled(?:\s|>|=)/.test(tag);
    button.title = attrValue(tag, 'title');
    button.addEventListener = (type, fn) => { button['on' + type] = fn; };
    out.push(button);
  }
  return out;
}
function createReviewDOM() {
  const elements = Object.create(null);
  const panel = makeElement('sPanel');
  const originalSet = Object.getOwnPropertyDescriptor(panel, 'innerHTML').set;
  // Keep an index of IDs rendered into the panel, as a tiny DOM fixture.
  let panelHTML = '';
  Object.defineProperty(panel, 'innerHTML', {
    get() { return panelHTML; },
    set(value) {
      panelHTML = String(value);
      for (const match of panelHTML.matchAll(/<([a-z]+)\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
        const id = match[2];
        if (!elements[id]) elements[id] = makeElement(id);
      }
      for (const id of ['reviewResultsV53', 'reviewResultsCountV53', 'reviewPlanV53', 'reviewSubjectV53', 'reviewBookV53', 'reviewChapterV53', 'reviewSearchV53']) {
        if (elements[id]) elements[id].innerHTML = '';
      }
      if (elements.reviewResultsV53) {
        const result = elements.reviewResultsV53;
        let html = '';
        Object.defineProperty(result, 'innerHTML', { configurable: true, get() { return html; }, set(value) { html = String(value); }, enumerable: true });
      }
    },
    enumerable: true,
    configurable: true
  });
  // Use the cached selector implementation from makeElement so wired handlers are stable.
  elements.sPanel = panel;
  const document = { getElementById(id) { return elements[id] || null; } };
  return { document, elements, panel };
}

function bootReviewModule() {
  const dom = createReviewDOM();
  const calls = [];
  const items = [
    { key: 'e1:1', examId: 'e1', exam: 'آزمون فصل اول', question: 1, subjectId: 'bio', subject: 'زیست‌شناسی', bookId: 'book1', book: 'خیلی سبز', chapterId: 'ch1', chapter: 'گوارش', tags: ['غلط', 'مهم'], isWrong: true, isBlank: false, isImportant: true, isMarked: false, dueDate: '2026-12-03', step: 0, intervalDays: 0, lastReviewedAt: null },
    { key: 'external:e2:2', examId: null, external: true, source: 'آزمون قلم‌چی', exam: 'آزمون خارجی', question: 2, subjectId: 'chem', subject: 'شیمی', bookId: 'external:آزمون قلم‌چی', book: 'آزمون قلم‌چی', chapterId: 'فصل ۲', chapter: 'پیوندها', tags: ['مهم'], isWrong: false, isBlank: false, isImportant: true, isMarked: false, dueDate: '2026-12-03', step: 1, intervalDays: 3, lastReviewedAt: '2026-12-01T10:00:00Z' }
  ];
  const services = {
    dates: { today: () => '2026-12-03', addDays: (date, count) => count === 7 ? '2026-12-10' : date, dateLabel: value => value },
    review: {
      getSnapshot: () => ({ items: structuredClone(items), subjects: [{ id: 'bio', name: 'زیست‌شناسی' }, { id: 'chem', name: 'شیمی' }], books: [{ id: 'book1', name: 'خیلی سبز', subject: 'bio', chapters: [{ id: 'ch1', name: 'گوارش' }] }], today: '2026-12-03' }),
      updateNavBadge: list => calls.push(['badge', list.length]),
      rateQuestion: (key, rating) => calls.push(['rate', key, rating]),
      scheduleSet: rows => calls.push(['schedule', rows.map(x => x.key)]),
      openQuestion: (id, question) => calls.push(['open', id, question])
    }
  };
  const window = { StudyOSStudyServicesV151: services };
  const context = vm.createContext({ window, document: dom.document, Object, Array, String, Number, Math, Date, Set, Map, Promise, structuredClone, console });
  vm.runInContext(moduleSource, context, { filename: 'review-module-v154.js' });
  return { module: window.StudyOSReviewModuleV154, ...dom, calls, services, context };
}

test('Review module is registered only on its route; initial HTML does not execute or preload it', () => {
  assert.ok(shell.includes('id: "review", path: "/review", legacyId: "review"') && shell.includes('review-module-v154.js?v=154') && shell.includes('review-module-v155.css?v=155'));
  assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"[^>]+review-module-v155\.css/);
  assert.doesNotMatch(html, /rel="preload"[^>]+review-module-v155\.css/);
  assert.doesNotMatch(html, /<script[^>]+review-module-v154\.js/);
  assert.doesNotMatch(html, /rel="preload"[^>]+review-module-v154\.js/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /'\.\/review-module-v154\.js\?v=154'/, 'review module remains in the offline shell cache');
});

test('Review code loads only when navigating to Review and is deduplicated', async () => {
  const { api, appended, window } = bootShell();
  await api.loadModule('library');
  assert.equal(appended.length, 1);
  const first = api.loadModule('review');
  const second = api.loadModule('review');
  assert.equal(first, second);
  const module = await first;
  assert.equal(module.id, 'review');
  assert.equal(appended.length, 3);
  assert.match(appended[1].href, /review-module-v155\.css\?v=155$/);
  assert.match(appended[2].src, /review-module-v154\.js\?v=154$/);
  assert.equal(api.isModuleLoaded('review'), true);
  assert.equal(window.StudyOSAppShellV154, api);
  assert.equal(window.StudyOSAppShellV155, api);
  assert.equal(api.version, '155.0.0');
});

test('Review renderer preserves subject/source/chapter filters, queue stats, rating and open-question actions', () => {
  const { module, panel, elements, calls } = bootReviewModule();
  assert.equal(module.version, '154.0.0');
  assert.equal(module.render(), true);
  assert.match(panel.innerHTML, /مرور؛ از ضعف تا تسلط/);
  assert.match(panel.innerHTML, /reviewSubjectV53/);
  assert.match(panel.innerHTML, /reviewBookV53/);
  assert.match(panel.innerHTML, /reviewChapterV53/);
  assert.match(panel.innerHTML, /reviewSearchV53/);
  assert.match(panel.innerHTML, /آزمون قلم‌چی/);
  assert.match(elements.reviewResultsV53.innerHTML, /آزمون فصل اول/);
  assert.match(elements.reviewResultsV53.innerHTML, /پیوندها/);
  assert.deepEqual(calls[0], ['badge', 2]);
  const rate = elements.reviewResultsV53.querySelectorAll('[data-rate-review]')[0];
  rate.onclick();
  const open = elements.reviewResultsV53.querySelectorAll('[data-open-review]')[0];
  open.onclick();
  elements.reviewPlanV53.onclick();
  assert.ok(calls.some(x => x[0] === 'rate' && x[1] === 'e1:1' && x[2] === 'hard'));
  assert.ok(calls.some(x => x[0] === 'open' && x[1] === 'e1' && x[2] === 1));
  assert.ok(calls.some(x => x[0] === 'schedule' && x[1].includes('e1:1')));
});

test('Review module owns presentation state only; business queue, spaced scheduling and persistence stay in core', () => {
  assert.doesNotMatch(moduleSource, /localStorage|pasokhBargStudyOS_v2|StudyOSV93|StudyOSV94/);
  assert.match(core, /function reviewItems\(testCenterDB\)[\s\S]*?externalReviewItems/);
  assert.match(core, /function rateReviewQuestionV53\(key,rating\)[\s\S]*?save\(\);renderReview\(\)/);
  assert.match(core, /function scheduleReviewSetV53\(rows\)[\s\S]*?reviewKeys:keys/);
  assert.match(core, /function renderReview\(\)[\s\S]*?StudyOSReviewModuleV154/);
  assert.doesNotMatch(core, /function renderReview\(\)[\s\S]{0,2000}review-stat-grid-v53/);
  assert.match(core, /review:Object\.freeze\([\s\S]*getSnapshot\(\)[\s\S]*rateQuestion\([\s\S]*scheduleSet\([\s\S]*openQuestion\(/);
  assert.match(core, /window\.StudyOSStudyServicesV154=studyServicesV151/);
  assert.match(core, /testCenter:testCenterServiceV164/);
  assert.match(core, /const EXAM_STORAGE='pasokhBargDigitalV2'/);
  assert.match(core, /const STORAGE='pasokhBargStudyOS_v2'/);
});

test('Opening a reviewed question waits for the lazy Test Center and cancels stale navigation', () => {
  assert.match(core, /pending=shell\.loadModule\('test-center'\)/);
  assert.match(core, /shell\.navigate\('test-center',\{source:'review-open-question'\}\)/);
  assert.match(core, /Promise\.resolve\(pending\)\.then/);
  assert.match(core, /shell\.getCurrentModule\?\.\(\)\?\.id!=='test-center'/);
  assert.match(core, /new CustomEvent\('pasokh-open-exam'/);
});

test('Review question opening dispatches only after Test Center is loaded and still active', async () => {
  const sourceStart = core.indexOf('openQuestion(id,question){');
  assert.notEqual(sourceStart, -1);
  const bodyStart = sourceStart + 'openQuestion(id,question){'.length;
  let depth = 1, quote = null, escaped = false, bodyEnd = -1;
  for (let i = bodyStart; i < core.length; i++) {
    const ch = core[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) { bodyEnd = i; break; }
  }
  assert.notEqual(bodyEnd, -1, 'could not extract openQuestion method body');

  let active = { id: 'review' }, resolveLoad;
  const events = [];
  const root = { style: { display: 'block' } };
  const window = {
    StudyOSAppShellV148: {
      loadModule(id) { assert.equal(id, 'test-center'); return new Promise(resolve => { resolveLoad = resolve; }); },
      navigate(id, options) { assert.equal(id, 'test-center'); assert.equal(options.source, 'review-open-question'); active = { id }; return true; },
      getCurrentModule() { return active; }
    },
    dispatchEvent(event) { events.push(event); }
  };
  class CustomEvent { constructor(type, init) { this.type = type; this.detail = init.detail; } }
  const openQuestion = vm.runInNewContext(`(function(id, question) { ${core.slice(bodyStart, bodyEnd)} })`, { window, CustomEvent, Promise, console, $: id => id === 'studyOS' ? root : null });
  assert.equal(openQuestion('exam-1', 7), true);
  assert.equal(events.length, 0, 'question event must wait for the module load');
  resolveLoad();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'pasokh-open-exam');
  assert.equal(events[0].detail.id, 'exam-1');
  assert.equal(events[0].detail.question, 7);
  assert.equal(root.style.display, 'none');

  active = { id: 'review' };
  let resolveStale;
  window.StudyOSAppShellV148.loadModule = () => new Promise(resolve => { resolveStale = resolve; });
  window.StudyOSAppShellV148.navigate = () => { active = { id: 'test-center' }; return true; };
  assert.equal(openQuestion('exam-2', 3), true);
  active = { id: 'reports' };
  resolveStale();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(events.length, 1, 'stale question event must be cancelled after navigating away');
});
