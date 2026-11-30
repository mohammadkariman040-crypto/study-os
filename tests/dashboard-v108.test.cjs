const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const html = read('index.html');
const dashboard = read('dashboard-v106.js');
const css = read('dashboard-v106.css');
const sw = read('sw.js');
const manifest = JSON.parse(read('manifest.webmanifest'));

function between(source,start,end){
  const a=source.indexOf(start);assert.notEqual(a,-1,'Missing '+start);
  const b=source.indexOf(end,a+start.length);assert.notEqual(b,-1,'Missing '+end);
  return source.slice(a,b);
}
function calculator(){
  const fn=between(dashboard,'function evaluateCalculatorExpression(', '\n  function openCalculator()');
  const context=vm.createContext({Math,Number,String,Error});
  vm.runInContext(fn+'\nglobalThis.runCalc=evaluateCalculatorExpression;',context,{timeout:3000});
  return context.runCalc;
}

test('v108 scientific calculator evaluates precedence, grouping, powers and factorials safely',()=>{
  const calc=calculator();
  assert.equal(calc('2+3*4',true),14);
  assert.equal(calc('(2+3)^2',true),25);
  assert.equal(calc('2^3^2',true),512);
  assert.equal(calc('5!',true),120);
  assert.equal(calc('50%',true),.5);
  assert.equal(calc('(25+25)%',true),.5);
  assert.equal(calc('-4+2',true),-2);
  assert.equal(calc('sqrt(81)+log(100)+ln(e)',true),12);
  assert.ok(Math.abs(calc('sin(30)',true)-.5)<1e-12);
  assert.ok(Math.abs(calc('sin(pi/2)',false)-1)<1e-12);
  assert.equal(calc('abs(-7)',true),7);\n  assert.equal(calc('2(3+4)',true),14);\n  assert.ok(Math.abs(calc('2pi',false)-2*Math.PI)<1e-12);\n  assert.ok(Math.abs(calc('3sin(30)',true)-1.5)<1e-12);
});

test('v108 calculator rejects malformed and unsafe expressions without evaluating code',()=>{
  const calc=calculator();
  for(const expression of ['1/0','sqrt(-1)','2+(','window.alert(1)','7!!','2**3','']) assert.throws(()=>calc(expression,true));
});

test('v108 reports declare subject totals locally and avoid strict-mode global assignment',()=>{
  const reports=between(html,'function renderReports(){','\nfunction exportTables');
  assert.match(reports,/activeDays=new Set\(\),subjectTimeTotals=\{\}/);
  assert.match(reports,/Object\.entries\(subjectTimeTotals\)/);
  assert.doesNotMatch(reports,/subjects=\{\}/);
});

test('v108 unifies settings, keeps external registration in the Test Center, and makes the logo a home control',()=>{
  assert.match(dashboard,/id:"settings",icon:"⚙"/);
  assert.match(dashboard,/function renderSettings\(\)/);
  assert.match(dashboard,/data-v108-setting="language"/);
  assert.doesNotMatch(dashboard,/id:"manual",tab:"manual"/);
  assert.match(dashboard,/function mountExternalTestShortcut\(\)/);
  assert.match(dashboard,/id === "manual"/);
  assert.match(dashboard,/brandMark\.addEventListener\("click",\(\)=>go\("home"\)\)/);
  assert.match(dashboard,/railBrand\.addEventListener\("click",\(\)=>go\("home"\)\)/);
  assert.doesNotMatch(dashboard,/v106-module-arrow/);
});

test('v108 clock is mounted in the workspace header rather than over the home artwork',()=>{
  assert.match(dashboard,/id="v108ClockDock"/);
  assert.match(dashboard,/id="v108Clock"/);
  assert.doesNotMatch(dashboard,/class="v106-clock"/);
  assert.match(css,/\.v108-clock-dock/);
});

test('v108 automatic navigation, light-theme contrast and reduced-motion support exist',()=>{
  assert.match(css,/\.v106-rail:hover/);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(css,/:root:not\(\.dark\) #studyOS/);
  assert.match(css,/#osPrismSettingsToggle/);
  assert.match(css,/body\.study-os-active-v63:has\(\.v106-rail:hover\)/);
});

test('v108 focus mode can be exited and hides navigation distractions',()=>{
  assert.match(html,/id="v108FocusModeToggle"/);
  assert.match(css,/#studyOS\.v108-focus-active \.stopwatch-v51-options/);
  assert.match(css,/body:has\(#studyOS\.v108-focus-active\) \.v106-rail/);
});

test('v109 replaces the old answer-sheet hover-width behavior with a fixed overlay drawer',()=>{
  assert.ok(css.includes('body > main > #sidebarPanel {'));
  assert.ok(css.includes('position:fixed !important'));
  assert.ok(css.includes('body > main.sidebar-hidden > #sidebarPanel {display:block !important;transform:translateX(calc(100% + 28px))'));
  assert.ok(css.includes('body:not(.study-os-active-v63) main:has(> #sidebarPanel):not(.sidebar-hidden)'));
  assert.ok(css.includes('grid-template-columns:minmax(0,1fr) !important'));
});

test('v108 home artwork is versioned and included in the offline shell',()=>{
  assert.ok(css.includes('assets-v106/hero-v110.svg'));
  assert.ok(dashboard.includes('tile-test-center-v108.svg'));
  assert.ok(dashboard.includes('tile-library-v108.svg'));
  assert.ok(sw.includes('hero-v110.svg'));
  assert.ok(sw.includes('tile-test-center-v108.svg'));
  assert.ok(sw.includes('tile-library-v108.svg'));
});

test('v108 illustrated sections and prism PWA assets are refreshed',()=>{
  for(const name of ['tile-reports.svg','tile-assistant.svg','tile-admin.svg','tile-review.svg','tile-music.svg','tile-cloud.svg']) assert.match(sw,new RegExp(name));
  assert.match(html,/study-os-symbol-v114\.png/);
  assert.ok(manifest.icons.some(icon => icon.src === 'study-os-symbol-v114.png?v=114'));
  assert.match(sw,/study-os-symbol-v114\.png/);
  assert.match(sw,/study-os-symbol-v114\.png/);
});

test('v114 service worker cache generation is current while versioned dashboard assets remain compatible',()=>{
  assert.match(sw,/study-os-shell-v114/);
  assert.match(sw,/dashboard-v106\.css\?v=114/);
  assert.match(sw,/dashboard-v106\.js\?v=114/);
  assert.match(html,/dashboard-v106\.css\?v=114/);
  assert.match(html,/dashboard-v106\.js\?v=114/);
});
