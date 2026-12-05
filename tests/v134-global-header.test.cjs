const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const dashboard=read('dashboard-v106.js');
const cloud=read('cloud-sync.js');
const media=read('ui-quality-v4.js');
const html=read('index.html');
const css=read('study-os-polish-v134.css')+'\n'+read('study-os-polish-v136.css')+'\n'+read('study-os-polish-v137.css');
const sw=read('sw.js');

test('v137 keeps the main Study OS header mounted globally across workspace and test routes',()=>{
 assert.match(dashboard,/top\.classList\.add\("v134-global-topbar"\)/);
 assert.match(dashboard,/document\.body\.insertBefore\(top,document\.body\.firstChild\)/);
 assert.match(css,/\.v134-global-topbar\s*\{[^}]*position:fixed/s);
 assert.match(css,/z-index:100600/);
 assert.match(css,/#studyOS \.scontent\s*\{[^}]*padding-top:var\(--v134-global-offset\)/s);
 assert.match(css,/body:not\(\.study-os-active-v63\)>main\s*\{[^}]*margin-top:var\(--v134-global-offset\)/s);
});

test('v137 cloud and management actions open their own panels instead of toggling a hidden floating button',()=>{
 assert.match(dashboard,/cloud\.onclick=\(\)=>go\("cloud"\)/);
 assert.match(dashboard,/management\.onclick=\(\)=>go\("admin"\)/);
 assert.match(dashboard,/typeof cloudAPI\?\.openCloudPanel === "function"/);
 assert.match(dashboard,/typeof cloudAPI\?\.openAdminConsole === "function"/);
 assert.match(dashboard,/Management is unavailable; check Cloud Space/);
 assert.match(cloud,/openCloudPanel:\s*function\s*\(\)/);
 assert.match(cloud,/openAdminConsole:\s*function\s*\(\)/);
 assert.match(cloud,/if \(adminPanel\) adminPanel\.hidden = false/);
});

test('v137 mobile answer fullscreen removes the extra title strip while retaining answer controls',()=>{
 assert.match(css,/#answerWorkspace\.answer-fullscreen \.answer-fullscreen-topbar-v75\{display:contents!important;\}/);
 assert.match(css,/#answerWorkspace\.answer-fullscreen \.answer-workspace-head\{display:none!important;\}/);
 assert.match(css,/#answerWorkspace\.answer-fullscreen #answerToolbar\{[^}]*top:0!important/s);
 assert.match(css,/#answerWorkspace\.answer-fullscreen\{[^}]*top:var\(--v134-global-offset\)/s);
});

test('v137 polishes the mobile exam drawer and moves desktop content inward from the clipped left edge',()=>{
 assert.match(css,/html\.sos-device-phone #showSidebar:not\(\.hidden\)\{[^}]*border-radius:15px/s);
 assert.match(css,/html\.sos-device-phone #showSidebar:not\(\.hidden\)::before/);
 assert.match(css,/@media\(min-width:901px\)[\s\S]*padding-left:clamp\(34px,3vw,50px\)/);
});

test('v137 loads and precaches the current global header assets without changing study storage keys',()=>{
 assert.ok(html.includes('study-os-polish-v137.css?v=137'));
 assert.ok(html.includes('dashboard-v106.js?v=178'));
 assert.ok(html.includes('cloud-sync.js?v=142'));
 assert.ok(sw.includes('study-os-shell-v143'));
 assert.ok(sw.includes('cloud-sync.js?v=142'));
 assert.ok(sw.includes('study-os-polish-v137.css?v=137'));
 assert.ok(sw.includes('dashboard-v106.js?v=178'));
 assert.ok(cloud.includes('sw.js?v=143'));
 assert.ok(dashboard.includes('pasokhBargStudyOS_v2'));
 assert.ok(dashboard.includes('pasokhBargDigitalV2'));
});


test('v137 keeps both cloud and management buttons visible and interactive on mobile',()=>{
 assert.match(css,/body \.v134-global-topbar #v133Management\s*\{[^}]*display:inline-flex!important/s);
 assert.match(dashboard,/management\.onclick=\(\)=>go\("admin"\)/);
 assert.match(dashboard,/cloud\.onclick=\(\)=>go\("cloud"\)/);
 assert.match(dashboard,/const mount=\(id,make\)=>/);
});


test('v137 captures cloud and management clicks globally and keeps both controls visible',()=>{
 assert.match(dashboard,/event\.target\?\.closest\?\.\("#v133Cloud, #v133Management"\)/);
 assert.match(dashboard,/go\(button\.id==="v133Cloud"\?"cloud":"admin"\)/);
 assert.match(css,/\.v134-global-topbar #v133Management\{display:inline-flex!important/);
});


test('v138 exposes separately named Cloud and Management workspaces without changing protected admin actions',()=>{
 const dashboard=read('dashboard-v106.js');
 const html=read('index.html');
 const cloud=read('cloud-sync.js');
 const navigation=read('study-os-navigation-v138.js');
 const navigationCss=read('study-os-navigation-v138.css');
 const sw=read('sw.js');
 assert.match(dashboard,/v138-action-label/);
 assert.match(dashboard,/tr\("فضای ابری","Cloud"\)/);
 assert.match(dashboard,/tr\("مدیریت","Management"\)/);
 assert.ok(html.includes('study-os-navigation-v138.js?v=138'));
 assert.ok(html.includes('study-os-navigation-v138.css?v=138'));
 assert.match(navigation,/openAdminConsole\s*=\s*function/);
 assert.match(navigation,/sosCloudAdminPanel/);
 assert.match(navigation,/v138ManagementAdminMount/);
 assert.match(navigation,/api\.openCloudPanel\(\)/);
 assert.match(cloud,/if \(adminPanel\) adminPanel\.hidden = false/);
 assert.match(navigationCss,/v138-management-shell/);
 assert.match(navigationCss,/v138-action-label/);
 assert.ok(sw.includes('study-os-shell-v143'));
 assert.ok(sw.includes('study-os-navigation-v138.js?v=138'));
 assert.ok(sw.includes('study-os-navigation-v138.css?v=138'));
 assert.ok(sw.includes('dashboard-v106.js?v=178'));
 assert.ok(cloud.includes('sw.js?v=143'));
});




test('v141 presents Cloud and Management as dashboard modules and Music in Quick Access',()=>{
 const navigation=read('study-os-navigation-v141.css');
 assert.match(dashboard,/\["cloud","assets-v106\/tile-cloud\.svg"/);
 assert.match(dashboard,/\["admin","assets-v106\/tile-admin\.svg"/);
 assert.match(dashboard,/data-v106-route="music" class="v141-music-access"/);
 assert.doesNotMatch(dashboard,/cloud\.remove\(\)|management\.remove\(\)/);
 assert.match(dashboard,/cloud\.onclick=\(\)=>go\(\"cloud\"\)/);
 assert.match(dashboard,/management\.onclick=\(\)=>go\(\"admin\"\)/);
 assert.match(read('study-os-polish-v137.css'),/body \.v134-global-topbar #v133Cloud,[\s\S]*?display:inline-flex!important/);
 assert.match(navigation,/#studyOS \.v106-rail[\s\S]*?display:none!important/);
 assert.match(navigation,/#studyOS #sTabs[\s\S]*?display:none!important/);
 assert.match(navigation,/#v133Cloud[\s\S]*?display:none!important/);
 assert.match(navigation,/#studyOS \.scontent[\s\S]*?padding:16px/);
 assert.ok(html.includes('study-os-navigation-v141.css?v=141'));
 assert.ok(sw.includes("'./study-os-navigation-v141.css?v=141'"));
 assert.match(sw,/study-os-shell-v143/);
});

test('v141 Cloud opener reveals both the workspace and the moved panel',()=>{
 assert.match(cloud,/var workspace = ensureCloudWorkspace\(\)/);
 assert.match(cloud,/var mount = byId\('sosCloudWorkspaceMount'\)/);
 assert.match(cloud,/workspace\.hidden = false/);
 assert.match(cloud,/panel\.hidden = false/);
 assert.match(cloud,/workspace\.style\.removeProperty\('display'\)/);
 assert.match(cloud,/panel\.style\.removeProperty\('display'\)/);
 assert.match(cloud,/sw\.js\?v=143/);
});

test('v142 Management opens the shared visible Cloud workspace before checking admin permissions',()=>{
 assert.match(cloud,/openAdminConsole: function \(\) \{[\s\S]*?api\.openCloudPanel\(\)/);
 assert.match(cloud,/state\.adminTab = 'accounts'/);
 assert.match(cloud,/sosCloudAdminPanel/);
});
