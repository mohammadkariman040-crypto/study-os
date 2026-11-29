const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');

test('v112 restores Settings and removes only the first-left topbar rail toggle',()=>{
 const js=read('dashboard-v106.js'),css=read('dashboard-v106.css');
 assert.match(js,/profile\.id="v106Profile"/);
 assert.match(js,/profile\.addEventListener\("click",\(\)=>go\("settings"\)\)/);
 assert.doesNotMatch(js,/v109NavToggle|setMainRailHidden|MAIN_RAIL_PREF_KEY/);
 assert.doesNotMatch(css,/v106-rail\.v109-retracted|body\.v109-main-rail-hidden/);
 assert.match(css,/#sClose/);
});

test('v112 right test drawer is hidden/revealed without a collapse mode',()=>{
 const html=read('index.html'),css=read('dashboard-v106.css');
 assert.doesNotMatch(html,/collapseSidebar|setSidebarCollapsed|sidebar-collapsed/);
 assert.match(html,/function setSidebarHidden\(hidden\)/);
 assert.match(html,/sidebarPanel\.addEventListener\('pointerenter',revealSidebarV111\)/);
 assert.match(html,/sidebarPanel\.addEventListener\('focusin',revealSidebarV111\)/);
 assert.match(html,/setSidebarHidden\(true\)/);
 assert.match(css,/main\.sidebar-hidden/);
 assert.match(css,/#showSidebar:not\(\.hidden\)/);
 assert.doesNotMatch(css,/#collapseSidebar/);
 assert.doesNotMatch(css,/automatic hover\/focus drawer/);
});

test('v112 uses the exact transparent user emblem on website and installed app',()=>{
 const html=read('index.html'),css=read('dashboard-v106.css'),js=read('dashboard-v106.js'),sw=read('sw.js');
 const manifest=JSON.parse(read('manifest.webmanifest'));
 const png=fs.readFileSync(path.join(ROOT,'study-os-symbol-v112.png'));
 assert.deepEqual(Array.from(png.subarray(0,8)),[137,80,78,71,13,10,26,10]);
 assert.equal(png.readUInt32BE(16),384);
 assert.equal(png.readUInt32BE(20),384);
 for(const source of [html,css,js,sw])assert.match(source,/study-os-symbol-v112\.png\?v=112/);
 assert.ok(manifest.icons.some(icon=>icon.src==='study-os-symbol-v112.png?v=112'&&icon.sizes==='384x384'));
 assert.deepEqual([...new Set(manifest.icons.map(icon=>icon.src))],['study-os-symbol-v112.png?v=112']);
});

test('v112 dashboard scripts and service-worker registration share a cache generation',()=>{
 const html=read('index.html'),sw=read('sw.js'),cloud=read('cloud-sync.js');
 for(const source of [html,sw]){
  assert.match(source,/manifest\.webmanifest\?v=112/);
  assert.match(source,/dashboard-v106\.css\?v=112/);
  assert.match(source,/dashboard-v106\.js\?v=112/);
  assert.match(source,/cloud-sync\.js\?v=112/);
 }
 assert.match(sw,/study-os-shell-v112/);
 assert.match(cloud,/sw\.js\?v=112/);
});
