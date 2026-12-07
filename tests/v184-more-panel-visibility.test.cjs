'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

const nav=read('study-os-navigation-v182.js');
const css=read('study-os-native-shell-v184.css');
const html=read('index.html');
const sw=read('sw.js');

test('mobile More panel is hidden by default and only gets display:block when not hidden',()=>{
  assert.match(css, /.v182-more-panel[hidden]{display:none!important}/);
  assert.match(css, /#studyOSMainNavigationV169 .v182-more-panel:not([hidden]){[^}]*display:block!important/);
  assert.doesNotMatch(css, /#studyOSMainNavigationV169 .v182-more-panel{[^}]*display:block!important/);
  assert.match(nav, /<div class="v182-more-panel" hidden>/);
});

test('More button explicitly toggles panel hidden state and accessible expanded state',()=>{
  assert.match(nav, /function setMoreOpen(open){s*moreOpen=!!open;s*if(overflowPanel)overflowPanel.hidden=!moreOpen;s*if(moreToggle)moreToggle.setAttribute('aria-expanded',moreOpen?'true':'false');s*}/);
  assert.match(nav, /if(more){event.preventDefault();setMoreOpen(!moreOpen);return;}/);
  assert.match(nav, /if(overflowPanel)overflowPanel.hidden=!mobile||!moreOpen/);
});

test('the More panel closes after route selection, outside click, Escape and desktop resize',()=>{
  assert.match(nav, /const target=button.dataset.studyosRoute;setMoreOpen(false)/);
  assert.match(nav, /if(navElement&&!navElement.contains(event.target))setMoreOpen(false)/);
  assert.match(nav, /event.key==='Escape'&&moreOpen){setMoreOpen(false)/);
  assert.match(nav, /if(!mobile)setMoreOpen(false)/);
});

test('v184 styles are cache-busted, precached and activated for installed users',()=>{
  assert.equal(read('VERSION.txt').trim(),'Study OS v184 — Collapsed Mobile More Panel (QA build)');
  assert.equal((html.match(/study-os-native-shell-v184.css?v=184/g)||[]).length,2);
  assert.ok(sw.includes("const ACTIVE_CACHE = 'study-os-shell-v184'"));
  assert.ok(sw.includes("'./study-os-native-shell-v184.css?v=184'"));
});
