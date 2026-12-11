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
  assert.ok(css.includes('.v182-more-panel[hidden]{display:none!important}'));
  const expandedRule=css.split('\n').find(line=>line.includes('#studyOSMainNavigationV169 .v182-more-panel:not([hidden]){'));
  assert.ok(expandedRule,'the visible panel has an explicit non-hidden selector');
  assert.ok(expandedRule.includes('display:block!important'));
  const unconditionalPanelRules=css.split('\n').filter(line=>line.includes('#studyOSMainNavigationV169 .v182-more-panel{'));
  assert.ok(unconditionalPanelRules.every(line=>!line.includes('display:block!important')));
  assert.ok(nav.includes('<div class="v182-more-panel" hidden>'));
});

test('More button explicitly toggles panel hidden state and accessible expanded state',()=>{
  assert.ok(nav.includes('function setMoreOpen(open) {'));
  assert.ok(nav.includes('overflowPanel.hidden=!moreOpen'));
  assert.ok(nav.includes("moreToggle.setAttribute('aria-expanded',moreOpen?'true':'false')"));
  assert.ok(nav.includes('setMoreOpen(!moreOpen)'));
  assert.ok(nav.includes('overflowPanel.hidden=!mobile||!moreOpen'));
});

test('the More panel closes after route selection, outside click, Escape and desktop resize',()=>{
  assert.ok(nav.includes('const target=button.dataset.studyosRoute;setMoreOpen(false)'));
  assert.ok(nav.includes('if(navElement&&!navElement.contains(event.target))setMoreOpen(false)'));
  assert.ok(nav.includes("event.key==='Escape'&&moreOpen"));
  assert.ok(nav.includes("setMoreOpen(false);moreToggle?.focus?.()"));
  assert.ok(nav.includes('if(!mobile)setMoreOpen(false)'));
});

test('v184 styles are cache-busted, precached and activated for installed users',()=>{
  assert.equal(read('VERSION.txt').trim(),'Study OS v186 — Figma-aligned responsive design, daily motivation and account reactivation UX');
  assert.equal((html.match(/study-os-native-shell-v184\.css\?v=184/g)||[]).length,2);
  assert.ok(sw.includes("'./study-os-native-shell-v184.css?v=184'"));
  assert.ok(sw.includes("const ACTIVE_CACHE = 'study-os-shell-v185'"));
});
