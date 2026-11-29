const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT,file),'utf8');

test('v106 dashboard and cloud sync are versioned in the v112 shell',()=>{
 const html=read('index.html'),sw=read('sw.js');
 for(const token of ['dashboard-v106.css?v=112','dashboard-v106.js?v=112','cloud-sync.js?v=112','study-os-symbol-v112.png?v=112','spatial-ui-v2.js?v=99']) assert.ok(html.includes(token),'Missing shell integration: '+token);
 assert.ok(sw.includes('study-os-shell-v112'));
 for(const asset of ['dashboard-v106.css?v=112','dashboard-v106.js?v=112','cloud-sync.js?v=112','study-os-symbol-v112.png?v=112','assets-v106/hero.svg','assets-v106/tile-test-center.svg','assets-v106/tile-library.svg','assets-v106/tile-timer.svg','assets-v106/tile-planner.svg','assets-v106/tile-calendar.svg','assets-v106/tile-tasks.svg','assets-v106/plan-plant.svg','assets-v106/daily-motivation.svg','assets-v106/tile-reports.svg','assets-v106/tile-assistant.svg','assets-v106/tile-admin.svg','assets-v106/tile-review.svg','assets-v106/tile-music.svg','assets-v106/tile-cloud.svg']) assert.ok(sw.includes(asset),'Not precached: '+asset);
});
test('v106 preserves the current Study OS data model and report APIs',()=>{
 const js=read('dashboard-v106.js');
 for(const token of ['pasokhBargStudyOS_v2','pasokhBargDigitalV2','Array.isArray(API.testRows)','id:"calendar",tab:"calendar"','studyOSQuickNoteV106']) assert.ok(js.includes(token),'Missing integration: '+token);
 for(const id of ['planner','tasks','stopwatch','review','calendar','settings','assistant','admin','reports']) assert.ok(js.includes('tab:"'+id+'"')||js.includes('id:"'+id+'"'),'Missing native route: '+id);
 assert.ok(js.includes('id === "manual"'));
});
test('v112 installs the exact transparent symbol as the app mark',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 const png=fs.readFileSync(path.join(ROOT,'study-os-symbol-v112.png'));
 assert.deepEqual(Array.from(png.subarray(0,8)),[137,80,78,71,13,10,26,10]);
 assert.deepEqual([...new Set(manifest.icons.map(icon=>icon.src))],['study-os-symbol-v112.png?v=112']);
 assert.ok(read('index.html').includes('apple-touch-icon" href="study-os-symbol-v112.png?v=112'));
});
test('v106 dashboard styles include RTL mirroring and responsive layouts',()=>{
 const css=read('dashboard-v106.css');
 assert.ok(css.includes('html[dir="rtl"]'));
 assert.ok(css.includes('@media(max-width:900px)'));
 assert.ok(css.includes('@media(max-width:620px)'));
 let depth=0;
 for(const ch of css){if(ch==='{')depth++;if(ch==='}')depth--;assert.ok(depth>=0);}
 assert.equal(depth,0);
});
test('v107 keeps one workspace rail and suppresses the obsolete V67 navigation portal',()=>{
 const css=read('dashboard-v106.css');
 assert.ok(css.includes('.v106-rail{position:fixed;'));
 const portalRule=css.slice(css.indexOf('body.study-os-active-v63 #studyNavPortalV67 {'));
 assert.ok(portalRule.slice(0,180).includes('display:none!important;'));
 assert.ok(css.includes('body:not(.study-os-active-v63) .v106-rail{display:none!important;}'));
 const html=read('index.html'),sw=read('sw.js');
 assert.ok(html.includes('dashboard-v106.css?v=112'));
 assert.ok(sw.includes('study-os-shell-v112'));
 assert.ok(sw.includes('dashboard-v106.css?v=112'));
});
