'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const nav=read('study-os-navigation-v182.js'),css=read('study-os-native-shell-v184.css'),html=read('index.html'),sw=read('sw.js'),cloud=read('cloud-sync.js'),workflow=read('.github/workflows/critical-tests.yml');

test('mobile navigation is moved out of the glass topbar containing block',()=>{
  assert.match(nav,/let topbarElement = null/);
  assert.match(nav,/if\(mobile&&navElement\.parentElement!==document\.body\)document\.body\.appendChild\(navElement\)/);
  assert.match(nav,/else if\(!mobile&&topbarElement&&navElement\.parentElement!==topbarElement\)topbarElement\.appendChild\(navElement\)/);
  assert.match(nav,/topbarElement=topbar/);
  assert.doesNotMatch(css,/body \.v134-global-topbar #studyOSMainNavigationV169/);
  assert.match(css,/body #studyOSMainNavigationV169\{position:fixed!important;top:auto!important/);
});

test('desktop restores navigation inside the global topbar grid',()=>{
  assert.match(nav,/else if\(!mobile&&topbarElement&&navElement\.parentElement!==topbarElement\)topbarElement\.appendChild\(navElement\)/);
  assert.match(css,/grid-template-areas:"brand actions"/);
  assert.match(nav,/const mobile=!!\(window\.matchMedia&&window\.matchMedia\('\(max-width: 900px\)'\)\.matches\)/);
});

test('all fourteen routes remain available and Music is not removed',()=>{
  const window={},document={readyState:'loading',addEventListener(){}};
  vm.runInNewContext(nav,{window,document,Object,Array,String,Map,Set});
  const api=window.StudyOSNavigationV169;
  assert.equal(api.version,'182.0.0');
  assert.equal(api.routes.length,14);
  assert.equal(new Set(api.routes.map(x=>x.id)).size,14);
  for(const id of ['home','test-center','library','timer','music','planning','calendar','tasks','review','study-assistant','reports','cloud-space','management','settings'])assert.ok(api.routes.some(x=>x.id===id),id);
});

test('More panel remains anchored to the viewport navigation and respects safe areas',()=>{
  assert.match(css,/#studyOSMainNavigationV169 \.v182-more-panel:not\(\[hidden\]\)\{position:absolute!important/);
  assert.match(css,/bottom:calc\(100% \+ 9px\)!important/);
  assert.match(css,/env\(safe-area-inset-bottom,0px\)/);
  assert.match(css,/max-height:min\(62dvh,480px\)/);
  assert.match(css,/orientation:landscape/);
  assert.match(css,/body\[data-v106-route="test"\] #studyOSMainNavigationV169/);
});

test('new shell assets and Service Worker version are coordinated for installed users',()=>{
  assert.match(html,/study-os-native-shell-v184\.css\?v=184/);
  assert.match(html,/study-os-navigation-v182\.js\?v=182/);
  assert.match(html,/cloud-sync\.js\?v=142/);
  assert.match(sw,/study-os-shell-v188/);
  assert.ok(sw.includes("'./study-os-native-shell-v184.css?v=184'"));
  assert.ok(sw.includes("'./study-os-navigation-v182.js?v=182'"));
  assert.ok(sw.includes("'./cloud-sync.js?v=142'"));
  assert.match(cloud,/register\('\.\/sw\.js\?v=143'/);
  assert.match(workflow,/tests\/v183-mobile-navigation-repair\.test\.cjs/);
});
