const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const dashboard = read('dashboard-v106.js');
const libraryModule = read('dashboard-library-v150.js');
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

test('v150 Library module lists individual exams and opens the selected exam through the existing bridge', () => {
  assert.match(dashboard, /StudyOSLibraryV150/);
  assert.match(libraryModule, /data-v109-open-exam=/);
  assert.match(libraryModule, /pasokh-open-exam/);
  assert.match(libraryModule, /loadModule\("test-center"\)/);
});

test('v134 cloud and management header actions open explicit panels', () => {
  assert.match(dashboard, /cloud\.onclick=\(\)=>go\("cloud"\)/);
  assert.match(dashboard, /management\.onclick=\(\)=>go\("admin"\)/);
  assert.match(dashboard, /typeof cloudAPI\?\.openCloudPanel === "function"/);
  assert.match(dashboard, /typeof cloudAPI\?\.openAdminConsole === "function"/);
});

test('v120 dashboard uses text-only navigation and the user-selected four-colour emblem',()=>{
  const start=dashboard.indexOf('const nav = ['),end=dashboard.indexOf('];',start),icons=[...dashboard.slice(start,end).matchAll(/icon:"([^"]+)"/g)].map(x=>x[1]);
  assert.ok(icons.length>=11);assert.equal(new Set(icons).size,icons.length);
  const a=dashboard.indexOf('function buildRail()'),b=dashboard.indexOf('function buildTopbar()',a),rail=dashboard.slice(a,b);
  assert.ok(!rail.includes('v109-nav-mark'));assert.ok(!rail.includes('x.icon'));assert.ok(rail.includes('study-os-four-drops.svg?v=120'));
  assert.ok(dashboard.includes('moduleIcons={test:"▣",library:"▤"'));
  assert.ok(html.includes('study-os-four-drops.svg?v=120'));assert.ok(/const CACHE = 'study-os-shell-v\d+'/.test(sw));
  assert.ok(html.includes('dashboard-v106.base-v161.css?v=161'));assert.ok(html.includes('dashboard-v106.js?v=178'));
});
