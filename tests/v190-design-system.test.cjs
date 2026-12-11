const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Atlas replaces the prior visual layer with one central stylesheet', () => {
  const html = read('index.html');
  const links = [...html.matchAll(/<link\b[^>]*href=["']([^"']+\.css(?:\?[^"']*)?)["'][^>]*>/gi)].map(m => m[1]);
  assert.deepEqual(links, ['./study-os-design-v190.css?v=190']);
  assert.doesNotMatch(html, /<style\b/i);
  assert.doesNotMatch(html, /studyOS\.liquidGlass|study-liquid-glass/);
  for (const id of ['studyOS','answerWorkspace','sPanel','studyOSBtn']) assert.ok(html.includes('id="' + id + '"'));
});

test('only the single Atlas stylesheet remains in the source tree', () => {
  const found = [];
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.css')) found.push(path.relative(root, full).replace(/\\/g, '/'));
    }
  };
  walk(root);
  assert.deepEqual(found, ['study-os-design-v190.css']);
});

test('Atlas design covers RTL navigation, responsive layouts, test isolation and accessibility', () => {
  const css = read('study-os-design-v190.css');
  for (const needle of [
    '--atlas-bg','#studyOSMainNavigationV169','@media(max-width:900px)',
    'body[data-v106-route="test"]','#studyOS.darkish','prefers-reduced-motion',
    ':focus-visible','.v170-focus-panel','.v172-analytics-kpis',
    '.a174-assistant','.s174-page','.stopwatch-v51-grid','.v93-calendar-grid'
  ]) assert.ok(css.includes(needle), 'missing Atlas design support: ' + needle);
});

test('existing route modules keep their behavior without adding visual CSS layers', () => {
  const source = read('study-os-app-shell-v161.js');
  assert.match(source, /styles:\s*\[\]/);
  for (const script of [
    'answer-sheet-core-v146.js','test-center-ux-v171.js','dashboard-library-v173.js',
    'timer-module-v173.js','planning-module-v173.js','calendar-module-v173.js',
    'tasks-module-v173.js','review-module-v172.js','assistant-module-v174.js',
    'reports-module-v172.js','music-module-v174.js','cloud-space-module-v174.js','management-module-v174.js'
  ]) assert.ok(source.includes(script), 'missing functional module: ' + script);
});

test('offline shell activates Atlas assets and retires earlier app caches', () => {
  const sw = read('sw.js');
  assert.match(sw, /study-os-shell-v190/);
  assert.ok(sw.includes("'./study-os-design-v190.css?v=190'"));
  assert.ok(sw.includes("'./cloud-sync.js?v=190'"));
  assert.match(sw, /key\s*!==\s*ACTIVE_CACHE/);
  assert.doesNotMatch(sw, /study-os-design-v189/);
});

test('cloud worker registration is cache-busted together with the app shell', () => {
  assert.match(read('cloud-sync.js'), /serviceWorker\.register\('\.\/sw\.js\?v=190'/);
  assert.match(read('index.html'), /cloud-sync\.js\?v=190/);
});

test('core account, backup and answer sheet scripts remain present', () => {
  const html = read('index.html');
  for (const name of [
    'study-space-core-v122.js','cloud-sync.js','study-os-app-shell-v161.js',
    'dashboard-v106.js','home-dashboard-v170.js','study-os-navigation-v182.js',
    'study-os-v93.js','study-os-recovery-v1.js'
  ]) assert.ok(html.includes(name), 'missing core script: ' + name);
});
