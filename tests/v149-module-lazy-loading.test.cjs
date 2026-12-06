'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function bootLazyShell() {
  const winListeners = Object.create(null);
  const location = { pathname: '/', search: '', hash: '' };
  const appended = [];
  const head = {
    appendChild(node) {
      node.parentNode = head;
      appended.push(node);
      queueMicrotask(() => { if (typeof node.onload === 'function') node.onload(); });
      return node;
    },
    removeChild(node) { node.parentNode = null; }
  };
  const document = {
    head,
    createElement(tag) { return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } }; },
    addEventListener() {}
  };
  const win = {
    location,
    history: {
      pushState(state, title, url) { location.hash = '#' + String(url).split('#')[1]; },
      replaceState(state, title, url) { location.hash = '#' + String(url).split('#')[1]; }
    },
    addEventListener(type, fn) { (winListeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (winListeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } }
  };
  const context = { window: win, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console };
  vm.runInNewContext(read('study-os-app-shell-v161.js'), context, { filename: 'study-os-app-shell-v161.js' });
  return { api: win.StudyOSAppShellV149, win, appended };
}

test('Test Center script and stylesheet are no longer loaded or preloaded by the initial HTML', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /<script[^>]+src=["']\.\/answer-sheet-core-v146\.js\?v=167["']/);
  assert.doesNotMatch(html, /<link[^>]+rel=["']preload["'][^>]+href=["']\.\/answer-sheet-core-v146\.js\?v=167["']/);
  assert.doesNotMatch(html, /<link[^>]+rel=["']stylesheet["'][^>]+href=["']\.\/study-os-test-center-v146\.css\?v=167["']/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=180/);
});

test('Test Center module assets load on demand, once, with CSS before the answer-sheet script', async () => {
  const { api, appended } = bootLazyShell();
  const loadedEvents = [];
  api.on('moduleloaded', detail => loadedEvents.push(detail.module.id));
  const first = api.loadModule('test-center');
  const second = api.loadModule('test');
  assert.equal(first, second, 'concurrent entry points share one module-load promise');
  const module = await first;
  assert.equal(module.id, 'test-center');
  assert.deepEqual(appended.map(node => node.tagName), ['LINK', 'LINK', 'LINK', 'LINK', 'SCRIPT', 'SCRIPT', 'SCRIPT']);
  assert.match(appended[0].href, /study-os-test-center-v146\.css\?v=167$/);
  assert.match(appended[1].href, /study-os-test-center-v171\.css\?v=171$/);
  assert.match(appended[2].href, /study-os-test-center-quiet-v179\.css\?v=179$/);
  assert.match(appended[3].href, /study-os-test-center-map-v180\.css\?v=180$/);
  assert.match(appended[4].src, /answer-sheet-core-v146\.js\?v=167$/);
  assert.match(appended[5].src, /test-center-ux-v171\.js\?v=180$/);
  assert.match(appended[6].src, /test-center-quiet-v179\.js\?v=179$/);
  assert.equal(appended[4].async, false);
  assert.equal(appended[5].async, false);
  assert.equal(appended[6].async, false);
  assert.equal(api.isModuleLoaded('test-center'), true);
  assert.deepEqual(loadedEvents, ['test-center']);
});

test('navigation adapter waits until lazy module assets load and does not run for a stale route', async () => {
  const { api, appended } = bootLazyShell();
  const calls = [];
  api.setNavigationAdapter(module => calls.push(module.id));
  api.navigate('test-center');
  assert.deepEqual(calls, []);
  api.navigate('library');
  assert.deepEqual(calls, []);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, ['library'], 'late Test Center load cannot steal navigation from a newer route');
  assert.deepEqual(appended.map(node => node.tagName).sort(), ['LINK', 'LINK', 'LINK', 'LINK', 'LINK', 'SCRIPT', 'SCRIPT', 'SCRIPT', 'SCRIPT'].sort());
});

test('re-entering the same module during one pending load dispatches only the newest navigation once', async () => {
  const { api, appended } = bootLazyShell();
  const calls = [];
  api.setNavigationAdapter(module => calls.push(module.id));
  api.navigate('test-center');
  api.navigate('library');
  api.navigate('test-center');
  assert.deepEqual(calls, []);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, ['test-center']);
  assert.deepEqual(appended.map(node => node.tagName).sort(), ['LINK', 'LINK', 'LINK', 'LINK', 'LINK', 'SCRIPT', 'SCRIPT', 'SCRIPT', 'SCRIPT'].sort());
});

test('offline shell still precaches lazy Test Center assets for first-visit offline use', () => {
  const sw = read('sw.js');
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.ok(sw.includes("'./answer-sheet-core-v146.js?v=167'"));
  assert.ok(sw.includes("'./study-os-test-center-v146.css?v=167'"));
  assert.ok(sw.includes("'./study-os-test-center-v171.css?v=171'"));
  assert.ok(sw.includes("'./test-center-ux-v171.js?v=180'"));
  assert.ok(sw.includes("'./study-os-test-center-quiet-v179.css?v=179'"));
  assert.ok(sw.includes("'./test-center-quiet-v179.js?v=179'"));
  for (const asset of ['answer-sheet-core-v146.js', 'study-os-test-center-v146.css', 'study-os-test-center-v171.css', 'test-center-ux-v171.js', 'study-os-test-center-quiet-v179.css', 'test-center-quiet-v179.js', 'study-os-test-center-map-v180.css']) {
    assert.ok(fs.existsSync(path.join(ROOT, asset)), asset);
  }
});
