const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const html = read('index.html');
const dashboard = read('dashboard-v106.js');
const uiRedesign = read('ui-redesign-v1.js');
const css = read('dashboard-v106.css');
const sw = read('sw.js');
const cloud = read('cloud-sync.js');
const manifest = JSON.parse(read('manifest.webmanifest'));
const mark = read('study-os-mark.svg');
const appIcon = read('app-icon-v108.svg');
const favicon = read('favicon-v108.svg');

test('v111 shows the current Study OS workspace on first paint instead of flashing the old answer-sheet shell', () => {
  assert.ok(html.includes('study-os-booting-v111'));
  assert.ok(html.includes('html.study-os-booting-v111 body > header.answer-app-header-v63'));
  assert.ok(html.includes('html.study-os-booting-v111 body > main'));
  assert.ok(html.includes("classList.remove('study-os-booting-v111')"));
  assert.ok(dashboard.includes('requestAnimationFrame(start)'));
  assert.ok(!dashboard.includes('setTimeout(start,120)'));
});

test('v111 removes both topbar shortcuts without breaking the Test Center exit bridge', () => {
  assert.ok(!html.includes('id="sClose"'));
  assert.ok(html.includes('window.closeStudyOSV63=leaveStudyOSV63'));
  assert.ok(dashboard.includes('window.closeStudyOSV63?.()'));
  assert.ok(!dashboard.includes('v106Profile'));
  assert.ok(!uiRedesign.includes('uiSettingsGearStudy'));
  assert.ok(css.includes('#studyOS .os-top-actions #uiSettingsGearStudy'));
  assert.ok(css.includes('display:none!important'));
  assert.ok(dashboard.includes('id:"settings",icon:"⚙"'));
});

test('v111 restores the original auto-hiding topbar controller and its reveal handle', () => {
  assert.ok(html.includes('study-os-v68-topbar-auto-hide'));
  assert.ok(html.includes('osTopbarPeekV65'));
  assert.ok(html.includes('os-topbar-hidden-v65'));
  assert.ok(html.includes('os-topbar-hidden-v68'));
  assert.ok(css.includes('#studyOS.os-topbar-auto-v68.os-topbar-hidden-v68 .os-topbar'));
  assert.ok(css.includes('#studyNavPortalV67 #osTopbarPeekV65 {display:grid!important'));
});

test('v111 test-library drawer starts hidden and reveals on edge hover, focus, or touch', () => {
  assert.ok(html.includes('setSidebarCollapsed(true)'));
  assert.ok(html.includes("sidebarPanel.addEventListener('pointerenter',revealSidebarV111)"));
  assert.ok(html.includes("showSidebar.addEventListener('pointerenter',revealSidebarV111)"));
  assert.ok(html.includes("showSidebar.addEventListener('focus',revealSidebarV111)"));
  assert.ok(html.includes("document.addEventListener('pointerdown'"));
  assert.ok(css.includes('#showSidebar:not(.hidden)'));
  assert.ok(css.includes('position:fixed!important'));
});

test('v111 removes north-east arrows from live site content', () => {
  assert.ok(!html.includes('↗'));
  assert.ok(!dashboard.includes('↗'));
});

test('v111 restores the four-colour open-book/orbit identity across website and installed-app icons', () => {
  for (const term of ['pageBlue','pageViolet','id="orbit"','id="teal"','id="gold"','M256 370C201 333','M256 30L273 89']) {
    assert.ok(mark.includes(term), 'Missing mark feature: ' + term);
  }
  assert.ok(appIcon.includes('M256 370C201 333'));
  assert.ok(favicon.includes('M256 370C201 333'));
  assert.ok(html.includes('study-os-mark.svg?v=111'));
  assert.ok(html.includes('favicon-v108.svg?v=111'));
  assert.ok(manifest.icons.some(icon => icon.src === 'app-icon-v108.svg?v=111'));
  assert.ok(html.includes('apple-touch-icon.png?v=111'));
  assert.ok(manifest.icons.some(icon => icon.src === 'app-icon-v108.svg?v=111'));
  assert.ok(manifest.icons.some(icon => icon.src === 'favicon-v108.svg?v=111'));
  assert.ok(sw.includes('study-os-shell-v111'));
  assert.ok(sw.includes('study-os-mark.svg?v=111'));
  assert.ok(sw.includes('app-icon-v108.svg?v=111'));
  assert.ok(sw.includes('apple-touch-icon.png?v=111'));
});

test('v111 cache-busts the changed cloud and service-worker client code', () => {
  assert.ok(html.includes('cloud-sync.js?v=111'));
  assert.ok(sw.includes('cloud-sync.js?v=111'));
  assert.ok(cloud.includes("register('./sw.js?v=111'"));
});
