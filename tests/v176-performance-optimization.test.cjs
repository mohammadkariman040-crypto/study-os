'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const shell = read('study-os-app-shell-v161.js');
const scriptTags = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)];
const scriptRefs = scriptTags.map(m => m[1]);
const retiredBlock = sw.match(/const RETIRED_ASSETS = \[([\s\S]*?)\];/);
const retired = retiredBlock ? [...retiredBlock[1].matchAll(/["']([^"']+)["']/g)].map(m => m[1]) : [];
const shellBlock = sw.match(/const SHELL = \[([\s\S]*?)\n\];/);
const cached = shellBlock ? [...shellBlock[1].matchAll(/["']([^"']+)["']/g)].map(m => m[1]) : [];

test('v176 performance version marker is current while previous app-shell API aliases remain compatible', () => {
  assert.equal(read('VERSION.txt').trim(), 'Study OS v186 — Figma-aligned responsive design, daily motivation and account reactivation UX');
  assert.match(shell, /window\.StudyOSAppShellV175 = window\.StudyOSAppShellV148/);
  assert.match(sw, /v176: Defer ordered startup scripts and prune retired route assets/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v185'/, 'the established shared cache namespace remains stable');
});

test('all classic startup scripts are deferred and retain document execution order', () => {
  assert.equal(scriptTags.length, 19, 'the startup script inventory should be unchanged');
  for (const [i, match] of scriptTags.entries()) {
    assert.match(match[0], /\bdefer(?:\s|=|>)/i, `startup script ${scriptRefs[i]} must not block HTML parsing`);
  }
  const allScriptTags = [...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)];
  const firstExternal = allScriptTags.findIndex(m => /\bsrc=/i.test(m[0]));
  assert.ok(firstExternal >= 0);
  assert.ok(allScriptTags.slice(firstExternal).every(m => /\bsrc=/i.test(m[0])), 'no inline script may interrupt the ordered deferred startup sequence');
  const requiredOrder = [
    'study-space-core-v122.js?v=181',
    'study-os-ui-controls-v122.js?v=122',
    'cloud-sync.js?v=142',
    'study-os-ui-late-v122.js?v=122',
    'study-os-v93.js?v=161',
    'spatial-ui-v2.js?v=147',
    'study-os-app-shell-v161.js?v=183',
    'dashboard-v106.js?v=178',
    'study-os-navigation-v138.js?v=138',
    'study-os-navigation-v182.js?v=182',
    'study-os-v115-repair.js?v=115',
    'study-os-liquid-glass-v145.js?v=145'
  ].map(x => './' + x);
  for (let i = 1; i < requiredOrder.length; i++) {
    assert.ok(scriptRefs.indexOf(requiredOrder[i - 1]) < scriptRefs.indexOf(requiredOrder[i]), `deferred order changed at ${requiredOrder[i]}`);
  }
});

test('the deliberate late spatial stylesheet remains in place for cascade compatibility', () => {
  const spatial = './spatial-ui-v1.base-v159.css?v=159';
  const refs = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
  const occurrences = refs.map((ref, index) => ref === spatial ? index : -1).filter(index => index >= 0);
  assert.equal(occurrences.length, 2, 'the early and late cascade link are both intentional');
  assert.ok(occurrences[0] < refs.indexOf('./study-os-inline-theme-v124.base-v159.css?v=159'));
  assert.ok(occurrences[1] > refs.indexOf('./study-os-inline-edge-v124.base-v155.css?v=155'));
  assert.ok(occurrences[1] < refs.indexOf('./study-os-v93.base-v161.css?v=161'));
});

