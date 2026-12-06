'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const postcss = require('postcss');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');

const cssText = read('study-os-responsive-v175.css');
const css = postcss.parse(cssText, { from: 'study-os-responsive-v175.css' });
const html = read('index.html');
const sw = read('sw.js');
const shell = read('study-os-app-shell-v161.js');

function hasRule(selector, predicate) {
  let found = false;
  css.walkRules(rule => {
    if (rule.selector.includes(selector) && (!predicate || predicate(rule))) found = true;
  });
  return found;
}
function hasMedia(needle) {
  let found = false;
  css.walkAtRules('media', rule => { if (rule.params.includes(needle)) found = true; });
  return found;
}

test('v175 responsive layer remains active under the v176 release marker', () => {
  assert.equal(read('VERSION.txt').trim(), 'Study OS v180 — Test Center Map, Foreground Routing & Persian Text Flow (QA build)');
  assert.match(shell, /const VERSION = "180\.0\.0"/);
  assert.match(shell, /window\.StudyOSAppShellV174 = window\.StudyOSAppShellV148/);
  assert.match(shell, /window\.StudyOSAppShellV175 = window\.StudyOSAppShellV148/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
});

test('responsive stylesheet is the last global stylesheet, preloaded and precached', () => {
  const lastStyle = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi)].at(-1)?.[1]
    || [...html.matchAll(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']stylesheet["'][^>]*>/gi)].at(-1)?.[1];
  assert.equal(lastStyle, './study-os-responsive-v175.css?v=180');
  assert.match(html, /rel="preload" as="style" href="\.\/study-os-responsive-v175\.css\?v=178"/);
  assert.match(sw, /'\.\/study-os-responsive-v175\.css\?v=178'/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/, 'the compatible shared shell cache is retained');
});

test('legacy side rail is visually retired while the persistent main navigation remains', () => {
  assert.match(cssText, /body\.study-os-active-v63 \.v106-rail[\s\S]*?display:\s*none\s*!important/);
  assert.match(html, /study-os-navigation-v169\.css\?v=169/);
  assert.match(html, /study-os-navigation-v169\.js\?v=169/);
  assert.match(cssText, /#studyOSMainNavigationV169/);
});

test('main content reclaims the viewport and uses direction-aware alignment', () => {
  assert.match(cssText, /inline-size:\s*min\(100%, var\(--sos-v175-content-max\)\)/);
  assert.match(cssText, /margin-inline:\s*auto/);
  assert.match(cssText, /padding:[\s\S]*?var\(--v134-global-offset/);
  assert.match(cssText, /direction:\s*inherit\s*!important/);
  assert.match(cssText, /text-align:\s*start\s*!important/);
  assert.match(cssText, /overflow-x:\s*clip/);
});

test('the Test Center retains its dedicated drawer and responsive question workspace', () => {
  assert.doesNotMatch(cssText, /body:not\(\.study-os-active-v63\)\s*>\s*main\s*>\s*#sidebarPanel\s*\{[^}]*display:\s*none/);
  assert.match(cssText, /body:not\(\.study-os-active-v63\) #answerWorkspace/);
  assert.match(cssText, /#questions, #answerKey, \.question/);
});

test('required phone, tablet, short-landscape and coarse-pointer breakpoints exist', () => {
  for (const query of ['max-width: 900px','max-width: 600px','max-width: 380px','max-height: 560px','pointer: coarse','orientation: landscape']) {
    assert.ok(hasMedia(query), `missing responsive condition: ${query}`);
  }
  assert.ok(hasMedia('min-width: 901px'));
});

test('touch targets are at least 44px and numeric inputs retain predictable direction', () => {
  assert.match(cssText, /min-block-size:\s*44px\s*!important/);
  assert.match(cssText, /body \.v134-global-topbar \.os-top-actions > #v133Management[\s\S]*?display: inline-flex !important/);
  assert.match(cssText, /width: 44px !important/);
  assert.match(cssText, /input\[type="number"\][\s\S]*?direction:\s*ltr/);
  assert.match(cssText, /input:not\(\[type="checkbox"\]\):not\(\[type="radio"\]\)[\s\S]*?min-block-size:\s*44px/);
});

test('keyboard focus indicators are visible and forced-color mode is supported', () => {
  assert.ok(hasRule(':focus-visible', rule => rule.nodes?.some(node => node.prop === 'outline' && /2px/.test(node.value))));
  assert.ok(hasMedia('forced-colors: active'));
  assert.match(cssText, /outline:\s*2px solid Highlight/);
});

test('reduced motion, safe areas and mobile input zoom protection are present', () => {
  assert.ok(hasMedia('prefers-reduced-motion: reduce'));
  assert.match(cssText, /animation-duration:\s*\.01ms/);
  assert.match(cssText, /safe-area-inset-bottom/);
  assert.match(cssText, /font-size:\s*16px\s*!important/);
});

test('responsive and accessibility stylesheet parses without invalid declarations', () => {
  let declarationCount = 0;
  css.walkDecls(() => declarationCount++);
  assert.ok(declarationCount > 120, `expected substantive responsive rules, saw ${declarationCount}`);
  css.walkDecls(decl => {
    assert.ok(decl.prop && decl.value != null, `invalid declaration near ${decl.toString()}`);
  });
});
