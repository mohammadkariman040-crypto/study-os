'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const postcss = require('postcss');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const html = read('index.html');
const shell = read('study-os-app-shell-v161.js');
const sw = read('sw.js');
const css = read('tasks-module-v159.css');
const stats = JSON.parse(read('V159-TASKS-CSS-EXTRACTION-STATS.json'));
const TASK_ONLY = /\.(?:task-v51-[\w-]+|task-presets|task-more-v61|task-filter-v56|task-filter-count-v56|priority-dot)(?![\w-])/;

function bootShell() {
  const appended = [];
  const listeners = Object.create(null);
  const location = { pathname: '/', search: '', hash: '' };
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
      pushState(_state, _title, url) { location.hash = '#' + String(url).split('#')[1]; },
      replaceState(_state, _title, url) { location.hash = '#' + String(url).split('#')[1]; }
    },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  };
  const context = vm.createContext({ window, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console });
  vm.runInContext(shell, context, { filename: 'study-os-app-shell-v161.js' });
  return { api: window.StudyOSAppShellV148, window, appended };
}

function selectorsIn(file) {
  const root = postcss.parse(read(file), { from: file });
  const selectors = [];
  root.walkRules(rule => {
    let start = 0, paren = 0, bracket = 0, quote = null, escaped = false;
    const value = rule.selector || '';
    for (let i = 0; i <= value.length; i++) {
      const c = value[i];
      if (i === value.length || (c === ',' && !paren && !bracket && !quote)) {
        selectors.push(value.slice(start, i).trim()); start = i + 1; continue;
      }
      if (escaped) { escaped = false; continue; }
      if (c === '\\') { escaped = true; continue; }
      if (quote) { if (c === quote) quote = null; continue; }
      if (c === '"' || c === "'") quote = c;
      else if (c === '(') paren++;
      else if (c === ')') paren = Math.max(0, paren - 1);
      else if (c === '[') bracket++;
      else if (c === ']') bracket = Math.max(0, bracket - 1);
    }
  });
  return selectors;
}

test('Tasks-only styles are extracted from active global base sheets while shared Plan/Home styles remain global', () => {
  assert.equal(stats.movedRules, 39);
  assert.equal(stats.movedSelectors, 40);
  assert.ok(stats.tasksCssBytes > 3500);
  const activeStyles = [...html.matchAll(/<link\b[^>]*>/g)].map(match => {
    const tag = match[0];
    const rel = (tag.match(/\brel=[\"']([^\"']+)[\"']/i) || [])[1] || '';
    const href = (tag.match(/\bhref=[\"']([^\"']+)[\"']/i) || [])[1] || '';
    return rel.toLowerCase() === 'stylesheet' ? href.split('?')[0].replace(/^\.\//, '') : null;
  }).filter(Boolean);
  for (const file of new Set(activeStyles)) {
    const globalSelectors = selectorsIn(file);
    assert.equal(globalSelectors.filter(selector => TASK_ONLY.test(selector)).length, 0, file + ' still has Tasks-only selectors');
  }
  const moduleSelectors = selectorsIn('tasks-module-v159.css');
  for (const expected of ['.task-v51-row', '.task-v51-top', '.task-filter-v56', '.priority-dot', '.task-more-v61', '.task-presets']) {
    assert.ok(moduleSelectors.some(selector => selector.includes(expected)), expected + ' was not moved');
  }
  assert.ok(selectorsIn('study-os-inline-theme-v124.base-v159.css').some(selector => selector.includes('.task-row')), 'legacy/shared Home task styling must remain global');
  assert.ok(selectorsIn('study-os-inline-theme-v124.base-v159.css').some(selector => selector.includes('.task-progress') && !selector.includes('.task-v51-footer')), 'shared progress styling must remain global');
  assert.ok(selectorsIn('ui-quality-v8.base-v159.css').some(selector => selector.includes('.report-more-v60')));
  assert.ok(selectorsIn('ui-quality-v8.base-v159.css').some(selector => selector.includes('.plan-more-v60')));
});

test('Tasks route stylesheet is absent from startup HTML and is not preloaded', () => {
  assert.doesNotMatch(html, /tasks-module-v159\.css/);
  assert.doesNotMatch(html, /tasks-module-v159\.css[^"']*rel=["']preload/);
  for (const file of ['spatial-ui-v1.base-v159.css','study-os-inline-theme-v124.base-v159.css','ui-quality-v5.base-v159.css','ui-quality-v8.base-v159.css']) {
    assert.ok(html.includes('./' + file + '?v=159'), file + ' must be the active CSS variant');
  }
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.ok(sw.includes("'./tasks-module-v159.css?v=159'"), 'route CSS remains available to the offline shell');
});

test('Tasks route loads its stylesheet before the existing Tasks renderer and shares concurrent loads', async () => {
  const { api, appended, window } = bootShell();
  const one = api.loadModule('tasks');
  const two = api.loadModule('tasks');
  assert.equal(one, two);
  const module = await one;
  assert.equal(module.id, 'tasks');
  assert.equal(appended.length, 3);
  assert.equal(appended[0].tagName, 'LINK');
  assert.match(appended[0].href, /tasks-module-v159\.css\?v=159$/);
  assert.equal(appended[1].tagName, 'LINK');
  assert.match(appended[1].href, /study-os-learning-workflow-v173\.css\?v=173$/);
  assert.equal(appended[2].tagName, 'SCRIPT');
  assert.match(appended[2].src, /tasks-module-v173\.js\?v=173$/);
  assert.equal(window.StudyOSAppShellV159, api);
  assert.equal(api.version, '175.0.0');
  assert.equal(api.isModuleLoaded('tasks'), true);
});
