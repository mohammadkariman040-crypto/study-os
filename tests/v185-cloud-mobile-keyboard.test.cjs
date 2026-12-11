'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

const moduleSource=read('cloud-space-module-v174.js');
const styles=read('service-modules-v174.css');
const sw=read('sw.js');

test('Cloud Space prepares an email keyboard and a password text keyboard',()=>{
  assert.match(moduleSource,/email\.setAttribute\('inputmode',\s*'email'\)/);
  assert.match(moduleSource,/email\.setAttribute\('autocomplete',\s*'email'\)/);
  assert.match(moduleSource,/email\.setAttribute\('autocapitalize',\s*'none'\)/);
  assert.match(moduleSource,/password\.setAttribute\('inputmode',\s*'text'\)/);
  assert.match(moduleSource,/password\.setAttribute\('autocomplete',\s*'current-password'\)/);
  assert.match(moduleSource,/password\.setAttribute\('enterkeyhint',\s*'go'\)/);
  assert.doesNotMatch(moduleSource,/email\.setAttribute\('readonly'/);
  assert.doesNotMatch(moduleSource,/password\.setAttribute\('readonly'/);
});

test('Cloud modal gives the native mobile keyboard editable, appropriately sized inputs',()=>{
  assert.match(styles,/#sosCloudWorkspace #sosCloudPanel input\{/);
  assert.match(styles,/font-size:16px!important/);
  assert.match(styles,/-webkit-user-select:text!important/);
  assert.match(styles,/user-select:text!important/);
  assert.match(styles,/pointer-events:auto!important/);
  assert.match(styles,/touch-action:manipulation!important/);
  assert.match(moduleSource,/workspace\.focus\(\{\s*preventScroll:\s*true\s*\}\)/);
});

test('the v185 service worker precaches the existing Cloud Space route assets',()=>{
  assert.match(sw,/const ACTIVE_CACHE = 'study-os-shell-v185'/);
  assert.ok(sw.includes("'./cloud-space-module-v174.js?v=174'"));
  assert.ok(sw.includes("'./service-modules-v174.css?v=174'"));
  assert.equal(read('VERSION.txt').trim(),'Study OS v186 — Figma-aligned responsive design, daily motivation and account reactivation UX');
});
