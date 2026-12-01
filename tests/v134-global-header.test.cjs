const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const dashboard=read('dashboard-v106.js');
const cloud=read('cloud-sync.js');
const html=read('index.html');
const css=read('study-os-polish-v135.css');
const sw=read('sw.js');

test('v135 keeps the main Study OS header mounted globally across workspace and test routes',()=>{
 assert.match(dashboard,/top\.classList\.add\("v135-global-topbar"\)/);
 assert.match(dashboard,/document\.body\.insertBefore\(top,document\.body\.firstChild\)/);
 assert.match(css,/\.v135-global-topbar\s*\{[^}]*position:fixed/s);
 assert.match(css,/z-index:100600/);
 assert.match(css,/#studyOS \.scontent\s*\{[^}]*padding-top:var\(--v135-global-offset\)/s);
 assert.match(css,/body:not\(\.study-os-active-v63\)>main\s*\{[^}]*margin-top:var\(--v135-global-offset\)/s);
});

test('v135 cloud and management actions open their own panels instead of toggling a hidden floating button',()=>{
 assert.match(dashboard,/cloud\.addEventListener\("click",\(\)=>go\("cloud"\)\)/);
 assert.match(dashboard,/management\.addEventListener\("click",\(\)=>go\("admin"\)\)/);
 assert.match(dashboard,/typeof cloudAPI\?\.openCloudPanel === "function"/);
 assert.match(dashboard,/typeof cloudAPI\?\.openAdminConsole === "function"/);
 assert.match(dashboard,/Management is still initializing/);
 assert.match(cloud,/openCloudPanel:\s*function\s*\(\)/);
 assert.match(cloud,/openAdminConsole:\s*function\s*\(\)/);
 assert.match(cloud,/if \(adminPanel\) adminPanel\.hidden = false/);
});

test('v135 mobile answer fullscreen removes the extra title strip while retaining answer controls',()=>{
 assert.match(css,/#answerWorkspace\.answer-fullscreen \.answer-fullscreen-topbar-v75\{display:contents!important;\}/);
 assert.match(css,/#answerWorkspace\.answer-fullscreen \.answer-workspace-head\{display:none!important;\}/);
 assert.match(css,/#answerWorkspace\.answer-fullscreen #answerToolbar\{[^}]*top:0!important/s);
 assert.match(css,/#answerWorkspace\.answer-fullscreen\{[^}]*top:var\(--v135-global-offset\)/s);
});

test('v135 polishes the mobile exam drawer and moves desktop content inward from the clipped left edge',()=>{
 assert.match(css,/html\.sos-device-phone #showSidebar:not\(\.hidden\)\{[^}]*border-radius:15px/s);
 assert.match(css,/html\.sos-device-phone #showSidebar:not\(\.hidden\)::before/);
 assert.match(css,/@media\(min-width:901px\)[\s\S]*padding-left:clamp\(34px,3vw,50px\)/);
});

test('v135 loads and precaches the current global header assets without changing study storage keys',()=>{
 assert.ok(html.includes('study-os-polish-v135.css?v=134'));
 assert.ok(html.includes('dashboard-v106.js?v=134'));
 assert.ok(html.includes('cloud-sync.js?v=135'));
 assert.ok(sw.includes('study-os-shell-v135'));
 assert.ok(sw.includes('cloud-sync.js?v=135'));
 assert.ok(sw.includes('study-os-polish-v135.css?v=134'));
 assert.ok(sw.includes('dashboard-v106.js?v=134'));
 assert.ok(cloud.includes('sw.js?v=134'));
 assert.ok(dashboard.includes('pasokhBargStudyOS_v2'));
 assert.ok(dashboard.includes('pasokhBargDigitalV2'));
});
