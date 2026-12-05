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
const shell = read('study-os-app-shell-v161.js');
const moduleSource = read('tasks-module-v158.js');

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
  vm.runInContext(shell, context, { filename: 'study-os-app-shell-v161.js' });
  return { api: window.StudyOSAppShellV148, window, appended, context };
}

function makeNode(id = '', attrs = {}) {
  const listeners = Object.create(null);
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const node = {
    id, dataset: {}, value: attrs.value || '', checked: !!attrs.checked, disabled: !!attrs.disabled,
    innerHTML: '', textContent: '', parentNode: null,
    classList: {
      add(name) { classes.add(name); }, remove(name) { classes.delete(name); },
      toggle(name, force) { const on = force === undefined ? !classes.has(name) : !!force; on ? classes.add(name) : classes.delete(name); return on; },
      contains(name) { return classes.has(name); }
    },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatch(type, event = {}) { for (const fn of listeners[type] || []) fn({ target: this, preventDefault() {}, dataTransfer: { setData() {}, getData() { return ''; }, effectAllowed: '' }, ...event }); },
    setAttribute(name, value) { this[name] = value; }, focus() { this.focused = true; },
    querySelector(selector) { return selector === '.priority-dot.high' && attrs.high ? makeNode() : null; },
    querySelectorAll() { return []; },
    insertAdjacentHTML(position, html) { if (position === 'beforebegin' && this.parentNode) this.parentNode.insertBeforeMarkup(this, html); }
  };
  return node;
}
function parseNodes(markup, selector, panel, nodeCache) {
  const dataName = selector.match(/\[data-([a-z0-9-]+)/)?.[1];
  const className = selector.startsWith('.') ? selector.slice(1) : null;
  const idName = selector.startsWith('#') ? selector.slice(1) : null;
  const nodes = [];
  for (const match of markup.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const tag = match[1], raw = match[2];
    if (dataName && !new RegExp(`\\bdata-${dataName}(?:=|\\s|$)`).test(raw)) continue;
    if (className && !(raw.match(/\bclass="([^"]*)"/)?.[1] || '').split(/\s+/).includes(className)) continue;
    if (idName && raw.match(/\bid="([^"]+)"/)?.[1] !== idName) continue;
    const cacheKey = raw;
    const node = nodeCache.get(cacheKey) || makeNode('', { class: raw.match(/\bclass="([^"]*)"/)?.[1] || '', high: /priority-dot[^>]*high/.test(raw) || /priority-dot high/.test(raw) });
    nodeCache.set(cacheKey, node);
    for (const item of raw.matchAll(/\bdata-([a-z0-9-]+)="([^"]*)"/g)) node.dataset[item[1].replace(/-([a-z])/g, (_, char) => char.toUpperCase())] = item[2];
    const value = raw.match(/\bvalue="([^"]*)"/); if (value) node.value = value[1];
    node.checked = /\schecked(?:\s|>|=)/.test(raw);
    node.disabled = /\sdisabled(?:\s|>|=)/.test(raw);
    node.parentNode = panel;
    nodes.push(node);
  }
  return nodes;
}
function createDOM() {
  const elements = Object.create(null);
  const panel = makeNode('sPanel');
  let markup = '';
  let nodeCache = new Map();
  Object.defineProperty(panel, 'innerHTML', { get() { return markup; }, set(value) {
    markup = String(value);
    nodeCache = new Map();
    for (const match of markup.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi)) {
      const id = match[2];
      if (!elements[id]) {
        const raw = match[0];
        const attrs = { class: raw.match(/\bclass="([^"]*)"/)?.[1] || '' };
        elements[id] = makeNode(id, attrs);
      }
      elements[id].parentNode = panel;
      if (id === 'taskV51List') elements[id].querySelectorAll = selector => parseNodes(markup, selector, panel, nodeCache);
    }
  }});
  panel.insertBeforeMarkup = (node, value) => {
    const id = node.id;
    const token = `id="${id}"`;
    const at = markup.indexOf(token);
    markup = at >= 0 ? markup.slice(0, markup.lastIndexOf('<', at)) + value + markup.slice(markup.lastIndexOf('<', at)) : value + markup;
  };
  panel.querySelectorAll = selector => parseNodes(markup, selector, panel, nodeCache);
  panel.querySelector = selector => panel.querySelectorAll(selector)[0] || null;
  elements.sPanel = panel;
  const document = { getElementById(id) { return elements[id] || null; } };
  return { document, elements, panel, getMarkup: () => markup };
}
function bootTasksModule() {
  const dom = createDOM();
  const calls = [];
  let selectedDate = '2026-12-03';
  let taskId = 2;
  const store = {
    '2026-12-02': [{ id: 'y1', title: 'دیروز', subject: 'زیست', kind: 'study', done: true, priority: 'high' }],
    '2026-12-03': [
      { id: 't1', title: 'کار پیوندخورده', subject: 'زیست', kind: 'study', done: false, priority: 'normal', planId: 'p1' },
      { id: 't2', title: 'کار مستقل', subject: 'شیمی', kind: 'test', done: true, priority: 'high' }
    ]
  };
  const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
  const result = (ok, code, value) => ({ ok, code, value: clone(value) });
  const addDays = (date, amount) => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + amount); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const services = {
    state: { getSelectedDate: () => selectedDate },
    dates: { today: () => '2026-12-03', addDays, dateFull: date => `روز ${date}`, setSelectedDate(date) { selectedDate = date; calls.push(['date', date]); return selectedDate; } },
    catalog: {
      getSubjects: () => ['زیست', 'شیمی', 'فیزیک'], getTaskSubject: () => 'زیست',
      setTaskSubject(value) { calls.push(['subject', value]); return result(true, 'updated', value); }
    },
    tasks: {
      forDate(date) { return clone(store[date] || []); },
      create(input) { const item = { id: `t${++taskId}`, ...clone(input), done: false, createdAt: '2026-12-03T12:00:00.000Z' }; (store[input.date] ||= []).push(item); calls.push(['create', clone(input)]); return result(true, 'created', item); },
      applyTemplate(date, template, subject) {
        const defs = { full: [['study','مطالعه'],['test','تست‌زنی'],['analysis','تحلیل آزمون'],['review','مرور'],['language','زبان انگلیسی']], light: [['study','مطالعه'],['review','مرور'],['language','زبان انگلیسی']], exam: [['test','تست‌زنی'],['analysis','تحلیل آزمون'],['review','مرور']], review: [['review','مرور'],['test','تست کوتاه'],['analysis','بررسی غلط‌ها']] };
        if (!defs[template]) return result(false, 'invalid-template');
        const added = [];
        for (const [kind,title] of defs[template]) if (!(store[date] || []).some(t => t.kind === kind && t.subject === subject && !t.done)) { const item = { id: `t${++taskId}`, title, kind, subject, priority:'normal', done:false }; (store[date] ||= []).push(item); added.push(item); }
        calls.push(['template', date, template, subject]);
        return added.length ? result(true, 'created', added) : result(false, 'template-already-present');
      },
      copyDate(from, to) { const target = store[to] ||= []; const added = []; for (const source of store[from] || []) if (!target.some(t => t.title === source.title && t.subject === source.subject)) { const item = { ...clone(source), id: `t${++taskId}`, done:false, completedAt:null }; delete item.planId; target.push(item); added.push(item); } calls.push(['copy', from, to]); return added.length ? result(true, 'copied', added) : result(false, 'nothing-to-copy'); },
      markAll(date, done) { const rows = store[date] || []; rows.forEach(row => { row.done = done; }); calls.push(['markAll', date, done]); return rows.length ? result(true, 'updated', rows) : result(false, 'empty-list'); },
      clearDone(date) { const rows = store[date] || []; const keep = rows.filter(row => !row.done); const count = rows.length - keep.length; store[date] = keep; calls.push(['clearDone', date]); return count ? result(true, 'cleared', { count }) : result(false, 'no-completed-tasks'); },
      setDone(id, done, date) { const row = (store[date] || []).find(item => item.id === id); if (!row) return result(false, 'not-found'); row.done = done; calls.push(['setDone', id, done, date]); return result(true, 'updated', row); },
      remove(id, date) { const rows = store[date] || []; const next = rows.filter(item => item.id !== id); store[date] = next; calls.push(['remove', id, date]); return next.length < rows.length ? result(true, 'deleted', { id }) : result(false, 'not-found'); },
      cyclePriority(id, date) { const row = (store[date] || []).find(item => item.id === id); if (!row) return result(false, 'not-found'); row.priority = row.priority === 'normal' ? 'high' : row.priority === 'high' ? 'later' : 'normal'; calls.push(['priority', id, date]); return result(true, 'updated', row); },
      reorder(date, ids) { const rows = store[date] || []; const byId = new Map(rows.map(item => [item.id, item])); store[date] = ids.map(id => byId.get(id)).filter(Boolean); calls.push(['reorder', date, ids]); return result(true, 'reordered', store[date]); }
    },
    plans: { find(id) { return id === 'p1' ? { date:'2026-12-03', item:{ id:'p1', minutes:75, done:false } } : null; } },
    timer: { getPreferences: () => ({ selectedGoal: 3600 }), start(config) { calls.push(['timer', clone(config)]); } }
  };
  const window = {
    StudyOSStudyServicesV158: services, location: { hash: '#/tasks' },
    addEventListener(type, fn) { (calls.listeners ||= {})[type] = fn; },
    alert(message) { calls.push(['alert', message]); }, confirm: () => true
  };
  const context = vm.createContext({ window, document: dom.document, Object, Array, String, Number, Math, Date, Set, Map, Promise, console });
  vm.runInContext(moduleSource, context, { filename: 'tasks-module-v158.js' });
  return { module: window.StudyOSTasksModuleV158, ...dom, calls, services, store, context };
}

