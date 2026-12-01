'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
test('v134 keeps the global header mounted outside the workspace and routes Management directly',()=>{
 const css=read('study-os-polish-v134.css'),js=read('dashboard-v106.js');
 assert.match(css,/\.v134-global-topbar\s*\{[^}]*position:fixed/s);
 assert.match(js,/top\.classList\.add\("v134-global-topbar"\)/);
 assert.match(js,/management\.addEventListener\("click",\(\)=>go\("admin"\)\)/);
 assert.match(js,/class="v106-rail-foot"/);
 assert.match(js,/id === "admin"/);
});
test('v131 removes the broken floating Sections launcher',()=>{
 const html=read('index.html'),sw=read('sw.js');
 assert.ok(!html.includes('study-os-mobile-v130.js?v=130'));
 assert.ok(!sw.includes('study-os-mobile-v130.js?v=130'));
});
test('v131 preserves the improved Today plan and daily inspiration',()=>{
 const css=read('study-os-polish-v131.css'),js=read('dashboard-v106.js');
 assert.match(css,/\.v106-today\{min-height:350px/);
 assert.match(js,/const dailyQuote = \(\) =>/);
 assert.match(js,/quote\[fa\(\)\?0:1\]/);
 assert.match(js,/v130-quote-author/);
});
test('v131 restores the complete answer-sheet toolbar',()=>{
 const html=read('index.html'),css=read('study-os-polish-v131.css');
 assert.match(html,/<div class="v130-answer-actions"><button class="danger" id="clearAnswers"/);
 assert.match(html,/id="clearAnswers"/);
 assert.match(html,/id="showWrong"/);
 assert.match(css,/\.v130-answer-filters/);
});
test('v131 cache and registration versions are aligned',()=>{
 const sw=read('sw.js'),cloud=read('cloud-sync.js'),html=read('index.html');
 assert.match(sw,/study-os-shell-v135/);assert.ok(sw.includes("'./study-os-polish-v131.css?v=131'"));
 assert.ok(cloud.includes('sw.js?v=135'));assert.ok(html.includes('study-os-polish-v131.css?v=131'));
});
