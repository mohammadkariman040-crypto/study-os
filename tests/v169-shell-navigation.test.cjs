'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const html = read('index.html');
const script = read('study-os-navigation-v169.js');
const css = read('study-os-navigation-v169.css');
const routeShell = read('study-os-app-shell-v161.js');

test('v169 navigation module exposes 13 unique public destinations', () => {
  const window = {};
  const document = { readyState: 'loading', addEventListener() {} };
  vm.runInNewContext(script, { window, document, Object, Array, String, Map, Set });
  const routes = window.StudyOSNavigationV169.routes;
  assert.equal(window.StudyOSNavigationV169.version, '169.0.0');
  assert.equal(routes.length, 13);
  assert.equal(new Set(routes.map(route => route.id)).size, routes.length);
  for (const id of ['home','test-center','library','timer','planning','calendar','tasks','review','study-assistant','reports','cloud-space','management','settings']) {
    assert.ok(routes.some(route => route.id === id), `missing navigation route ${id}`);
  }
  assert.ok(!routes.some(route => ['music','manual-entry'].includes(route.id)), 'Music is quick access and manual entry is internal');
});

test('all navigation destinations resolve through the existing app-shell route registry', () => {
  for (const id of ['home','test-center','library','timer','planning','calendar','tasks','review','study-assistant','reports','cloud-space','management','settings']) {
    assert.match(routeShell, new RegExp(`id: "${id}"`), `route registry missing ${id}`);
  }
  assert.match(routeShell, /id: "manual-entry"[^\n]*internal: true/);
});

test('main navigation and its stylesheet are loaded by the application shell', () => {
  assert.match(html, /study-os-navigation-v169\.css\?v=169/);
  assert.match(html, /study-os-navigation-v169\.js\?v=169/);
  assert.ok(html.indexOf('dashboard-v106.js?v=178') < html.indexOf('study-os-navigation-v169.js?v=169'));
  assert.match(script, /api\.navigate\(target, \{ source: 'main-navigation' \}\)/);
});

test('Music is exposed as quick access while Cloud and Management remain main destinations', () => {
  assert.match(script, /id: 'cloud-space'/);
  assert.match(script, /id: 'management'/);
  assert.match(script, /v169MusicQuickAccess/);
  assert.match(script, /api\.navigate\('music', \{ source: 'quick-access' \}\)/);
});

test('route active state follows routechange and legacy selected-tab events', () => {
  assert.match(script, /apiShell\?\.on\?\.\('routechange'/);
  assert.match(script, /apiShell\?\.on\?\.\('navigationreuse'/);
  assert.match(script, /legacyNav\.querySelector\('\[data-tab\]\.activeTab'\)/);
  assert.match(script, /aria-current', 'page'/);
});

test('the new shell keeps the header visible and retires legacy floating navigation', () => {
  assert.match(css, /transform:none!important;opacity:1!important;visibility:visible!important/);
  assert.match(css, /#studyNavPortalV67/);
  assert.match(css, /#osTopbarPeekV65/);
  assert.match(css, /grid-template-areas:"brand search actions" "navigation navigation navigation"/);
});

test('mobile navigation remains horizontally scrollable with 44px touch targets', () => {
  assert.match(css, /overflow-x:auto/);
  assert.match(css, /min-height:44px!important;height:44px!important/);
  assert.match(css, /@media\(max-width:900px\)/);
  assert.match(css, /safe-area-inset-top/);
});

test('reduced-motion preferences are respected by the new navigation', () => {
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /transition:none!important/);
});
