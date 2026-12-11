'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

test('v188 Fieldnote visual system loads last and is available offline',()=>{
 const html=read('index.html'),sw=read('sw.js');
 const prev=html.indexOf('study-os-experience-v187.css?v=187');
 const next=html.indexOf('study-os-fieldnote-v188.css?v=188');
 assert.ok(prev>=0 && next>prev);
 assert.match(html,/preload[^>]+study-os-fieldnote-v188\.css\?v=188/);
 assert.match(sw,/const ACTIVE_CACHE = 'study-os-shell-v188'/);
 assert.ok(sw.includes("'./study-os-fieldnote-v188.css?v=188'"));
});
test('desktop shell becomes a paper-and-ink workspace with a dedicated sidebar',()=>{
 const css=read('study-os-fieldnote-v188.css');
 assert.match(css,/--field-bg:#efefe6/);
 assert.match(css,/--field-green:#d9f36b/);
 assert.match(css,/\.v106-rail\{[\s\S]*?position:fixed!important[\s\S]*?width:238px!important/);
 assert.match(css,/#studyOS #studyOSMainNavigationV169[^\n]*display:none!important/);
 assert.match(css,/margin:0 258px 0 0!important/);
 assert.doesNotMatch(css,/backdrop-filter:blur\(20px\)|radial-gradient\(ellipse at 38%/);
});
test('mobile retains the bottom native navigation with safe-area spacing and More sheet',()=>{
 const css=read('study-os-fieldnote-v188.css');
 assert.match(css,/#studyOSMainNavigationV169\.v182-mobile-layout/);
 assert.match(css,/bottom:calc\(10px \+ env\(safe-area-inset-bottom,0px\)\)/);
 assert.match(css,/\.v182-more-panel:not\(\[hidden\]\)/);
 assert.match(css,/@media\(max-width:900px\)/);
});
test('home, service modules and Test Center receive the new component language',()=>{
 const css=read('study-os-fieldnote-v188.css');
 for(const selector of ['.v170-focus-panel','.v170-stat-card','.v170-surface-panel','.s174-hero','.s174-panel','[data-service="music"]','.s174-page[data-service="management"]','#answerWorkspace.tc-v171-workspace','#sosCloudWorkspace'])assert.ok(css.includes(selector),selector);
 assert.match(css,/background:#193329!important/);
 assert.match(css,/border-radius:10px!important/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test('learning data, authentication and explicit music playback remain intact',()=>{
 const app=read('study-os-app-shell-v161.js');
 const answer=read('answer-sheet-core-v146.js');
 const cloud=read('cloud-sync.js');
 const music=read('music-module-v174.js');
 assert.match(app,/navigate\(/);
 assert.match(answer,/pasokhBargDigitalV2/);
 assert.match(cloud,/function signup\(\)/);
 assert.match(cloud,/function startSync\(fromLogin\)/);
 assert.match(music,/api\.play\(playlist\.value, custom\.value\)/);
 assert.doesNotMatch(music,/autoplay/i);
});
