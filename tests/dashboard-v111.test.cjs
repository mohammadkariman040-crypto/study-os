const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const html = read('index.html');
const dashboard = read('dashboard-v106.js');
const css = read('dashboard-v106.css');
const sw = read('sw.js');
const manifest = JSON.parse(read('manifest.webmanifest'));
const mark = read('study-os-mark.svg');
const appIcon = read('app-icon-v108.svg');
const favicon = read('favicon-v108.svg');

test('v111 paints the Study OS startup surface first and skips the old-shell flash', () => {
  assert.match(html, /study-os-booting-v111/);
  assert.match(html, /body > header\.answer-app-header-v63[\s\S]*?visibility:hidden/);
  assert.match(html, /#studyOS\s*\{display:block!important;visibility:hidden!important\}/);
  assert.match(html, /classList\.remove\('study-os-booting-v111'\)/);
  assert.match(dashboard, /requestAnimationFrame\(start\)/);
  assert.doesNotMatch(dashboard, /window\.addEventListener\("load",\(\)=>setTimeout\(start,120\)/);
});

test('v111 removes the topbar close/settings shortcuts and restores auto-reveal behavior', () => {
  assert.doesNotMatch(dashboard, /v106Profile/);
  assert.match(css, /#studyOS \.os-top-actions #sClose[\s\S]*display:none!important/);
  assert.match(dashboard, /function installV111TopbarAutoHide\(top\)/);
  assert.match(dashboard, /v111TopbarReveal/);
  assert.match(dashboard, /event\.clientY<=24/);
  assert.match(dashboard, /root\.addEventListener\("scroll"/);
  assert.match(css, /#studyOS\.v111-topbar-hidden \.os-topbar/);
});

test('v111 answer-sheet library defaults hidden and reappears by hover, focus or touch', () => {
  assert.match(html, /function setSidebarCollapsed\(collapsed\)/);
  assert.match(html, /setSidebarCollapsed\(true\)/);
  assert.match(html, /sidebarPanel\.addEventListener\('pointerenter',revealSidebarV111\)/);
  assert.match(html, /showSidebar\.addEventListener\('pointerenter',revealSidebarV111\)/);
  assert.match(html, /document\.addEventListener\('pointerdown'/);
  assert.match(css, /#showSidebar:not\(\.hidden\)\s*\{[^}]*position:fixed/s);
});

test('v111 removes north-east arrows from live UI strings', () => {
  assert.doesNotMatch(html, /↗/);
  assert.doesNotMatch(dashboard, /↗/);
});

test('v111 uses the original book-and-orbit mark with four coordinated colours across PWA assets', () => {
  for (const term of ['pageBlue','pageViolet','id="orbit"','id="teal"','id="gold"','M256 370C201 333','M256 30L273 89']) assert.ok(mark.includes(term), 'Missing mark feature: '+term);
  assert.ok(appIcon.includes('M256 370C201 333'));
  assert.ok(favicon.includes('M256 370C201 333'));
  assert.ok(html.includes('study-os-mark.svg?v=111'));
  assert.ok(html.includes('favicon-v108.svg?v=111'));
  assert.ok(html.includes('app-icon-v108.svg?v=111'));
  assert.ok(manifest.icons.some(icon => icon.src === 'app-icon-v108.svg?v=111'));
  assert.ok(manifest.icons.some(icon => icon.src === 'favicon-v108.svg?v=111'));
  assert.ok(sw.includes('study-os-shell-v111'));
  assert.ok(sw.includes('study-os-mark.svg?v=111'));
  assert.ok(sw.includes('app-icon-v108.svg?v=111'));
});
