'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const html=read('index.html'),nav=read('study-os-navigation-v182.js'),css=read('study-os-native-shell-v184.css'),sw=read('sw.js'),cloud=read('cloud-sync.js'),manifest=JSON.parse(read('manifest.webmanifest')),shell=read('study-os-app-shell-v161.js');
test('v182 preserves all unique navigation routes',()=>{
 const window={},document={readyState:'loading',addEventListener(){}};
 vm.runInNewContext(nav,{window,document,Object,Array,String,Map,Set});
 const api=window.StudyOSNavigationV169;
 assert.equal(api.version,'182.0.0');assert.equal(api.routes.length,14);assert.equal(new Set(api.routes.map(x=>x.id)).size,14);
 for(const id of ['home','test-center','library','timer','music','planning','calendar','tasks','review','study-assistant','reports','cloud-space','management','settings'])assert.ok(api.routes.some(x=>x.id===id));
});
test('mobile has four primary destinations and an accessible More panel',()=>{
 assert.match(nav,/v182-more-panel/);assert.match(nav,/data-v182-more-toggle/);assert.match(nav,/function renderLayout\(\)/);
 assert.match(nav,/matchMedia\('\(max-width: 900px\)'\)/);assert.match(nav,/event\.key==='Escape'/);assert.match(nav,/aria-expanded/);
});
test('bottom navigation respects safe areas, landscape and content clearance',()=>{
 assert.match(css,/position:fixed!important;top:auto!important/);assert.match(css,/bottom:0!important/);
 assert.match(css,/env\(safe-area-inset-bottom,0px\)/);assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 assert.match(css,/padding-bottom:calc\(104px \+ env\(safe-area-inset-bottom,0px\)\)/);
 assert.match(css,/body\[data-v106-route="test"\] #studyOSMainNavigationV169/);assert.match(css,/orientation:landscape/);
 assert.match(css,/#studyOSMainNavigationV169\.v182-native-navigation\{position:fixed!important/);
 assert.match(css,/#studyOSMainNavigationV169 \.v182-more-panel\{z-index:100501!important/);
});
test('desktop retains all route buttons in the full navigation row',()=>{
 assert.match(nav,/mobile&&!PRIMARY_ROUTES\.has\(item\.id\)\?overflowList:list/);assert.match(css,/@media\(max-width:900px\)/);
 assert.doesNotMatch(css.slice(0,css.indexOf('@media(max-width:900px)')),/position:fixed/);
});
test('install action uses the existing cloud install flow and Service Worker v182',()=>{
 assert.match(nav,/id='v182InstallApp'/);assert.match(nav,/window\.StudyOSCloudV108\?\.installApp\?\.\(\)/);
 assert.match(cloud,/installApp: installApp/);assert.match(cloud,/register\('\.\/sw\.js\?v=143'/);assert.match(cloud,/iphone\|ipad\|ipod/);
});
test('PWA manifest and shell assets are versioned and precached',()=>{
 assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./');
 assert.match(html,/study-os-native-shell-v184\.css\?v=184/);assert.match(html,/study-os-navigation-v182\.js\?v=182/);
 assert.match(sw,/study-os-shell-v185/);assert.ok(sw.includes("'./study-os-native-shell-v184.css?v=184'"));assert.ok(sw.includes("'./study-os-navigation-v182.js?v=182'"));
 assert.match(shell,/const VERSION = "183\.0\.0"/);
});

test('Music remains a first-class route and is reachable from the mobile More panel',()=>{
 assert.match(nav,/\{ id: 'music', fa: 'موسیقی', en: 'Music', icon: 'music' \}/);
 assert.match(nav,/music: '<path d="M9 18V5l12-2v13"/);
 assert.match(nav,/mobile&&!PRIMARY_ROUTES\.has\(item\.id\)\?overflowList:list/);
});
