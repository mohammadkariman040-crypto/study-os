'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('study-os-liquid-glass-v145.css', 'utf8');
const js = fs.readFileSync('study-os-liquid-glass-v145.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const cloud = fs.readFileSync('cloud-sync.js', 'utf8');
const legacy143 = fs.readFileSync('study-os-liquid-glass-v143.css', 'utf8');
const legacy144 = fs.readFileSync('study-os-liquid-glass-v144.css', 'utf8');
const dashboard = fs.readFileSync('dashboard-v106.js', 'utf8');

function runTheme(storage = {}) {
  const values = { ...storage };
  const classes = new Set();
  const handlers = {};
  const state = { textContent: '' };
  const toggle = {
    attrs: {},
    setAttribute(name, value) { this.attrs[name] = value; },
    querySelector(selector) { return selector === '[data-v144-liquid-state]' ? state : null; },
    closest(selector) { return selector === '[data-v144-liquid-toggle]' ? this : null; }
  };
  const card = {
    attrs: {},
    className: '',
    innerHTML: '',
    setAttribute(name, value) { this.attrs[name] = value; },
    querySelector(selector) { return selector === '[data-v144-liquid-toggle]' ? toggle : null; }
  };
  const grid = {
    children: [],
    querySelector(selector) {
      return selector === '[data-v144-liquid-card]' ? this.children.find(x => x.attrs['data-v144-liquid-card'] !== undefined) || null : null;
    },
    insertBefore(element) { this.children.unshift(element); }
  };
  const root = {
    classList: {
      toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); },
      contains(name) { return classes.has(name); }
    }
  };
  const panel = {};
  const document = {
    readyState: 'complete',
    documentElement: root,
    querySelector(selector) { return selector === '#sPanel .v108-settings-grid' ? grid : null; },
    querySelectorAll(selector) { return selector === '[data-v144-liquid-toggle]' && grid.children.length ? [toggle] : []; },
    createElement() { return card; },
    getElementById(id) { return id === 'sPanel' ? panel : null; },
    addEventListener(name, fn) { handlers[name] = fn; }
  };
  class MutationObserver { observe() {} }
  const localStorage = {
    getItem(key) { return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null; },
    setItem(key, value) { values[key] = String(value); }
  };
  vm.runInNewContext(js, { document, window: { MutationObserver }, MutationObserver, localStorage });
  return { classes, values, handlers, toggle, state, grid };
}

test('v145 defaults on despite the old v143 default-off value', () => {
  const app = runTheme({ 'studyOS.liquidGlass.v143': 'off' });
  assert.ok(app.classes.has('study-liquid-glass-v144'));
  assert.equal(app.values['studyOS.liquidGlass.v143'], 'off');
  assert.equal(app.toggle.attrs['aria-pressed'], 'true');
  assert.equal(app.state.textContent, 'روشن');
  assert.equal(app.grid.children.length, 1);
});

test('the v145 opt-out is persistent, reversible and independent of v143', () => {
  const app = runTheme({ 'studyOS.liquidGlass.v143': 'on', 'studyOS.liquidGlass.v145': 'off' });
  assert.ok(!app.classes.has('study-liquid-glass-v144'));
  app.handlers.click({ target: app.toggle });
  assert.ok(app.classes.has('study-liquid-glass-v144'));
  assert.equal(app.values['studyOS.liquidGlass.v145'], 'on');
  app.handlers.click({ target: app.toggle });
  assert.ok(!app.classes.has('study-liquid-glass-v144'));
  assert.equal(app.values['studyOS.liquidGlass.v145'], 'off');
});

test('boot, stylesheet, script and service worker retain compatibility while caching v148', () => {
  assert.ok(html.includes('studyOS.liquidGlass.v145'));
  assert.ok(html.includes('study-os-liquid-glass-v143.css?v=143'));
  assert.ok(html.includes('study-os-liquid-glass-v143.css?v=143'));
  assert.ok(html.includes('study-os-liquid-glass-v145.js?v=145'));
  const styles = [...html.matchAll(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi)].map(m => m[0]);
  assert.ok(styles.at(-1).includes('study-os-native-shell-v184.css?v=184'));
  assert.ok(styles.some(style=>style.includes('study-os-navigation-v169.css?v=169')));
  assert.ok(sw.includes("const CACHE = 'study-os-shell-v143'"));
  assert.ok(sw.includes("const ACTIVE_CACHE = 'study-os-shell-v184'"));
  for (const asset of [
    "'./study-os-liquid-glass-v143.css?v=143'",
    "'./study-os-liquid-glass-v144.css?v=144'",
    "'./study-os-liquid-glass-v144.js?v=144'",
    "'./study-os-liquid-glass-v143.css?v=143'",
    "'./study-os-liquid-glass-v145.js?v=145'"
  ]) assert.ok(sw.includes(asset), 'missing offline asset ' + asset);
  assert.ok(cloud.includes("navigator.serviceWorker.register('./sw.js?v=143'"));
  assert.ok(legacy143.includes('@import url("./study-os-liquid-glass-v144.css?v=144")'));
  assert.ok(legacy144.includes('@import url("./study-os-liquid-glass-v145.css?v=145")'));
});

test('the appearance setting is attached to the existing Settings grid', () => {
  assert.ok(dashboard.includes('v108-settings-grid'));
  assert.ok(js.includes('#sPanel .v108-settings-grid'));
  assert.ok(js.includes('data-v144-liquid-card'));
  assert.ok(js.includes('data-v144-liquid-toggle'));
});

test('glass styling retains answer-state colours and dark/mobile/reduced-motion rules', () => {
  for (const selector of ['.os-topbar', '.os-card', '.os-rail', '.os-nav', '.os-modal',
    '#sidebarPanel', '#answerWorkspace', '#subtestManager', '.answer-fullscreen', '.answer-mini-dock']) {
    assert.ok(css.includes(selector), 'missing ' + selector);
  }
  assert.ok(css.includes('.question:not(.wrong):not(.unanswered):not(.marked-for-review)'));
  assert.ok(css.includes('html.study-liquid-glass-v144.dark'));
  assert.ok(css.includes('-webkit-backdrop-filter:blur'));
  assert.ok(css.includes('@media(max-width:680px)'));
  assert.ok(css.includes('prefers-reduced-motion:reduce'));
});

test('the existing Study OS navigation and answer workspace remain in the shell', () => {
  for (const tab of ['dash', 'planner', 'tasks', 'stopwatch', 'reports', 'review']) {
    assert.ok(html.includes('data-tab="' + tab + '"'), 'missing tab ' + tab);
  }
  assert.ok(html.includes('id="sPanel"'));
  assert.ok(html.includes('id="answerWorkspace"'));
});
