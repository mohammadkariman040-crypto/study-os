const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const css = read('dashboard-v106.css');
const html = read('index.html');
const sw = read('sw.js');
const hero = read('assets-v106/hero-v110.svg');

test('v110 hides answer-sheet drawer controls while the Study OS workspace is active', () => {
  const fix = css.slice(css.indexOf('/* v110 — keep the answer-sheet drawer strictly inside the answer-sheet view. */'));
  assert.ok(fix.includes('body.study-os-active-v63 #sidebarPanel,'));
  assert.ok(fix.includes('body.study-os-active-v63 #showSidebar {'));
  assert.ok(fix.includes('display:none !important;'));
  assert.ok(fix.includes('pointer-events:none !important;'));
});

test('v110 home artwork remains cached by the v120 offline shell', () => {
  assert.ok(css.includes('assets-v106/hero-v110.svg'));
  assert.ok(hero.includes('<svg') && hero.includes('open book') && hero.includes('morning light'));
  assert.ok(/const CACHE = 'study-os-shell-v\d+'/.test(sw));
  assert.ok(sw.includes('assets-v106/hero-v110.svg'));
  assert.ok(html.includes('dashboard-v106.base-v161.css?v=161'));
  assert.ok(html.includes('dashboard-v106.js?v=178'));
});
