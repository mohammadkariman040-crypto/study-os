'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const dashboard = fs.readFileSync(path.join(root, 'dashboard-v106.js'), 'utf8');
const dashboardCss = fs.readFileSync(path.join(root, 'dashboard-v106.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const cloud = fs.readFileSync(path.join(root, 'cloud-sync.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
const icon = fs.readFileSync(path.join(root, 'study-os-symbol-v114.png'));

test('temporary four-colour brand mark is used and the original logo file is preserved', () => {
  assert.match(html, /study-os-four-drops\\.svg\\?v=115/);
  assert.match(dashboard, /study-os-four-drops\\.svg\\?v=115/);
  assert.match(html, /study-os-four-drops\\.svg\\?v=115/);
  assert.ok(fs.existsSync(path.join(root, 'study-os-four-drops.svg')));
  assert.ok(fs.existsSync(path.join(root, 'study-os-logo-round.png')));
});

test('the live dashboard rail uses clean text navigation without repeated icons', () => {
  const start = dashboard.indexOf('const nav = [');
  const end = dashboard.indexOf('];', start);
  const navBlock = dashboard.slice(start, end);
  const icons = [...navBlock.matchAll(/icon:"([^"]+)"/g)].map(x => x[1]);
  assert.ok(icons.length >= 14);
  assert.equal(new Set(icons).size, icons.length, 'all primary navigation glyphs must be unique');
  const railStart = dashboard.indexOf('function buildRail()');
  const railEnd = dashboard.indexOf('function buildTopbar()', railStart);
  const rail = dashboard.slice(railStart, railEnd);
  assert.match(rail, /esc\(x\.icon\)/);
  assert.doesNotMatch(rail, /v109-nav-mark"[^>]*><img/);
  assert.match(rail, /v106-rail-brand"><img src="study-os-mark\.svg\?v=114/);
  assert.match(rail, /if\(event\.detail>0\)button\.blur\(\)/);
});

test('the desktop navigation rail auto-hides at the screen edge and opens on hover/focus', () => {
  assert.match(dashboardCss, /body\.study-os-active-v63 \.v106-rail\s*\{[\s\S]*?translate3d\(calc\(100% - 10px\)/);
  assert.match(dashboardCss, /\.v106-rail:hover,[\s\S]*?\.v106-rail:focus-within/);
  assert.match(dashboardCss, /translate3d\(calc\(-100% \+ 10px\)/);
  assert.match(dashboardCss, /@media\(max-width:900px\)/);
});

test('module, chapter, exam and progress icons remain section-specific', () => {
  assert.match(dashboard, /moduleIcons=\{test:"▣",library:"▤"/);
  assert.match(dashboard, /esc\(moduleIcons\[c\[0\]\]/);
  assert.match(dashboard, /esc\(x\[2\]\)/);
  assert.match(dashboard, /v109-library-chapter-mark" aria-hidden="true">▰/);
  assert.match(dashboard, /v109-library-exam-mark" aria-hidden="true">▤/);
});

test('the topbar follows the Study OS scroll direction and its reveal tab stays visible', () => {
  const start = html.indexOf('<script id="study-os-v114-topbar-direction-controller">');
  const end = html.indexOf('</script>', start);
  const controller = html.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(controller, /study\.addEventListener\('scroll',onScroll/);
  assert.match(controller, /delta>1\.5/);
  assert.match(controller, /delta<-1\.5/);
  assert.match(controller, /os-topbar-hidden-v114/);
  assert.match(controller, /ev\.clientY<=10/);
  assert.match(html, /\['osNavBackdrop','osNavToggle','sTabs'\]/);
  assert.doesNotMatch(html, /\['osNavBackdrop','osNavToggle','sTabs','osTopbarPeekV65'\]/);
});

test('dashboard data refresh updates visible values without rebuilding the complete dashboard', () => {
  assert.match(dashboard, /function refreshDashboard\(\)/);
  assert.match(dashboard, /refreshDashboard\(\);/);
  assert.match(dashboard, /loading="lazy" decoding="async"/);
  assert.doesNotMatch(dashboard, /p\.innerHTML="";mountDashboard\(\)/);
  assert.match(dashboard, /function stopLiveTimers\(\)/);
  assert.match(dashboard, /if\(document\.hidden\)\{stopLiveTimers\(\);return;\}/);
});

test('Service Worker, manifest and cloud registration are on the same v115 shell', () => {
  assert.match(sw, /study-os-shell-v115/);
  assert.match(sw, /study-os-mark\.svg\?v=114/);
  assert.match(sw, /study-os-symbol-v114\.png\?v=114/);
  assert.match(sw, /dashboard-v106\.css\?v=114/);
  assert.match(sw, /dashboard-v106\.js\?v=114/);
  assert.match(cloud, /sw\.js\?v=114/);
  assert.ok(manifest.icons.every(x => x.src === 'study-os-four-drops.svg?v=115'));
  assert.ok(manifest.icons.every(x => x.sizes === '192x192'));
});
