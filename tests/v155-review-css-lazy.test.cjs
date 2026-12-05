'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const html = read('index.html');
const shell = read('study-os-app-shell-v155.js');
const sw = read('sw.js');
const stats = JSON.parse(read('V155-CSS-EXTRACTION-STATS.json'));

function bootShell() {
  const appended = [];
  const listeners = Object.create(null);
  const location = { pathname: '/', search: '', hash: '' };
  const head = {
    appendChild(node) { node.parentNode = head; appended.push(node); queueMicrotask(() => node.onload?.()); return node; },
    removeChild(node) { node.parentNode = null; }
  };
  const document = { head, createElement(tag) { return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } }; }, addEventListener() {} };
  const window = {
    location,
    history: { pushState(_s, _t, url) { location.hash = '#' + String(url).split('#')[1]; }, replaceState(_s, _t, url) { location.hash = '#' + String(url).split('#')[1]; } },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  };
  const context = vm.createContext({ window, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console });
  vm.runInContext(shell, context, { filename: 'study-os-app-shell-v155.js' });
  return { api: window.StudyOSAppShellV148, window, appended };
}

test('Review-specific CSS is absent from the startup stylesheets and is removed from every extracted base file', () => {
  assert.ok(stats.movedRules >= 250, 'large Review-only rule set should be moved');
  assert.ok(stats.movedSelectors >= 500, 'Review-specific selectors should be extracted');
  assert.ok(stats.reviewCssBytes > 50000, 'the route CSS should contain the extracted Review styles');
  for (const item of stats.changedFiles) {
    const css = read(item.output);
    assert.doesNotMatch(css, /\.review-[\w-]+/, item.output + ' still contains a Review-only selector');
  }
  assert.match(read('review-module-v155.css'), /\.review-(?:hero|stat|question|subject|book|chapter)/);
  assert.doesNotMatch(read('review-module-v155.css'), /data-v106-route\s*=\s*["']review["']/);
  assert.doesNotMatch(read('review-module-v155.css'), /\.question\.marked-for-review/);
});

test('The main navigation Review icon and Test Center question-review marks remain in the global shell', () => {
  assert.match(read('dashboard-v106.base-v161.css'), /data-v106-route="review"/);
  assert.match(html, /\.question\.marked-for-review/);
  assert.doesNotMatch(html, /study-os-app-shell-v154\.js\?v=154/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
});

test('Review stylesheet loads only after entering Review and before the Review module script', async () => {
  const { api, appended, window } = bootShell();
  await api.loadModule('library');
  const before = appended.length;
  const one = api.loadModule('review');
  const two = api.loadModule('review');
  assert.equal(one, two, 'concurrent Review entries share a single load');
  const module = await one;
  assert.equal(module.id, 'review');
  assert.equal(appended.length, before + 2);
  assert.equal(appended[before].tagName, 'LINK');
  assert.match(appended[before].href, /review-module-v155\.css\?v=155$/);
  assert.equal(appended[before + 1].tagName, 'SCRIPT');
  assert.match(appended[before + 1].src, /review-module-v154\.js\?v=154$/);
  assert.equal(window.StudyOSAppShellV155, api);
  assert.equal(api.version, '155.0.0');
  assert.equal(api.isModuleLoaded('review'), true);
});

test('Updated base styles and Review route stylesheet are included in the offline shell', () => {
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  for (const item of stats.changedFiles) {
    let currentOutput = item.output;
    if (item.output === 'dashboard-v106.base-v155.css') currentOutput = 'dashboard-v106.base-v161.css';
    else if (['spatial-ui-v1.base-v155.css','study-os-inline-theme-v124.base-v155.css','ui-quality-v5.base-v155.css','ui-quality-v8.base-v155.css'].includes(item.output)) currentOutput = item.output.replace('base-v155.css','base-v159.css');
    const version = currentOutput.endsWith('base-v161.css') ? 161 : currentOutput.endsWith('base-v159.css') ? 159 : 155;
    const ref = './' + currentOutput + '?v=' + version;
    assert.ok(sw.includes("'" + ref + "'"), ref + ' missing from offline shell');
    assert.ok(html.includes(ref), ref + ' missing from HTML');
  }
  assert.ok(sw.includes("'./review-module-v155.css?v=155'"));
  assert.doesNotMatch(html, /<link[^>]+rel=["']stylesheet["'][^>]+review-module-v155\.css/);
  assert.doesNotMatch(html, /<link[^>]+rel=["']preload["'][^>]+review-module-v155\.css/);
});
