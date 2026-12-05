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
const shell = read('study-os-app-shell-v157.js');
const moduleSource = read('planning-module-v157.js');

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
  vm.runInContext(shell, context, { filename: 'study-os-app-shell-v157.js' });
  return { api: window.StudyOSAppShellV148, window, appended, context };
}
function attrValue(tag, name) {
  const match = tag.match(new RegExp('\\b' + name + '="([^"]*)"'));
  return match ? match[1] : '';
}
function makeElement(id = '') {
  const listeners = Object.create(null);
  const classes = new Set();
  const element = {
    id, innerHTML: '', textContent: '', value: '', checked: false, disabled: false, title: '', hidden: false,
    dataset: {}, onclick: null, onchange: null,
    classList: {
      add(name) { classes.add(name); }, remove(name) { classes.delete(name); },
      toggle(name, force) { const on = force === undefined ? !classes.has(name) : !!force; on ? classes.add(name) : classes.delete(name); return on; },
      contains(name) { return classes.has(name); }
    },
    addEventListener(type, fn) { listeners[type] = fn; this['on' + type] = fn; },
    dispatch(type, event = {}) { listeners[type]?.({ target: this, preventDefault() {}, dataTransfer: { setData() {}, getData() { return ''; } }, ...event }); },
    setAttribute(name, value) { this[name] = value; }, focus() { this.focused = true; }
  };
  return element;
}
function parseDataNodes(markup, selector) {
  const dataName = selector.match(/\[data-([a-z0-9-]+)/)?.[1];
  if (!dataName) return [];
  const nodes = [];
  const tagPattern = /<(button|input|article|span)\b[^>]*>/g;
  for (const match of markup.matchAll(tagPattern)) {
    const tag = match[0];
    if (!tag.includes('data-' + dataName)) continue;
    const node = makeElement();
    for (const item of tag.matchAll(/\bdata-([a-z0-9-]+)="([^"]*)"/g)) {
      node.dataset[item[1].replace(/-([a-z])/g, (_, char) => char.toUpperCase())] = item[2];
    }
    node.checked = /\schecked(?:\s|>|=)/.test(tag);
    node.disabled = /\sdisabled(?:\s|>|=)/.test(tag);
    node.title = attrValue(tag, 'title');
    nodes.push(node);
  }
  return nodes;
}
function createDOM() {
  const elements = Object.create(null);
  const panel = makeElement('sPanel');
  let markup = '';
  let selectorCache = Object.create(null);
  Object.defineProperty(panel, 'innerHTML', {
    get() { return markup; },
    set(value) {
      markup = String(value);
      selectorCache = Object.create(null);
      for (const match of markup.matchAll(/<([a-z]+)\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
        const id = match[2];
        if (!elements[id]) elements[id] = makeElement(id);
      }
    }
  });
  panel.querySelectorAll = selector => (selectorCache[selector] ||= parseDataNodes(markup, selector));
  panel.querySelector = selector => {
    if (selector === '.os-card[data-drop-date]') return null;
    if (selector === '[data-copy-tomorrow]') return panel.querySelectorAll('[data-copy-tomorrow]')[0] || null;
    return panel.querySelectorAll(selector)[0] || null;
  };
  elements.sPanel = panel;
  const document = { getElementById(id) { return elements[id] || null; } };
  return { document, elements, panel };
}
function bootPlanningModule() {
  const dom = createDOM();
  const calls = [];
  let chosenDate = '2026-12-03';
  const plansByDate = {
    '2026-12-03': [
      { id: 'p1', title: 'زیست فصل دوم', kind: 'study', subject: 'زیست‌شناسی', start: '08:00', timeFlexible: false, minutes: 60, done: false, actualSeconds: 0 },
      { id: 'p2', title: 'تست شیمی', kind: 'test', subject: 'شیمی', start: '10:00', timeFlexible: false, minutes: 45, done: false, actualSeconds: 0 }
    ]
  };
  const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
  const result = (ok, code, value) => ({ ok, code, value: clone(value) });
  const services = {
    state: { getSelectedDate: () => chosenDate },
    dates: {
      today: () => '2026-12-03',
      addDays(date, amount) { const parsed = new Date(`${date}T12:00:00`); parsed.setDate(parsed.getDate() + amount); return `${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,'0')}-${String(parsed.getDate()).padStart(2,'0')}`; },
      dateLabel: date => date,
      dateFull: date => `پنجشنبه ${date}`,
      setSelectedDate(date) { chosenDate = date; calls.push(['date', date]); return chosenDate; }
    },
    catalog: { getSubjects: () => ['زیست‌شناسی', 'شیمی', 'فیزیک'], getPlannerSubject: () => 'شیمی' },
    plans: {
      forDate(date) { return clone(plansByDate[date] || []); },
      find(id) { for (const [date, list] of Object.entries(plansByDate)) { const item = list.find(row => row.id === id); if (item) return { date, item: clone(item) }; } return null; },
      create(input) { const item = { id: 'p' + (Object.values(plansByDate).flat().length + 1), ...input, done: false, actualSeconds: 0 }; (plansByDate[input.date] ||= []).push(item); calls.push(['create', clone(input)]); return result(true, 'created', item); },
      update(id, patch) { for (const list of Object.values(plansByDate)) { const item = list.find(row => row.id === id); if (item) { Object.assign(item, patch); calls.push(['update', id, clone(patch)]); return result(true, 'updated', item); } } return result(false, 'not-found'); },
      remove(id) { for (const [date, list] of Object.entries(plansByDate)) { const index = list.findIndex(row => row.id === id); if (index >= 0) { list.splice(index, 1); calls.push(['remove', id]); return result(true, 'deleted', { id, date }); } } return result(false, 'not-found'); },
      setDone(id, done, options) { for (const list of Object.values(plansByDate)) { const item = list.find(row => row.id === id); if (item) { item.done = done; calls.push(['done', id, done, options]); return result(true, 'updated', item); } } return result(false, 'not-found'); },
      moveTo(id, date, beforeId) { let item = null; for (const list of Object.values(plansByDate)) { const index = list.findIndex(row => row.id === id); if (index >= 0) item = list.splice(index, 1)[0]; } if (!item) return result(false, 'not-found'); const target = (plansByDate[date] ||= []); const at = beforeId ? target.findIndex(row => row.id === beforeId) : -1; target.splice(at < 0 ? target.length : at, 0, item); chosenDate = date; calls.push(['move', id, date, beforeId || null]); return result(true, 'moved', item); },
      copyDate(from, to) { const source = plansByDate[from] || []; if (!source.length || (plansByDate[to] || []).length) return result(false, 'destination-not-empty'); const copies = source.map((item, i) => ({ ...clone(item), id: `copy-${to}-${i}`, done: false, actualSeconds: 0 })); plansByDate[to] = copies; calls.push(['copy', from, to]); return result(true, 'copied', copies); }
    },
    timer: { start(config) { calls.push(['timer', clone(config)]); } }
  };
  const window = { StudyOSStudyServicesV156: services, alert: message => calls.push(['alert', message]), confirm: () => true };
  const context = vm.createContext({ window, document: dom.document, Object, Array, String, Number, Math, Date, Set, Map, Promise, console });
  vm.runInContext(moduleSource, context, { filename: 'planning-module-v157.js' });
  return { module: window.StudyOSPlanningModuleV157, ...dom, calls, services, plansByDate, context };
}

test('Planning module is registered only on its route; initial HTML does not load or preload it', () => {
  assert.match(shell, /id: "planning", path: "\/planning", legacyId: "planner"[\s\S]*planning-module-v157\.js\?v=157/);
  assert.doesNotMatch(html, /<script[^>]+planning-module-v157\.js/);
  assert.doesNotMatch(html, /rel="preload"[^>]+planning-module-v157\.js/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /'\.\/planning-module-v157\.js\?v=157'/, 'Planning module remains available in the offline install shell');
});

test('Planning code loads only when navigating to Planning and legacy planner alias shares the same load', async () => {
  const { api, appended, window } = bootShell();
  await api.loadModule('library');
  assert.equal(appended.length, 1);
  const first = api.loadModule('planning');
  const second = api.loadModule('planner');
  assert.equal(first, second);
  const module = await first;
  assert.equal(module.id, 'planning');
  assert.equal(appended.length, 2);
  assert.match(appended[1].src, /planning-module-v157\.js\?v=157$/);
  assert.equal(api.isModuleLoaded('planning'), true);
  assert.equal(window.StudyOSAppShellV157, api);
  assert.equal(api.version, '157.0.0');
});

test('Planning renderer uses read-only snapshots and renders the weekly schedule and editor', () => {
  const { module, panel } = bootPlanningModule();
  assert.equal(module.version, '157.0.0');
  assert.equal(module.render(), true);
  assert.match(panel.innerHTML, /برنامه هفتگی/);
  assert.match(panel.innerHTML, /planner-week-summary/);
  assert.match(panel.innerHTML, /زیست فصل دوم/);
  assert.match(panel.innerHTML, /تکرار هفته بعد/);
  assert.match(panel.innerHTML, /<option value="شیمی" selected>شیمی<\/option>/, 'the saved planner subject remains the default');
  assert.match(panel.innerHTML, /<span class="day-name">شنبه<\/span>/, 'the displayed week starts on Saturday');
  assert.match(panel.innerHTML, /data-quick-plan="study"/);
  assert.match(moduleSource, /StudyOSStudyServicesV156/);
  assert.doesNotMatch(moduleSource, /localStorage|pasokhBargStudyOS_v2|StudyOSV93|\.getLiveData\(/);
});

test('Plan creation and editing are delegated to the transactional Plans commands', () => {
  const { module, elements, calls, plansByDate } = bootPlanningModule();
  module.render();
  elements.planAdd.onclick();
  elements.planKind.value = 'other';
  elements.planSubject.value = 'شیمی';
  elements.planStart.value = '13:00';
  elements.planDuration.value = '75';
  elements.planFlexible.checked = false;
  elements.planCustomTitle.value = 'حل تمرین';
  elements.planSave.onclick();
  assert.ok(calls.some(call => call[0] === 'create' && call[1].title === 'حل تمرین' && call[1].minutes === 75));
  const created = plansByDate['2026-12-03'].find(item => item.title === 'حل تمرین');
  assert.ok(created);
  module.render();
  const edit = elements.sPanel.querySelectorAll('[data-plan-edit]').find(node => node.dataset.planEdit === created.id);
  edit.onclick();
  elements.planCustomTitle.value = 'حل تمرین تکمیلی';
  elements.planSave.onclick();
  assert.ok(calls.some(call => call[0] === 'update' && call[1] === created.id && call[2].title === 'حل تمرین تکمیلی'));
});

test('Completion, removal and timer start call their corresponding shared services', () => {
  const { module, panel, calls } = bootPlanningModule();
  module.render();
  const checkbox = panel.querySelectorAll('[data-plan-done]').find(node => node.dataset.planDone === 'p1');
  checkbox.checked = true;
  checkbox.onchange();
  assert.ok(calls.some(call => call[0] === 'done' && call[1] === 'p1' && call[2] === true));
  module.render();
  const start = panel.querySelectorAll('[data-plan-start]').find(node => node.dataset.planStart === 'p1');
  start.onclick();
  assert.ok(calls.some(call => call[0] === 'timer' && call[1].planId === 'p1' && call[1].targetSeconds === 3600));
  module.render();
  const remove = panel.querySelectorAll('[data-plan-delete]').find(node => node.dataset.planDelete === 'p2');
  remove.onclick();
  assert.ok(calls.some(call => call[0] === 'remove' && call[1] === 'p2'));
});

test('Week navigation, quick-add, copy and drag-move use facade methods rather than direct data mutation', () => {
  const { module, elements, panel, calls, plansByDate } = bootPlanningModule();
  module.render();
  elements.weekNext.onclick();
  assert.ok(calls.some(call => call[0] === 'date' && call[1] === '2026-12-10'));
  elements.weekToday.onclick();
  const quick = panel.querySelectorAll('[data-quick-plan]').find(node => node.dataset.quickPlan === 'review');
  quick.onclick();
  assert.ok(calls.some(call => call[0] === 'create' && call[1].kind === 'review' && call[1].subject === 'شیمی'));
  elements.copyNextWeek.onclick();
  assert.ok(calls.some(call => call[0] === 'copy' && call[1] === '2026-12-03' && call[2] === '2026-12-10'));
  elements.weekToday.onclick();
  module.render();
  const card = panel.querySelectorAll('[data-plan-id]').find(node => node.dataset.planId === 'p1');
  card.dispatch('dragstart', { dataTransfer: { setData() {}, effectAllowed: '' } });
  const day = panel.querySelectorAll('[data-pick-date]').find(node => node.dataset.pickDate === '2026-12-04');
  day.dispatch('drop', { dataTransfer: { getData() { return 'p1'; } } });
  assert.ok(calls.some(call => call[0] === 'move' && call[1] === 'p1' && call[2] === '2026-12-04'));
  assert.ok(Array.isArray(plansByDate['2026-12-04']));
});

test('Core delegates Planning rendering and keeps Plan data ownership and V58 reconciliation in core', () => {
  assert.match(core, /function renderPlanner\(\)\{[\s\S]{0,500}StudyOSPlanningModuleV157/);
  assert.doesNotMatch(core, /function renderPlanner\(\)\{[\s\S]{0,1500}WEEKLY PLAN/);
  assert.match(core, /const renderPlannerBeforeV58=renderPlanner;[\s\S]{0,180}reconcilePlanTaskLinksV58\(selectedDate\)/);
  assert.match(core, /window\.StudyOSStudyServicesV157=studyServicesV151/);
  assert.match(core, /plans:Object\.freeze\([\s\S]*?create\(input\)/);
  assert.match(core, /getPlannerSubject\(\)\{return data\.settings\.plannerSubject\|\|getSubjects\(\)\[0\]\|\|''\}/);
});
