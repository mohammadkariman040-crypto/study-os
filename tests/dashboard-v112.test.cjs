const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');

test('v112 restores Settings and removes only the leftmost main-navigation toggle',()=>{
 const js=read('dashboard-v106.js'),css=read('dashboard-v106.css'),html=read('index.html');
 assert.match(js,/profile\.id="v106Profile"/);
 assert.match(js,/profile\.addEventListener\("click",\(\)=>go\("settings"\)\)/);
 assert.doesNotMatch(js,/v109NavToggle|setMainRailHidden|MAIN_RAIL_PREF_KEY/);
 assert.doesNotMatch(css,/\.v106-rail\.v109-retracted|body\.v109-main-rail-hidden/);
 assert.doesNotMatch(html,/id="sClose"/);
});

test('v112 test-library drawer has no collapse control or collapsed state',()=>{
 const html=read('index.html'),css=read('dashboard-v106.css');
 assert.doesNotMatch(html,/collapseSidebar|setSidebarCollapsed|sidebar-collapsed/);
 assert.match(html,/function setSidebarHidden\(hidden\)/);
 assert.match(html,/sidebarPanel\.addEventListener\('pointerenter',revealSidebarV111\)/);
 assert.match(html,/sidebarPanel\.addEventListener\('focusin',revealSidebarV111\)/);
 assert.match(html,/setSidebarHidden\(true\)/);
 assert.match(css,/main\.sidebar-hidden/);
 assert.match(css,/#showSidebar:not\(\.hidden\)/);
 assert.doesNotMatch(css,/#collapseSidebar|automatic hover\/focus drawer/);
});

test('v112 uses the exact supplied four-colour transparent symbol across app surfaces',()=>{
 const html=read('index.html'),css=read('dashboard-v106.css'),js=read('dashboard-v106.js'),sw=read('sw.js');
 const manifest=JSON.parse(read('manifest.webmanifest'));
 const png=fs.readFileSync(path.join(ROOT,'study-os-symbol-v112.png'));
 assert.deepEqual(Array.from(png.subarray(0,8)),[137,80,78,71,13,10,26,10]);
 assert.equal(png.readUInt32BE(16),384);
 for(const source of [html,css,js,sw])assert.match(source,/study-os-symbol-v112\.png\?v=112/);
 assert.ok(manifest.icons.some(icon=>icon.src==='study-os-symbol-v112.png?v=112'&&icon.sizes==='384x384'));
 assert.match(sw,/study-os-shell-v112/);
});

test('v112 dashboard, cloud script and Service Worker use a matching cache version',()=>{
 const html=read('index.html'),sw=read('sw.js'),cloud=read('cloud-sync.js');
 for(const source of [html,sw]){
  assert.match(source,/manifest\.webmanifest\?v=112/);
  assert.match(source,/dashboard-v106\.css\?v=112/);
  assert.match(source,/dashboard-v106\.js\?v=112/);
  assert.match(source,/cloud-sync\.js\?v=112/);
 }
 assert.match(cloud,/sw\.js\?v=112/);
});

test('v112 preserves the automatic topbar hide and reveal behavior',()=>{
 const html=read('index.html'),css=read('dashboard-v106.css');
 assert.ok(html.includes('study-os-v68-topbar-auto-hide'));
 assert.ok(html.includes('osTopbarPeekV65'));
 assert.ok(css.includes('#studyOS.os-topbar-auto-v68.os-topbar-hidden-v68 .os-topbar'));
});
