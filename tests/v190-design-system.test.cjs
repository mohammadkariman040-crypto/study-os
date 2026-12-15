const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Prism v191 replaces the Atlas entry point with one active stylesheet', () => {
  const html = read('index.html');
  assert.ok(html.includes('./study-os-design-v191.css?v=191'));
  assert.doesNotMatch(html, /study-os-design-v190\.css/);
  assert.doesNotMatch(html, /<style\b/i);
  for (const id of ['studyOS','answerWorkspace','sPanel','studyOSBtn']) assert.ok(html.includes('id="' + id + '"'));
});

test('only one central stylesheet remains in the source tree', () => {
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
  assert.deepEqual(found, ['study-os-design-v191.css']);
});

test('Prism supports RTL, responsive layouts, embedded Test Center and accessibility', () => {
  const css = read('study-os-design-v191.css');
  for (const needle of [
    '--atlas-bg','#studyOSMainNavigationV169','@media(max-width:900px)',
    'body[data-v106-route="test"]','#studyOS.darkish','prefers-reduced-motion',
    ':focus-visible','.v170-focus-panel','.v172-analytics-kpis',
    '.a174-assistant','.s174-page','.stopwatch-v51-grid','.v93-calendar-grid',
    '.v191-home-hero','.v191-module-grid','.v191-theme-card',
    '#studyOS #sPanel>.v191-test-center-workspace'
  ]) assert.ok(css.includes(needle), 'missing Prism design support: ' + needle);
});

test('existing route modules retain their data and behavior contracts', () => {
  const source = read('study-os-app-shell-v161.js');
  assert.match(source, /styles:\s*\[\]/);
  for (const script of [
    'answer-sheet-core-v146.js','test-center-ux-v171.js','dashboard-library-v173.js',
    'timer-module-v173.js','planning-module-v173.js','calendar-module-v173.js',
    'tasks-module-v173.js','review-module-v172.js','assistant-module-v174.js',
    'reports-module-v172.js','music-module-v174.js','cloud-space-module-v174.js','management-module-v174.js'
  ]) assert.ok(source.includes(script), 'missing functional module: ' + script);
});

test('offline shell and cloud worker use one matching v191 cache generation', () => {
  const sw = read('sw.js');
  const cloud = read('cloud-sync.js');
  assert.match(sw, /study-os-shell-v191/);
  assert.ok(sw.includes("'./study-os-design-v191.css?v=191'"));
  assert.ok(sw.includes("'./cloud-sync.js?v=191'"));
  assert.ok(sw.includes("'./study-os-redesign-v191.js?v=191'"));
  assert.match(cloud, /serviceWorker\.register\('\.\/sw\.js\?v=191'/);
});
