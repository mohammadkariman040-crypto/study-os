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

test('v112 keeps the main navigation visible and restores the Settings shortcut', () => {
  assert.match(dashboard, /profile\.id="v106Profile"/);
  assert.match(dashboard, /profile\.addEventListener\("click",\(\)=>go\("settings"\)\)/);
  assert.doesNotMatch(dashboard, /v109NavToggle|setMainRailHidden|MAIN_RAIL_PREF_KEY/);
  assert.doesNotMatch(css, /\.v106-rail\.v109-retracted|body\.v109-main-rail-hidden/);
});

test('v112 answer-sheet library is a hide-only overlay with a narrow reveal handle', () => {
  assert.match(html, /function setSidebarHidden\(hidden\)/);
  assert.match(html, /sidebarPanel\.addEventListener\('pointerenter',revealSidebarV111\)/);
  assert.match(html, /sidebarPanel\.addEventListener\('focusin',revealSidebarV111\)/);
  assert.match(html, /setSidebarHidden\(true\)/);
  assert.doesNotMatch(html, /collapseSidebar|setSidebarCollapsed|sidebar-collapsed/);
  assert.match(css, /body:not\(\.study-os-active-v63\) > main\.sidebar-hidden > #sidebarPanel/);
  assert.match(css, /#showSidebar:not\(\.hidden\)/);
  assert.doesNotMatch(css, /#collapseSidebar/);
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

test('v112 artwork and shell cache use the exact supplied symbol', () => {
  assert.match(dashboard, /study-os-symbol-v112\.png\?v=112/);
  assert.match(css, /study-os-symbol-v112\.png\?v=112/);
  assert.match(html, /study-os-symbol-v112\.png\?v=112/);
  assert.match(sw, /study-os-shell-v112/);
  assert.match(sw, /study-os-symbol-v112\.png\?v=112/);
});
