'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),uiControls=fs.readFileSync(path.join(root,'study-os-ui-controls-v122.js'),'utf8'),dashboard=fs.readFileSync(path.join(root,'dashboard-v106.js'),'utf8'),dashboardCss=fs.readFileSync(path.join(root,'dashboard-v106.css'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),cloud=fs.readFileSync(path.join(root,'cloud-sync.js'),'utf8'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
test('the selected four-drop emblem is used by the active shell and dashboard',()=>{
  assert.ok(html.includes('study-os-four-drops.svg?v=120'));
  assert.ok(dashboard.includes('study-os-four-drops.svg?v=120'));
  assert.ok(dashboardCss.includes('study-os-four-drops.svg?v=120'));
  assert.ok(fs.existsSync(path.join(root,'study-os-four-drops.svg')));
  assert.ok(fs.existsSync(path.join(root,'study-os-symbol-v120.png')));
  assert.ok(!html.includes('study-os-symbol-v118.png'));
});
test('browser, iOS and PWA icon surfaces use the same four-drop identity',()=>{
  assert.ok(html.includes('favicon-v106.svg?v=120'));
  assert.ok(html.includes('apple-touch-icon.png?v=120'));
  assert.ok(manifest.icons.some(x=>x.src==='study-os-four-drops.svg?v=120'));
  assert.ok(manifest.icons.some(x=>x.src==='study-os-symbol-v120.png?v=120'));
  assert.ok(!manifest.icons.some(x=>/v118|icon-192|icon-512/.test(x.src)));
});
test('rail navigation is text-only and uses the selected emblem for the rail brand',()=>{
  const start=dashboard.indexOf('function buildRail()'),end=dashboard.indexOf('function buildTopbar()',start),rail=dashboard.slice(start,end);
  assert.ok(rail.includes('<span>'));assert.ok(!rail.includes('v109-nav-mark'));assert.ok(!rail.includes('x.icon'));
  assert.ok(rail.includes('study-os-four-drops.svg?v=120'));
});
test('desktop rail is edge-revealing and fixed on the right in RTL and LTR',()=>{
  const fix=fs.readFileSync(path.join(root,'study-os-v115-repair.css'),'utf8');
  assert.ok(fix.includes('right:13px!important;left:auto!important'));
  assert.ok(fix.includes('translate3d(calc(100% - 10px),0,0)!important'));
  assert.ok(dashboardCss.includes('.v106-rail:hover'));
});
test('mobile answer options have larger touch targets',()=>{
  const fix=fs.readFileSync(path.join(root,'study-os-v115-repair.css'),'utf8');
  assert.ok(fix.includes('min-height:48px!important'));assert.ok(fix.includes('min-width:44px!important'));
});
test('topbar has a direction-aware controller and observes content scrollers',()=>{
  assert.ok(uiControls.includes('study-os-v114-topbar-direction-controller'));
  const fix=fs.readFileSync(path.join(root,'study-os-v115-repair.js'),'utf8');
  assert.ok(fix.includes('.scontent,[data-scroll-container]'));assert.ok(fix.includes('delta<-2'));assert.ok(fix.includes('delta>2'));
});
test('ambient lighting controls are retired without blanket-disabling interface animations',()=>{
  const fix=fs.readFileSync(path.join(root,'study-os-v115-repair.js'),'utf8'),style=fs.readFileSync(path.join(root,'study-os-v115-repair.css'),'utf8');
  for(const id of ['osPrismPowerToggle','osMotionToggle','osPrismSettingsToggle','answerPrismSettingsToggle'])assert.ok(fix.includes(id));
  assert.ok(!/#studyOS\s*\*\s*\{[^}]*animation:none/i.test(style));
});
test('calculator supports implicit multiplication',()=>{assert.ok(dashboard.includes('implicit multiplication'));assert.ok(dashboard.includes('tokens.splice(i,0,"*")'));});
test('offline shell, cloud registration and the manifest share v120 while retaining repair assets',()=>{
  const shellVersion=Number((sw.match(/const CACHE = 'study-os-shell-v(\d+)'/)||[])[1]||0);
  const registrationVersion=Number((cloud.match(/sw\.js\?v=(\d+)/)||[])[1]||0);
  assert.ok(shellVersion>=124);assert.equal(registrationVersion,shellVersion);
  assert.ok(sw.includes('study-os-v115-repair.base-v155.css?v=155'));assert.ok(sw.includes('cloud-sync.js?v=142'));
});
test('dashboard still refreshes data without a full DOM rebuild each minute',()=>{assert.ok(dashboard.includes('function refreshDashboard()'));assert.ok(dashboard.includes('function stopLiveTimers()'));});
