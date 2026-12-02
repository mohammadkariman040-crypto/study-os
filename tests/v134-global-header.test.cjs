const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const dashboard=read('dashboard-v106.js');
const cloud=read('cloud-sync.js');
const media=read('ui-quality-v4.js');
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
 assert.match(dashboard,/Management is still initializing/);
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
 assert.ok(html.includes('dashboard-v106.js?v=140'));
 assert.ok(html.includes('cloud-sync.js?v=140'));
 assert.ok(sw.includes('study-os-shell-v140'));
 assert.ok(sw.includes('cloud-sync.js?v=140'));
 assert.ok(sw.includes('study-os-polish-v137.css?v=137'));
 assert.ok(sw.includes('dashboard-v106.js?v=140'));
 assert.ok(cloud.includes('sw.js?v=140'));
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
 assert.ok(sw.includes('study-os-shell-v140'));
 assert.ok(sw.includes('study-os-navigation-v138.js?v=138'));
 assert.ok(sw.includes('study-os-navigation-v138.css?v=138'));
 assert.ok(sw.includes('dashboard-v106.js?v=140'));
 assert.ok(cloud.includes('sw.js?v=140'));
});


test('v140 restores Music to the end of the navigation rail and keeps Cloud and Management in the header',()=>{
 assert.match(dashboard,/\{id:"music",icon:"♫",fa:"موسیقی",en:"Music",group:"tools"\}/);
 assert.doesNotMatch(dashboard,/const music=mount\("v139Music"/);
 assert.match(media,/nav\\.insertBefore\\(musicButton,\\s*railBottom\\s*\\|\\|\\s*null\\)/);
 assert.doesNotMatch(media,/focusSlot\.appendChild\(musicButton\)/);
 assert.doesNotMatch(media,/classList\.add\('ui-more-music'\)/);
 assert.match(dashboard,/cloud\.onclick=\(\)=>go\("cloud"\)/);
 assert.match(dashboard,/management\.onclick=\(\)=>go\("admin"\)/);
 assert.match(dashboard,/cloudAPI\?\.openCloudPanel/);
 assert.match(cloud,/if \(!byId\('sosCloudPanel'\)\)[\s\S]*?buildUI\(\)/);
 assert.match(cloud,/var workspace = ensureCloudWorkspace\(\)/);
 assert.match(cloud,/workspace\.hidden = false/);
 assert.match(cloud,/var management = byId\('sosManagementWorkspace'\)/);
 assert.match(cloud,/#sosCloudWorkspace\{[\s\S]*?z-index:1009000/);
 assert.match(cloud,/sw\.js\?v=140/);
 assert.match(sw,/study-os-shell-v140/);
});
