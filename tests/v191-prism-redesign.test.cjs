const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Prism v191 is the single active design stylesheet', () => {
  const html = read('index.html');
  assert.ok(html.includes('./study-os-design-v191.css?v=191'));
  assert.doesNotMatch(html, /study-os-design-v190\.css/);
});

test('Prism adds the home scene, launcher cards and eight persisted color themes', () => {
  const css = read('study-os-design-v191.css');
  const js = read('study-os-redesign-v191.js');
  for (const selector of [
    '.v191-home-hero','.v191-module-grid','.v191-theme-card',
    '@media(max-width:900px)','#studyOS .scontent'
  ]) assert.ok(css.includes(selector), 'missing layout selector: ' + selector);
  for (const theme of ['navy','emerald','forest','ocean','lavender','rose','amber','pearl']) {
    assert.ok(css.includes('data-sos-theme="' + theme + '"'), 'missing color palette: ' + theme);
    assert.ok(js.includes('id: "' + theme + '"'), 'missing persisted theme option: ' + theme);
  }
  assert.match(js, /localStorage\.setItem\(THEME_KEY, themeId\)/);
});

test('the home launcher routes through the existing app shell exactly once', () => {
  const js = read('study-os-redesign-v191.js');
  const nav = read('study-os-navigation-v182.js');
  assert.match(js, /app\.navigate\(route, \{ source: "home-launcher" \}\)/);
  assert.match(js, /app\.on\("routechange", handleRouteChange\)/);
  assert.match(nav, /test-center/);
});

test('Test Center stays inside the Study OS workspace and retains its original answer sheet', () => {
  const dashboard = read('dashboard-v106.js');
  const js = read('study-os-redesign-v191.js');
  const css = read('study-os-design-v191.css');
  const html = read('index.html');
  assert.match(dashboard, /if \(id === "test"\) \{ ensureStudyWorkspace\(\); route="test"; setPageTheme\("test"\); hideWorkspace\(\); return; \}/);
  assert.match(js, /active\.id === "test-center"\) return/);
  assert.match(js, /function mountTestCenter\(\)/);
  assert.match(js, /function restoreTestCenter\(\)/);
  assert.match(css, /#studyOS #sPanel>\.v191-test-center-workspace/);
  assert.ok(read('study-os-app-shell-v161.js').includes('answer-sheet-core-v146.js'));
});

test('the v191 app shell and cloud worker use the same cache generation', () => {
  const sw = read('sw.js');
  const cloud = read('cloud-sync.js');
  const html = read('index.html');
  assert.match(sw, /study-os-shell-v191/);
  assert.ok(sw.includes("'./study-os-design-v191.css?v=191'"));
  assert.ok(sw.includes("'./study-os-redesign-v191.js?v=191'"));
  assert.ok(sw.includes("'./cloud-sync.js?v=191'"));
  assert.match(cloud, /serviceWorker\.register\('\.\/sw\.js\?v=191'/);
  assert.ok(html.includes('study-os-redesign-v191.js?v=191'));
});

test('all existing application modules remain registered', () => {
  const source = read('study-os-app-shell-v161.js');
  for (const script of [
    'answer-sheet-core-v146.js','test-center-ux-v171.js','dashboard-library-v173.js',
    'timer-module-v173.js','planning-module-v173.js','calendar-module-v173.js',
    'tasks-module-v173.js','review-module-v172.js','assistant-module-v174.js',
    'reports-module-v172.js','music-module-v174.js','cloud-space-module-v174.js','management-module-v174.js'
  ]) assert.ok(source.includes(script), 'missing functional module: ' + script);
  assert.match(read('VERSION.txt'), /Study OS v191/);
});

test('main navigation remains pointer-interactive', () => {
  const css = read('study-os-design-v191.css');
  assert.doesNotMatch(css, /#studyOSMainNavigationV169\s*\{[^}]*pointer-events\s*:\s*none\s*!important/i);
  assert.doesNotMatch(css, /#studyOSMainNavigationV169\s+\.v169-nav-item\s*\{[^}]*pointer-events\s*:\s*none\s*!important/i);
  const nav = read('study-os-navigation-v182.js');
  assert.match(nav, /button\.addEventListener\('click'/);
  assert.match(nav, /api\.navigate\(target/);
});
