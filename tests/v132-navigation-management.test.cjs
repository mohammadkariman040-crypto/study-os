'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
test('v132 restores Management as a normal primary-rail destination',()=>{
 const js=read('dashboard-v106.js');
 assert.match(js,/id:"admin",icon:"⌘",fa:"مدیریت",en:"Management",group:"tools"/);
 assert.match(js,/id === "admin"[\s\S]*?revealMoreThen\(\(\) => window\.StudyOSCloudV108\?\.openAdminConsole\?\.\(\)\)/);
 assert.doesNotMatch(js,/v130-management-link/);
});
test('v132 keeps the desktop rail open and readable without restoring the global header',()=>{
 const css=read('study-os-polish-v131.css');
 assert.match(css,/body\.study-os-active-v63 \.v106-rail/);
 assert.match(css,/transform: translate3d\(0,0,0\) !important/);
 assert.match(css,/#studyOS>\.os-topbar/);
 assert.match(css,/display:none!important/);
});
test('v132 keeps the floating launcher removed and the full test toolbar visible',()=>{
 const html=read('index.html');
 assert.ok(!html.includes('study-os-mobile-v130.js?v=130'));
 assert.match(html,/<div class="v130-answer-actions"><button class="danger" id="clearAnswers"/);
 assert.match(html,/id="showWrong"/);
});
test('v132 preserves cloud sync and rotates the offline shell without changing study schemas',()=>{
 const sw=read('sw.js'),cloud=read('cloud-sync.js'),js=read('dashboard-v106.js');
 assert.match(sw,/study-os-shell-v132/);
 assert.ok(sw.includes("'./dashboard-v106.js?v=131'"));
 assert.ok(cloud.includes('sw.js?v=132'));
 assert.match(js,/pasokhBargStudyOS_v2/);
 assert.match(js,/pasokhBargDigitalV2/);
});
