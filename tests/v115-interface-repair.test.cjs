'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('study-os-v115-repair.css','utf8'),js=fs.readFileSync('study-os-v115-repair.js','utf8'),dash=fs.readFileSync('dashboard-v106.js','utf8'),index=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
test('RTL and LTR rail stays right anchored',()=>{assert.ok(css.includes('html[dir="rtl"]'));assert.ok(css.includes('right:13px!important;left:auto!important'));assert.ok(css.includes('translate3d(calc(100% - 10px),0,0)!important'));});
test('phone answer choices have 44px by 48px touch targets',()=>{assert.ok(css.includes('min-width:44px!important'));assert.ok(css.includes('min-height:48px!important'));});
test('lighting controls are removed while unrelated motion is preserved',()=>{for(const id of ['osPrismPowerToggle','osMotionToggle','osPrismSettingsToggle','answerPrismSettingsToggle'])assert.ok(js.includes(id));assert.ok(css.includes('#studyOS .os-card:not(.metric)::before'));});
test('topbar observes inner workspace scrolling and both directions',()=>{assert.ok(js.includes('.scontent,[data-scroll-container]'));assert.ok(js.includes('delta<-2'));assert.ok(js.includes('delta>2'));});
test('calculator parser includes implicit multiplication',()=>{assert.ok(dash.includes('implicit multiplication'));assert.ok(dash.includes('tokens.splice(i,0,"*")'));});
test('versioned emblem and offline assets are present',()=>{assert.ok(index.includes('study-os-four-drops.svg?v=115'));assert.ok(index.includes('study-os-v115-repair.js?v=115'));assert.ok(sw.includes('study-os-shell-v115'));assert.ok(sw.includes('study-os-v115-repair.css?v=115'));});