test('obsolete route renderers are removed from install precache but retained in the source tree', () => {
  const expectedRetired = [
    './study-os-liquid-glass-v144.js?v=144',
    './dashboard-library-v150.js?v=167',
    './timer-module-v152.js?v=152',
    './reports-module-v153.js?v=153',
    './review-module-v154.js?v=154',
    './planning-module-v157.js?v=157',
    './tasks-module-v158.js?v=158',
    './calendar-module-v160.js?v=160',
    './assistant-module-v161.css?v=161',
    './assistant-module-v161.js?v=161'
  ];
  assert.deepEqual(retired, expectedRetired);
  for (const asset of expectedRetired) {
    assert.ok(!cached.includes(asset), `${asset} must not be in the current install payload`);
    assert.ok(fs.existsSync(path.join(root, asset.split('?')[0].replace(/^\.\//, ''))), `${asset} remains available in the source tree`);
  }
});

test('cache retirement runs only after the current shell is precached successfully', () => {
  const install = sw.slice(sw.indexOf("self.addEventListener('install'"), sw.indexOf("self.addEventListener('activate'"));
  assert.ok(install.indexOf('cache.addAll(SHELL)') < install.indexOf('RETIRED_ASSETS.map'), 'retired assets are pruned only after the current shell has been cached successfully');
  assert.match(install, /cache\.delete\(new URL\(asset, self\.location\.href\)\.href\)/);
  assert.match(install, /self\.skipWaiting\(\)/);
});

test('all active route assets remain in the offline shell', () => {
  const routeAssets = [
    './study-os-test-center-v146.css?v=167', './study-os-test-center-v171.css?v=171', './study-os-test-center-quiet-v179.css?v=179', './study-os-test-center-map-v180.css?v=180', './answer-sheet-core-v146.js?v=167', './test-center-ux-v171.js?v=180', './test-center-quiet-v179.js?v=179',
    './study-os-learning-workflow-v173.css?v=173', './dashboard-library-v173.js?v=173', './timer-module-v173.js?v=173', './planning-module-v173.js?v=173',
    './calendar-module-v160.css?v=160', './calendar-module-v173.js?v=173', './tasks-module-v159.css?v=181', './tasks-module-v173.js?v=181',
    './review-module-v155.css?v=155', './study-os-analytics-review-v172.css?v=172', './review-module-v172.js?v=172', './reports-module-v172.js?v=172',
    './assistant-module-v174.css?v=174', './assistant-module-v174.js?v=174', './service-modules-v174.css?v=174', './music-module-v174.js?v=174',
    './cloud-space-module-v174.js?v=174', './management-module-v174.js?v=174'
  ];
  for (const asset of routeAssets) assert.ok(cached.includes(asset), `active route asset missing from offline shell: ${asset}`);
});


test('Service Worker install prunes retired entries only after addAll succeeds', async () => {
  const calls = [];
  let installHandler;
  const cache = {
    addAll: async assets => { calls.push(['addAll', assets.length]); },
    delete: async url => { calls.push(['delete', url]); return true; }
  };
  const caches = { open: async name => { calls.push(['open', name]); return cache; } };
  const self = {
    location: { href: 'https://study-os.test/sw.js' },
    addEventListener: (type, handler) => { if (type === 'install') installHandler = handler; },
    skipWaiting: async () => { calls.push(['skipWaiting']); }
  };
  vm.runInNewContext(sw, { self, caches, URL, Promise });
  let pending;
  installHandler({ waitUntil: promise => { pending = promise; } });
  await pending;
  assert.equal(calls[1][0], 'addAll');
  assert.equal(calls.filter(call => call[0] === 'delete').length, 10);
  assert.equal(calls.at(-1)[0], 'skipWaiting');
  assert.ok(calls.findIndex(call => call[0] === 'addAll') < calls.findIndex(call => call[0] === 'delete'));
});

test('Service Worker install never prunes the prior cache when current shell precache fails', async () => {
  const calls = [];
  let installHandler;
  const cache = {
    addAll: async () => { calls.push(['addAll']); throw new Error('simulated shell fetch failure'); },
    delete: async url => { calls.push(['delete', url]); return true; }
  };
  const caches = { open: async () => cache };
  const self = {
    location: { href: 'https://study-os.test/sw.js' },
    addEventListener: (type, handler) => { if (type === 'install') installHandler = handler; },
    skipWaiting: async () => { calls.push(['skipWaiting']); }
  };
  vm.runInNewContext(sw, { self, caches, URL, Promise });
  let pending;
  installHandler({ waitUntil: promise => { pending = promise; } });
  await assert.rejects(pending, /simulated shell fetch failure/);
  assert.equal(calls.filter(call => call[0] === 'delete').length, 0);
  assert.equal(calls.some(call => call[0] === 'skipWaiting'), false);
});
