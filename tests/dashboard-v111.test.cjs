const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const html=read('index.html');
const dashboard=read('dashboard-v106.js');
const css=read('dashboard-v106.css');
const sw=read('sw.js');
const cloud=read('cloud-sync.js');
const manifest=JSON.parse(read('manifest.webmanifest'));

test('v112 opens the current Study OS workspace on first paint without flashing the old answer-sheet shell',()=>{
 assert.ok(html.includes('study-os-booting-v112'));
 assert.ok(html.includes('html.study-os-booting-v112 body > header.answer-app-header-v63'));
 assert.ok(html.includes('html.study-os-booting-v112 body > main'));
 assert.ok(html.includes("classList.remove('study-os-booting-v112')"));
 assert.ok(dashboard.includes('requestAnimationFrame(start)'));
 assert.ok(!dashboard.includes('setTimeout(start,120)'));
});

test('v112 restores the Settings shortcut and removes only the first-left topbar control',()=>{
 assert.ok(dashboard.includes('const close=$("sClose")'));
 assert.match(css,/#studyOS \.os-top-actions #sClose\s*\{display:none!important;\}/);
 assert.ok(dashboard.includes('profile.id="v106Profile"'));
 assert.ok(dashboard.includes('profile.addEventListener("click",()=>go("settings"))'));
 assert.ok(!dashboard.includes('v109NavToggle'));
 assert.ok(!dashboard.includes('setMainRailHidden'));
 assert.ok(!dashboard.includes('MAIN_RAIL_PREF_KEY'));
 assert.ok(dashboard.includes('id:"settings",icon:"⚙"'));
});

test('v112 retains the original topbar auto-hide and accessible reveal tab',()=>{
 assert.ok(html.includes('study-os-v68-topbar-auto-hide'));
 assert.ok(html.includes('osTopbarPeekV65'));
 assert.ok(html.includes('os-topbar-hidden-v68'));
 assert.ok(html.includes('os-topbar-hidden-v65'));
 assert.ok(css.includes('#studyOS.os-topbar-auto-v68.os-topbar-hidden-v68 .os-topbar'));
 assert.ok(css.includes('#studyNavPortalV67 #osTopbarPeekV65'));
});

test('v112 test-library drawer is hide/show only, without a collapse state or button',()=>{
 assert.ok(!html.includes('id="collapseSidebar"'));
 assert.ok(!html.includes('collapseSidebar'));
 assert.ok(!html.includes('setSidebarCollapsed'));
 assert.ok(!html.includes('sidebar-collapsed'));
 assert.ok(html.includes('function setSidebarHidden(hidden)'));
 assert.ok(html.includes("sidebarPanel.addEventListener('pointerenter',revealSidebarV111)"));
 assert.ok(html.includes("sidebarPanel.addEventListener('focusin',revealSidebarV111)"));
 assert.ok(html.includes('setSidebarHidden(true)'));
 assert.ok(css.includes('main.sidebar-hidden'));
 assert.ok(css.includes('#showSidebar:not(.hidden)'));
 assert.ok(!css.includes('#collapseSidebar'));
 assert.ok(!css.includes('automatic hover/focus drawer'));
});

test('v112 removes northeast arrows from live site content',()=>{
 assert.ok(!html.includes('↗'));
 assert.ok(!dashboard.includes('↗'));
});

test('v113 uses the transparent SVG brand mark in the website and retains the exact raster installed-app icon',()=>{
 const png=fs.readFileSync(path.join(ROOT,'study-os-symbol-v112.png'));
 assert.deepEqual(Array.from(png.subarray(0,8)),[137,80,78,71,13,10,26,10]);
 assert.equal(png.readUInt32BE(16),384);
 assert.equal(png.readUInt32BE(20),384);
 for(const source of [html,dashboard,css,sw])assert.ok(source.includes('study-os-symbol-v112.png?v=112'));
 assert.deepEqual([...new Set(manifest.icons.map(icon=>icon.src))],['study-os-symbol-v112.png?v=112']);
 assert.ok(manifest.icons.every(icon=>icon.type==='image/png'&&icon.sizes==='384x384'));
 assert.ok(sw.includes('study-os-symbol-v112.png?v=112'));
});

test('v113 cache-busts the app shell and service-worker registration while preserving versioned dashboard bundles',()=>{
 for(const source of [html,sw]){
  assert.ok(source.includes('manifest.webmanifest?v=112'));
  assert.ok(source.includes('dashboard-v106.css?v=112'));
  assert.ok(source.includes('dashboard-v106.js?v=112'));
  assert.ok(source.includes('cloud-sync.js?v=112'));
 }
 assert.ok(sw.includes('study-os-shell-v113'));
 assert.ok(cloud.includes("register('./sw.js?v=113'"));
});
