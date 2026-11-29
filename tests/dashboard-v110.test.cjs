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
  assert.match(css, /body\\.study-os-active-v63 #sidebarPanel[\\s\\S]*?body\\.study-os-active-v63 #showSidebar[\\s\\S]*?display:none !important/);
});

test('v110 home uses the calm study-desk artwork and precaches it for offline use', () => {
  assert.match(css, /assets-v106\\/hero-v110\\.svg/);
  assert.match(hero, /<svg[\\s\\S]*open book[\\s\\S]*morning light/);
  assert.match(sw, /study-os-shell-v110/);
  assert.match(sw, /assets-v106\\/hero-v110\\.svg/);
  assert.match(html, /dashboard-v106\\.css\\?v=110/);
  assert.match(html, /dashboard-v106\\.js\\?v=110/);
});
