'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const version = 'Study OS v186 — Figma-aligned responsive design, daily motivation and account reactivation UX';
const dashboard = read('dashboard-v106.js');
const html = read('index.html');
const sw = read('sw.js');

test('v180 source stays marked as a QA build until browser/device visual checks are complete', () => {
  assert.equal(read('VERSION.txt').trim(), version);
});

test('workspace launcher distinguishes direct launch from navigation-requested launch', () => {
  assert.match(dashboard, /openingWorkspaceForRoute = false/);
  assert.match(dashboard, /const ensureStudyWorkspace = \(\) => \{[\s\S]*?openingWorkspaceForRoute = true;[\s\S]*?\$\("studyOSBtn"\)\?\.click\(\);[\s\S]*?\};/);
  assert.match(dashboard, /const preserveRequestedRoute = openingWorkspaceForRoute;/);
  assert.match(dashboard, /openingWorkspaceForRoute = false;/);
  assert.match(dashboard, /wasBootLaunch \|\| preserveRequestedRoute/);
});

test('all routes that may need to open the workspace use the route-preserving helper', () => {
  for (const snippet of [
    'if (id === "library") { ensureStudyWorkspace();',
    'if (id === "settings") { ensureStudyWorkspace();',
    'if (id === "manual") { ensureStudyWorkspace();',
    'if (id === "admin") {\n      ensureStudyWorkspace();',
    'if (id === "cloud") {\n      ensureStudyWorkspace();',
    'if (id === "music") {\n      ensureStudyWorkspace();',
    'if (id === "assistant") {\n      ensureStudyWorkspace();',
    '      ensureStudyWorkspace();\n      route="native";'
  ]) assert.ok(dashboard.includes(snippet), `missing shared route-preserving helper: ${snippet}`);
  assert.match(dashboard, /ensureStudyWorkspace\(\);setTimeout\(\(\)=>go\("manual"\),90\)/);
});

test('direct Home navigation and initial boot remain explicit Home operations', () => {
  assert.match(dashboard, /if \(id === "home"\) \{[\s\S]*?\$\("studyOSBtn"\)\?\.click\(\);[\s\S]*?route="home";/);
  assert.match(dashboard, /openingWorkspaceFromBoot = true;\s*launch\.click\(\)/);
});

test('the current shell and service-worker precache use the v178 dashboard and mobile polish assets', () => {
  assert.ok(html.includes('dashboard-v106.js?v=178'));
  assert.ok(sw.includes("'./dashboard-v106.js?v=178'"));
  assert.ok(html.includes('study-os-responsive-v175.css?v=180'));
  assert.ok(sw.includes("'./study-os-responsive-v175.css?v=180'"));
  assert.ok(!html.includes('dashboard-v106.js?v=170'));
  assert.ok(!sw.includes('dashboard-v106.js?v=170'));
  assert.ok(fs.existsSync(path.join(ROOT, 'dashboard-v106.js')));
});

test('mobile top-bar compacts the Music label and visually hides only recovery status text', () => {
  const css = read('study-os-responsive-v175.css');
  assert.match(css, /#v169MusicQuickAccess \.v169-quick-label\s*\{\s*display:\s*none/);
  assert.match(css, /\.sos-recovery-health-v1\s*\{[\s\S]*?clip:\s*rect\(0, 0, 0, 0\)/);
  assert.match(read('study-os-navigation-v169.js'), /music\.setAttribute\('aria-label'/);
  assert.match(read('study-os-navigation-v169.js'), /music\.title\s*=/);
});
