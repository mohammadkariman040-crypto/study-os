'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
test('v131 keeps the global header hidden, preserves the original rail, and does not relocate Management',()=>{
 const css=read('study-os-polish-v130.css'),js=read('dashboard-v106.js');
 assert.match(css,/#studyOS>\.os-topbar/);assert.match(css,/display:none!important/);
 assert.doesNotMatch(js,/v130-management-link/);assert.match(js,/revealMoreThen\(\(\) => window\.StudyOSCloudV108\?\.openAdminConsole\?\.\(\)\)/);assert.match(js,/class="v106-rail-foot"/);
 assert.match(js,/id === "admin"/);
});
test('v131 removes the broken floating Sections launcher',()=>{
 const html=read('index.html'),mobile=read('study-os-mobile-v130.js'),sw=read('sw.js');
 assert.ok(!html.includes('study-os-mobile-v130.js?v=130'));
 assert.ok(!sw.includes('study-os-mobile-v130.js?v=130'));
});
test('v130 enlarges Today plan and rotates a bilingual daily inspiration',()=>{
 const css=read('study-os-polish-v130.css'),js=read('dashboard-v106.js');
 assert.match(css,/\.v106-today\{min-height:350px/);
 assert.match(js,/const dailyQuote = \(\) =>/);
 assert.match(js,/quote\[fa\(\)\?0:1\]/);
 assert.match(js,/v130-quote-author/);
});
test('v131 restores the complete answer-sheet toolbar',()=>{
 const html=read('index.html'),css=read('study-os-polish-v130.css');
 assert.match(html,/<div class="v130-answer-actions"><button class="danger" id="clearAnswers"/);
 assert.match(html,/id="clearAnswers"/);
 assert.match(html,/id="showWrong"/);
 assert.match(css,/\.v130-answer-filters/);
});
test('v131 cache and registration versions are aligned',()=>{
 const sw=read('sw.js'),cloud=read('cloud-sync.js'),html=read('index.html');
 assert.match(sw,/study-os-shell-v130/);assert.ok(sw.includes("'./study-os-polish-v130.css?v=130'"));
 assert.ok(cloud.includes('sw.js?v=130'));assert.ok(html.includes('study-os-polish-v130.css?v=130'));
});
