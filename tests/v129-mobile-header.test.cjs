'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('study-os-mobile-v129.css','utf8'),sw=fs.readFileSync('sw.js','utf8'),cloud=fs.readFileSync('cloud-sync.js','utf8');
test('v131 keeps the global Study OS header hidden while preserving the v129 mobile layout',()=>{
 assert.ok(html.includes('study-os-mobile-v129.css?v=129'));
 assert.match(css,/@media\s*\(max-width:\s*900px\)/);
 assert.match(css,/#studyOS > \.os-topbar/);
 assert.match(css,/display:\s*none\s*!important/);
 assert.match(css,/env\(safe-area-inset-top/);
 assert.match(sw,/study-os-shell-v135/);
 assert.ok(sw.includes("'./study-os-mobile-v129.css?v=129'"));
 assert.ok(cloud.includes('sw.js?v=135'));
});
test('the stylesheet has no desktop rule hiding the header',()=>{
 assert.doesNotMatch(css,/@media\s*\(min-width:[^)]*\)[\s\S]*os-topbar[\s\S]*display:\s*none/);
});
