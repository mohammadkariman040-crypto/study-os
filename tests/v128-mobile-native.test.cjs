'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('study-os-refresh-v127.css','utf8'),sw=fs.readFileSync('sw.js','utf8'),cloud=fs.readFileSync('cloud-sync.js','utf8');
test('v131 removes the broken floating mobile Sections launcher',()=>{assert.ok(!html.includes('study-os-mobile-v130.js?v=130'));assert.ok(!sw.includes("'./study-os-mobile-v130.js?v=130'"));assert.match(sw,/study-os-shell-v135/);assert.ok(cloud.includes('sw.js?v=135'));});
test('phone navigation retains the native bottom tabs without the extra launcher',()=>{assert.match(css,/\.v106-rail,#studyOS #sTabs/);for(const s of ['#sTabs','.os-tabs','.study-tabs'])assert.ok(css.includes(s));assert.ok(!html.includes('study-os-mobile-v130.js?v=130'));});
test('mobile layout preserves safe areas, touch sizing and reduced motion',()=>{assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/safe-area-inset-bottom/);assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);});
test('desktop keeps its dedicated navigation rail',()=>{assert.match(css,/v106-rail/);});
