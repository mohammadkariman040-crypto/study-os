'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

const cloud=read('cloud-sync.js');
const html=read('index.html');
const sw=read('sw.js');

test('Cloud credentials advertise the correct mobile keyboard and autocomplete modes',()=>{
  const email=(cloud.match(/<input id="sosCloudEmail"[^>]*>/)||[])[0]||'';
  const password=(cloud.match(/<input id="sosCloudPassword"[^>]*>/)||[])[0]||'';
  assert.match(email,/type="email"/);
  assert.match(email,/inputmode="email"/);
  assert.match(email,/autocomplete="email"/);
  assert.match(email,/autocapitalize="none"/);
  assert.match(email,/spellcheck="false"/);
  assert.match(password,/type="password"/);
  assert.match(password,/inputmode="text"/);
  assert.match(password,/autocomplete="current-password"/);
  assert.match(password,/enterkeyhint="go"/);
  assert.doesNotMatch(email,/\breadonly\b|\bdisabled\b/i);
  assert.doesNotMatch(password,/\breadonly\b|\bdisabled\b/i);
});

test('Cloud inputs remain touch-editable and avoid iOS small-font zoom',()=>{
  assert.match(cloud,/#sosCloudPanel input\{[^}]*font:16px/);
  assert.match(cloud,/-webkit-user-select:text/);
  assert.match(cloud,/user-select:text/);
  assert.match(cloud,/pointer-events:auto/);
  assert.match(cloud,/touch-action:manipulation/);
  assert.match(cloud,/min-height:48px/);
});

test('Opening Cloud Space focuses the dialog container rather than stealing focus for a button',()=>{
  const start=cloud.indexOf('openCloudPanel: function ()');
  const end=cloud.indexOf('installApp: installApp',start);
  const open=cloud.slice(start,end);
  assert.match(open,/workspace\.setAttribute\('tabindex',\s*'-1'\)/);
  assert.match(open,/workspace\.focus\(\{\s*preventScroll:\s*true\s*\}\)/);
  assert.doesNotMatch(open,/sosCloudClose[\s\S]{0,100}\.focus\(/);
});

test('v185 Cloud script is cache-busted, precached and activated for installed clients',()=>{
  assert.match(html,/cloud-sync\.js\?v=185/);
  assert.match(sw,/cloud-sync\.js\?v=185/);
  assert.match(sw,/const ACTIVE_CACHE = 'study-os-shell-v185'/);
  assert.equal(read('VERSION.txt').trim(),'Study OS v185 — Mobile Cloud Keyboard Support');
});
