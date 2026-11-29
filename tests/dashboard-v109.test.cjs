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

test('v109 main rail slides off-canvas and never reserves workspace width', () => {
  assert.match(dashboard, /function setMainRailHidden\(hidden\)/);
  assert.match(dashboard, /id = "v109NavToggle"/);
  assert.match(dashboard, /classList\.toggle\("v109-retracted", next\)/);
  assert.match(css, /\.v106-rail\.v109-retracted\s*\{[^}]*translateX\(calc\(100% \+ 26px\)\)/s);
  assert.match(css, /#studyOS \.scontent[\s\S]*padding:17px 20px 34px/);
});

test('v109 answer-sheet library sidebar is a floating overlay drawer', () => {
  assert.match(css, /body > main > #sidebarPanel\s*\{[^}]*position:fixed/s);
  assert.match(css, /body > main\.sidebar-collapsed > #sidebarPanel\s*\{[^}]*translateX\(calc\(100% \+ 28px\)\)/s);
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

test('v109 artwork and navigation use the official prism mark and the new shell is cache-busted', () => {
  assert.match(dashboard, /class="v109-nav-mark" aria-hidden="true"><img src="study-os-symbol-v112\.png\?v=112"/);
  assert.match(dashboard, /class="v109-module-emblem" aria-hidden="true"><img src="study-os-symbol-v112\.png\?v=112"/);
  assert.match(css, /\.v109-module-emblem img/);
  assert.match(css, /background:url\("study-os-symbol-v112\.png\?v=112"\) center\/contain no-repeat/);
  assert.match(html, /dashboard-v106\.css\?v=112/);
  assert.match(html, /dashboard-v106\.js\?v=112/);
  assert.match(sw, /study-os-shell-v112/);
  assert.match(sw, /dashboard-v106\.css\?v=112/);
  assert.match(sw, /dashboard-v106\.js\?v=112/);
});
