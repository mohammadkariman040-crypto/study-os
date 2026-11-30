const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const dashboard = read('dashboard-v106.js');
const css = read('dashboard-v106.css');
const html = read('index.html');
const sw = read('sw.js');

test('v112 keeps the main navigation rail visible and removes the topbar retract control', () => {
  assert.doesNotMatch(dashboard, /setMainRailHidden|MAIN_RAIL_PREF_KEY|v109NavToggle/);
  assert.doesNotMatch(css, /v109-retracted|v109-main-rail-hidden/);
  assert.match(css, /\.v106-rail\s*\{[^}]*position:fixed/s);
  assert.match(css, /#studyOS \.scontent[\s\S]*padding:17px 20px 34px/);
});

test('v109 answer-sheet library sidebar is a floating overlay drawer', () => {
  assert.match(css, /body > main > #sidebarPanel\s*\{[^}]*position:fixed/s);
  assert.match(css, /body > main\.sidebar-hidden > #sidebarPanel\s*\{[^}]*translateX\(calc\(100% \+ 28px\)\)/s);
  assert.match(css, /body > main\s*\{[^}]*grid-template-columns:minmax\(0,1fr\)/s);
  assert.match(css, /#showSidebar:not\(\.hidden\)\s*\{[^}]*position:fixed/s);
});

test('v109 library lists individual exams and opens the selected exam through the existing bridge', () => {
  assert.match(dashboard, /data-v109-open-exam=/);
  assert.match(dashboard, /pasokh-open-exam/);
  assert.match(dashboard, /new CustomEvent\("pasokh-open-exam",\{detail:\{id\}\}\)/);
});

test('v109 cloud and admin open their containing More menu before showing the account panel', () => {
  assert.match(dashboard, /function revealMoreThen\(callback\)/);
  assert.match(dashboard, /revealMoreThen\(\(\) => window\.StudyOSCloudV108\?\.openAdminConsole/);
  assert.match(dashboard, /const pill = \$\("sosCloudPill"\), panel = \$\("sosCloudPanel"\)/);
});

test('v115 dashboard uses text-only navigation and the temporary four-colour emblem', () => {
  const start = dashboard.indexOf('const nav = [');
  const end = dashboard.indexOf('];', start);
  const icons = [...dashboard.slice(start,end).matchAll(/icon:"([^"]+)"/g)].map(x=>x[1]);
  assert.ok(icons.length >= 14);
  assert.equal(new Set(icons).size, icons.length);
  assert.ok(dashboard.includes('<i class="v109-nav-mark" aria-hidden="true">\'+esc(x.icon)+\'</i>'));
  assert.match(dashboard, /v106-rail-brand"><img src="study-os-mark\.svg\?v=114/);
  assert.match(dashboard, /moduleIcons=\{test:"▣",library:"▤"/);
  assert.match(dashboard, /esc\(moduleIcons\[c\[0\]\]/);
  assert.match(css, /\.v109-module-emblem\{font-size:/);
  assert.match(html, /study-os-mark\.svg\?v=114/);
  assert.match(html, /dashboard-v106\.css\?v=114/);
  assert.match(html, /dashboard-v106\.js\?v=114/);
  assert.match(sw, /study-os-shell-v115/);
  assert.match(sw, /dashboard-v106\.css\?v=114/);
  assert.match(sw, /dashboard-v106\.js\?v=114/);
});
