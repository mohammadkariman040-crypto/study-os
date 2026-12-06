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
const moduleSource = read('timer-module-v152.js');

function bootShell(hash = '') {
  const winListeners = Object.create(null);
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
    addEventListener(type, fn) { (winListeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (winListeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  };
  const context = vm.createContext({ window, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console });
  vm.runInContext(shell, context, { filename: 'study-os-app-shell-v154.js' });
  return { api: window.StudyOSAppShellV148, window, appended, context };
}

test('Timer module is absent from initial HTML and registered only in the route manifest', () => {
  assert.match(shell, /id: "timer", path: "\/timer"[\s\S]*timer-module-v173\.js\?v=173/);
  assert.doesNotMatch(html, /<script[^>]+timer-module-v152\.js/);
  assert.doesNotMatch(html, /rel="preload"[^>]+timer-module-v152\.js/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(sw, /'\.\/timer-module-v173\.js\?v=173'/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
});

test('Timer code loads once on timer navigation and not when opening another module', async () => {
  const { api, appended } = bootShell();
  await api.loadModule('library');
  assert.equal(appended.length, 2);
  assert.match(appended[0].href, /study-os-learning-workflow-v173\.css\?v=173$/);
  assert.match(appended[1].src, /dashboard-library-v173\.js\?v=173$/);
  const one = api.loadModule('timer');
  const two = api.loadModule('stopwatch');
  assert.equal(one, two);
  const module = await one;
  assert.equal(module.id, 'timer');
  assert.equal(appended.length, 3);
  assert.match(appended[2].src, /timer-module-v173\.js\?v=173$/);
  assert.equal(api.isModuleLoaded('timer'), true);
});

test('Timer UI renderer consumes the shared service facade and keeps existing session controls', () => {
  const panel = { innerHTML: '', querySelectorAll() { return []; } };
  const rootClasses = new Set();
  const root = { classList: { contains: name => rootClasses.has(name), toggle(name) { rootClasses.has(name) ? rootClasses.delete(name) : rootClasses.add(name); } } };
  const elements = Object.create(null);
  const document = {
    documentElement: { lang: 'fa' },
    getElementById(id) { return id === 'sPanel' ? panel : id === 'studyOS' ? root : elements[id] || null; }
  };
  const calls = [];
  const services = {
    timer: {
      getSnapshot: () => null,
      syncClock: () => calls.push(['clock-sync']),
      getPreferences: () => ({ selectedGoal: 3600, sessionKind: 'study', alarmNeedsClick: false }),
      elapsed: () => 0,
      start: config => calls.push(['start', config]), pause: () => calls.push(['pause']),
      finish: () => calls.push(['finish']), reset: () => calls.push(['reset']),
      setSessionKind: kind => { calls.push(['kind', kind]); return true; },
      setSelectedGoal: seconds => { calls.push(['goal', seconds]); return true; },
      playChime: () => Promise.resolve(true)
    },
    catalog: { getSubjects: () => ['زیست‌شناسی', 'شیمی'] },
    sessions: { all: () => [{ date: '2026-12-03', subject: 'زیست‌شناسی', kind: 'study', duration: 125, createdAt: '2026-12-03T11:00:00Z' }] },
    navigation: { setTab: tab => calls.push(['tab', tab]) }
  };
  const window = { StudyOSStudyServicesV151: services, alert: message => calls.push(['alert', message]) };
  const context = vm.createContext({ window, document, console, Object, Array, String, Number, Math, Date, Promise });
  vm.runInNewContext(moduleSource, context, { filename: 'timer-module-v152.js' });
  assert.equal(window.StudyOSTimerModuleV152.version, '152.0.0');
  window.StudyOSTimerModuleV152.render();
  assert.equal(calls[0][0], 'clock-sync', 'render must restore the active clock after refresh');
  assert.match(panel.innerHTML, /زمان‌سنج/);
  assert.match(panel.innerHTML, /زیست‌شناسی/);
  assert.match(panel.innerHTML, /جلسه‌های اخیر/);
  assert.match(panel.innerHTML, /data-goal="3600"/);
  assert.match(panel.innerHTML, /00:00|۰۰:۰۰/);
  assert.match(core, /function renderStopwatch\(\)[\s\S]*?StudyOSTimerModuleV152/);
  assert.doesNotMatch(core, /stopwatch-v51-grid/, 'the large Timer renderer must no longer remain in the startup core');
});

test('Timer presentation actions are isolated in the module and service actions remain delegated', () => {
  const panel = { innerHTML: '', querySelectorAll() { return []; } };
  const elements = Object.create(null);
  for (const id of ['swStart','swFinish','swReset','swSoundTest','swNotification','v108FocusModeToggle']) elements[id] = {};
  const root = { classList: { contains: () => false, toggle() {} } };
  const document = { documentElement: { lang: 'fa' }, getElementById(id) { return id === 'sPanel' ? panel : id === 'studyOS' ? root : elements[id] || null; } };
  const calls = [];
  const services = {
    timer: {
      getSnapshot: () => null, syncClock() {}, getPreferences: () => ({ selectedGoal: 1500, sessionKind: 'study', alarmNeedsClick: false }), elapsed: () => 0,
      start: value => calls.push(['start', value]), pause() {}, finish: () => calls.push(['finish']), reset: () => calls.push(['reset']),
      setSessionKind() { return true; }, setSelectedGoal() { return true; }, playChime: () => Promise.resolve(true)
    },
    catalog: { getSubjects: () => ['زیست‌شناسی'] }, sessions: { all: () => [] }, navigation: { setTab() {} }
  };
  const window = { StudyOSStudyServicesV151: services, alert() {} };
  const context = vm.createContext({ window, document, console, Object, Array, String, Number, Math, Date, Promise });
  vm.runInNewContext(moduleSource, context);
  window.StudyOSTimerModuleV152.render();
  elements.swStart.onclick();
  assert.equal(calls[0][0], 'start');
  assert.equal(calls[0][1].targetSeconds, 1500);
  assert.equal(calls[0][1].subject, 'زیست‌شناسی');
});

 test('Timer app shell preserves route aliases and stable compatibility globals', () => {
  const { api, window } = bootShell();
  assert.equal(api.resolve('stopwatch').id, 'timer');
  assert.equal(window.StudyOSAppShellV152, api);
  assert.equal(window.StudyOSAppShellV148, api);
  assert.equal(api.version, '180.0.0');
  assert.equal(window.StudyOSAppShellV153, api);
});
