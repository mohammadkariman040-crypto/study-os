'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
test('v134 restores Management as a desktop header action',()=>{
 const js=read('dashboard-v106.js');
 assert.match(js,/id:"admin",icon:"⌘",fa:"مدیریت",en:"Management",group:"tools"/);
 assert.match(js,/id="v133Management"/);
 assert.match(js,/id === "admin"[\s\S]*?typeof cloudAPI\?\.openAdminConsole === "function"/);
 assert.doesNotMatch(js,/v130-management-link/);
});
test('v134 restores the main header and removes the desktop right rail',()=>{
 const css=read('study-os-polish-v134.css'),legacy=read('study-os-polish-v133.css');
 assert.match(css,/\.v134-global-topbar\s*\{[^}]*position:fixed/s);
 assert.match(css,/display:flex!important/);
 assert.match(legacy,/body\.study-os-active-v63 \.v106-rail/);
 assert.match(legacy,/display:none!important/);
});
test('v134 removes the test header and lighting while preserving the answer toolbar',()=>{
 const html=read('index.html');
 assert.ok(!html.includes('study-os-mobile-v130.js?v=130'));
 assert.match(html,/<div class="v130-answer-actions"><button class="danger" id="clearAnswers"/);
 const css=read('study-os-polish-v133.css');
 assert.match(css,/\.answer-app-header-v63/);
 assert.match(css,/rgb-test-surface-v63::before/);
 assert.match(html,/id="showWrong"/);
});
test('v134 restores cloud access and rotates the offline shell without changing study schemas',()=>{
 const sw=read('sw.js'),cloud=read('cloud-sync.js'),js=read('dashboard-v106.js');
 assert.match(sw,/study-os-shell-v143/);
 assert.ok(sw.includes("'./dashboard-v106.js?v=178'"));
 assert.ok(cloud.includes('sw.js?v=143'));
 assert.match(js,/id="v133Cloud"/);
 assert.match(js,/pasokhBargStudyOS_v2/);
 assert.match(js,/pasokhBargDigitalV2/);
});


test('v141 keeps Management in the dashboard module grid instead of the global header',()=>{
 const js=read('dashboard-v106.js');
 const css=read('study-os-navigation-v141.css');
 assert.match(js,/\["admin","assets-v106\/tile-admin\.svg"/);
 assert.doesNotMatch(js,/management\.remove\(\)/);
 assert.match(js,/management\.onclick=\(\)=>go\(\"admin\"\)/);
 assert.match(read('study-os-polish-v137.css'),/body \.v134-global-topbar #v133Management\{[\s\S]*?display:inline-flex!important/);
});