test('Tasks module is route-lazy and available in the offline shell, not in initial HTML or preload', () => {
  assert.match(shell, /id: "tasks", path: "\/tasks", legacyId: "tasks"[\s\S]*tasks-module-v159\.css\?v=159[\s\S]*study-os-learning-workflow-v173\.css\?v=173[\s\S]*tasks-module-v173\.js\?v=173/);
  assert.doesNotMatch(html, /<script[^>]+tasks-module-v158\.js/);
  assert.doesNotMatch(html, /rel="preload"[^>]+tasks-module-v158\.js/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.ok(sw.includes("'./tasks-module-v159.css?v=159'"));
  assert.ok(sw.includes("'./tasks-module-v173.js?v=173'"));
  assert.ok(sw.includes("'./study-os-learning-workflow-v173.css?v=173'"));
});

test('Tasks route and legacy alias resolve to one de-duplicated lazy asset load', async () => {
  const { api, appended, window } = bootShell();
  const first = api.loadModule('tasks');
  const second = api.loadModule('tasks');
  const legacy = api.loadModule('tasks');
  assert.equal(first, second);
  assert.equal(second, legacy);
  const module = await first;
  assert.equal(module.id, 'tasks');
  assert.equal(appended.length, 3);
  assert.equal(appended[0].tagName, 'LINK');
  assert.match(appended[0].href, /tasks-module-v159\.css\?v=159$/);
  assert.equal(appended[1].tagName, 'LINK');
  assert.match(appended[1].href, /study-os-learning-workflow-v173\.css\?v=173$/);
  assert.equal(appended[2].tagName, 'SCRIPT');
  assert.match(appended[2].src, /tasks-module-v173\.js\?v=173$/);
  assert.equal(window.StudyOSAppShellV159, api);
});

test('Tasks renderer preserves templates, presets, priority filters and task list markup', () => {
  const env = bootTasksModule();
  assert.equal(env.module.render(), true);
  const markup = env.getMarkup();
  for (const template of ['full','light','exam','review']) assert.ok(markup.includes(`data-task-template="${template}"`));
  for (const preset of ['study','test','review','analysis','language','summary','book','other']) assert.ok(markup.includes(`data-task-add="${preset}"`));
  assert.match(markup, /data-task-priority="t1"/);
  assert.match(markup, /data-task-start="t1"/);
  assert.match(env.getMarkup(), /task-v51-row/);
});

test('Task mutations use the shared service commands and preserve the selected subject preference', () => {
  const env = bootTasksModule();
  env.module.render();
  const addBook = env.panel.querySelectorAll('[data-task-add]').find(node => node.dataset.taskAdd === 'book');
  addBook.dispatch('click');
  assert.ok(env.calls.some(call => call[0] === 'create' && call[1].kind === 'book'));
  const subject = env.elements.taskSubject;
  assert.ok(subject);
  subject.value = 'شیمی';
  subject.dispatch('change');
  assert.ok(env.calls.some(call => call[0] === 'subject' && call[1] === 'شیمی'));
  const markAll = env.panel.querySelector('[data-mark-all]');
  markAll.dispatch('click');
  assert.ok(env.calls.some(call => call[0] === 'markAll'));
});

test('Template application, copy-yesterday, filters, priority, and clear-completed stay view-driven', () => {
  const env = bootTasksModule();
  env.module.render();
  env.panel.querySelectorAll('[data-task-template]').find(node => node.dataset.taskTemplate === 'review').dispatch('click');
  assert.ok(env.calls.some(call => call[0] === 'template' && call[2] === 'review'));
  env.panel.querySelector('[data-copy-yesterday]').dispatch('click');
  assert.ok(env.calls.some(call => call[0] === 'copy' && call[1] === '2026-12-02'));
  const high = env.panel.querySelectorAll('[data-task-filter-v56]').find(node => node.dataset.taskFilterV56 === 'high');
  high.dispatch('click');
  assert.ok(env.getMarkup().includes('task-filter-v56'));
  env.panel.querySelectorAll('[data-task-priority]')[0].dispatch('click');
  assert.ok(env.calls.some(call => call[0] === 'priority'));
  env.panel.querySelector('[data-clear-done]').dispatch('click');
  assert.ok(env.calls.some(call => call[0] === 'clearDone'));
});

test('Starting a linked task carries its Plan ID and planned duration into the shared timer service', () => {
  const env = bootTasksModule();
  env.module.render();
  env.panel.querySelectorAll('[data-task-start]')[0].dispatch('click');
  const timerCall = env.calls.find(call => call[0] === 'timer');
  assert.ok(timerCall);
  assert.equal(timerCall[1].planId, 'p1');
  assert.equal(timerCall[1].targetSeconds, 4500);
  assert.equal(timerCall[1].planTitle, 'کار پیوندخورده');
});

test('Core keeps Plan–Task reconciliation and delegates Tasks rendering through a compatibility bridge', () => {
  assert.match(core, /function renderTasks\(\)[\s\S]*?StudyOSTasksModuleV158[\s\S]*?loadModule\('tasks'\)/);
  assert.match(core, /const renderTasksBeforeV58=renderTasks;\s*renderTasks=function\(\)\{reconcilePlanTaskLinksV58\(selectedDate\);renderTasksBeforeV58\(\)\}/);
  assert.match(core, /StudyOSStudyServicesV158=studyServicesV151/);
  assert.match(core, /getTaskSubject\(\)/);
  assert.match(core, /setTaskSubject\(value\)/);
  assert.match(core, /review:\[\['review','مرور'\],\['test','تست کوتاه'\],\['analysis','بررسی غلط‌ها'\]\]/);
  assert.doesNotMatch(core, /function renderTasks\(\)\{\s*const list=tasksFor/);
});
