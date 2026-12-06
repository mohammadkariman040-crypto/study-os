'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function bootRouter(hash = '') {
  const listeners = Object.create(null);
  const docListeners = Object.create(null);
  const location = { pathname: '/study-os/', search: '?preview=1', hash };
  const historyCalls = [];
  const win = {
    location,
    history: {
      pushState(state, title, url) {
        historyCalls.push({ type: 'push', state, url });
        location.hash = String(url).split('#')[1] ? '#' + String(url).split('#')[1] : '';
      },
      replaceState(state, title, url) {
        historyCalls.push({ type: 'replace', state, url });
        location.hash = String(url).split('#')[1] ? '#' + String(url).split('#')[1] : '';
      }
    },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); return true; },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    setTimeout,
    StudyOSV93: { marker: 'legacy-study' },
    StudyOSCloudV108: { marker: 'legacy-cloud' }
  };
  const appendedAssets = [];
  const head = {
    appendChild(node) {
      node.parentNode = head;
      appendedAssets.push(node);
      queueMicrotask(() => { if (typeof node.onload === 'function') node.onload(); });
      return node;
    },
    removeChild(node) { node.parentNode = null; }
  };
  const document = {
    head,
    createElement(tag) { return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } }; },
    addEventListener(type, fn, capture) { (docListeners[type] ||= []).push({ fn, capture }); }
  };
  const context = { window: win, document, setTimeout, queueMicrotask, Promise, TypeError, Error, Map, Set, Object, String, Array, Number, Boolean, console };
  vm.runInNewContext(read('study-os-app-shell-v154.js'), context, { filename: 'study-os-app-shell-v154.js' });
  return { api: win.StudyOSAppShellV148, win, listeners, docListeners, historyCalls, appendedAssets };
}

test('v148 app shell exposes all planned independent module routes and legacy aliases', () => {
  const { api } = bootRouter();
  const ids = api.modules.map(x => x.id);
  for (const id of ['home','test-center','library','timer','planning','calendar','tasks','review','study-assistant','reports','music','cloud-space','management','settings']) assert.ok(ids.includes(id), id);
  assert.equal(api.resolve('test').id, 'test-center');
  assert.equal(api.resolve('planner').id, 'planning');
  assert.equal(api.resolve('stopwatch').id, 'timer');
  assert.equal(api.resolve('assistant').id, 'study-assistant');
  assert.equal(api.resolve('admin').id, 'management');
});

test('navigation updates canonical hash URLs, emits route events and invokes the legacy adapter after module assets are ready', async () => {
  const { api, historyCalls } = bootRouter();
  const seen = [];
  api.on('routechange', detail => seen.push(detail.module.id));
  const adapterCalls = [];
  api.setNavigationAdapter((module, context) => adapterCalls.push([module.legacyId, context.source]));
  assert.equal(api.navigate('test', { source: 'test-case' }), true);
  assert.equal(historyCalls.length, 1);
  assert.match(historyCalls[0].url, /#\/test-center$/);
  assert.deepEqual(seen, ['test-center']);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(adapterCalls, [['test', 'test-case']]);
  assert.equal(api.getCurrent().id, 'test-center');
});

test('forced same-route navigation re-dispatches the adapter for a closed and re-opened workspace', () => {
  const { api } = bootRouter();
  const seen = [];
  api.setNavigationAdapter(module => seen.push(module.id));
  api.navigate('home');
  assert.deepEqual(seen, []);
  api.navigate('home', { source: 'workspace-launcher', force: true, replace: true });
  assert.deepEqual(seen, ['home']);
});

test('deep links restore their module after a navigation adapter is registered', () => {
  const { api } = bootRouter('#/planning');
  const restored = [];
  api.setNavigationAdapter(module => restored.push(module.id));
  assert.equal(api.getCurrent().id, 'planning');
  api.dispatchCurrent({ source: 'initial-deep-link' });
  assert.deepEqual(restored, ['planning']);
});

test('browser history events restore routes without duplicate dispatch for the same location', async () => {
  const { api, win, listeners } = bootRouter();
  const seen = [];
  api.setNavigationAdapter(module => seen.push(module.id));
  api.navigate('library');
  win.location.hash = '#/reports';
  (listeners.popstate || []).forEach(fn => fn({}));
  (listeners.hashchange || []).forEach(fn => fn({}));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(seen, ['reports']);
});

test('the existing tab rail is intercepted once and mapped to the canonical route', () => {
  const { api, docListeners, historyCalls } = bootRouter();
  const calls = [];
  api.setNavigationAdapter(module => calls.push(module.id));
  const capture = docListeners.click.find(entry => entry.capture);
  assert.ok(capture, 'router capture listener is registered');
  const button = { dataset: { tab: 'planner' } };
  const event = {
    target: { closest: selector => selector === '#sTabs [data-tab]' ? button : null },
    prevented: false,
    stopped: false,
    preventDefault() { this.prevented = true; },
    stopImmediatePropagation() { this.stopped = true; }
  };
  capture.fn(event);
  assert.equal(event.prevented, true);
  assert.equal(event.stopped, true);
  assert.equal(historyCalls.length, 1);
  assert.equal(api.getCurrent().id, 'planning');
  assert.deepEqual(calls, ['planning']);
});

test('shared state, module registration and legacy services are available without owning persistence', async () => {
  const { api } = bootRouter();
  api.setState('session.activeExam', 'exam-1');
  assert.equal(api.getState('session.activeExam'), 'exam-1');
  let navigated = null;
  api.registerModule('library', { onNavigate: detail => { navigated = detail.module.id; } });
  api.navigate('library');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(navigated, 'library');
  assert.equal(api.getServices().study.marker, 'legacy-study');
  assert.equal(api.getServices().cloud.marker, 'legacy-cloud');
});

test('the shell loads before the dashboard, is included in the offline shell, and preserves data contracts', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const dashboard = read('dashboard-v106.js');
  assert.ok(html.indexOf('study-os-app-shell-v161.js?v=180') < html.indexOf('dashboard-v106.js?v=178'));
  assert.ok(sw.includes("const ACTIVE_CACHE = 'study-os-shell-v167'"));
  assert.ok(sw.includes("'./study-os-app-shell-v161.js?v=180'"));
  assert.match(dashboard, /appShell\.navigate\(id, \{ source: "dashboard" \}\)/);
  assert.match(dashboard, /appShellV148\.setNavigationAdapter/);
  assert.match(dashboard, /openingWorkspaceFromBoot/);
  assert.match(dashboard, /workspace-launcher/);
  for (const file of ['cloud-sync.js','answer-sheet-core-v146.js','study-space-core-v122.js']) {
    const source = read(file);
    assert.ok(source.length > 0, file);
  }
  assert.doesNotMatch(read('study-os-app-shell-v154.js'), /localStorage|indexedDB|supabase/i);
  assert.match(dashboard, /const STUDY_KEY = \"pasokhBargStudyOS_v2\"/);
  assert.match(dashboard, /const EXAM_KEY = \"pasokhBargDigitalV2\"/);
});
