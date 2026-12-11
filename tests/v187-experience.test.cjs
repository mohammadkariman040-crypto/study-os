'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');

test('v187 visual layer is linked after the existing shell and versioned for the PWA cache',()=>{
 const html=read('index.html'),sw=read('sw.js');
 const shell=html.indexOf('study-os-native-shell-v184.css?v=184');
 const experience=html.indexOf('study-os-experience-v187.css?v=187');
 assert.ok(shell>=0 && experience>shell);
 assert.match(html,/home-dashboard-v170\.js\?v=187/);
 assert.match(sw,/const ACTIVE_CACHE = 'study-os-shell-v187'/);
 for(const asset of ['./study-os-experience-v187.css?v=187','./assets-v187/study-orbit.svg?v=187','./assets-v187/focus-soundscape.svg?v=187','./home-dashboard-v170.js?v=187'])assert.ok(sw.includes(asset),asset);
});

test('v187 artwork files are real lightweight SVG assets, not flattened UI screenshots',()=>{
 for(const file of ['assets-v187/study-orbit.svg','assets-v187/focus-soundscape.svg']){
  const svg=read(file);
  assert.match(svg,/<svg[^>]+viewBox=/);
  assert.match(svg,/<(path|circle|ellipse|rect)\b/);
  assert.doesNotMatch(svg,/<(script|foreignObject|image)\b/i);
  assert.ok(svg.length<12000);
 }
});

test('daily quote has an accessible copy action with a user-visible success and error announcement',()=>{
 const js=read('home-dashboard-v170.js'),css=read('study-os-experience-v187.css');
 assert.match(js,/data-v170-copy-quote/);
 assert.match(js,/navigator\.clipboard\.writeText\(quote\)/);
 assert.match(js,/جملهٔ امروز کپی شد/);
 assert.match(js,/Copy today's note/);
 assert.match(css,/\.v170-quote-copy/);
});

test('music keeps explicit user-initiated playback and the embedded player remains responsive',()=>{
 const music=read('music-module-v174.js'),css=read('study-os-experience-v187.css');
 assert.match(music,/window\.StudyOSMediaV93/);
 assert.match(music,/api\.play\(playlist\.value, custom\.value\)/);
 assert.doesNotMatch(music,/autoplay/i);
 assert.match(css,/\.s174-player-frame iframe/);
 assert.match(css,/assets-v187\/focus-soundscape\.svg/);
});

test('Test Center and Management retain their existing service-owned workflows',()=>{
 const answer=read('answer-sheet-core-v146.js');
 const management=read('management-module-v174.js');
 const css=read('study-os-experience-v187.css');
 assert.match(answer,/pasokhBargDigitalV2/);
 assert.match(management,/StudyOSCloudV108\?\.openAdminConsole\?\.\(\)/);
 assert.match(css,/#answerWorkspace\.tc-v171-workspace/);
 assert.match(css,/#studyOS \.s174-page\[data-service="management"\]/);
});
