const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('current document defaults to Persian RTL and loads the current spatial layer', () => {
  const html = read('index.html');
  assert.match(html, /<html\s+dir="rtl"\s+lang="fa"/);
  assert.match(html, /spatial-ui-v1\.base-v159\.css\?v=159/);
  assert.match(html, /spatial-ui-v2\.js\?v=147/);
  assert.match(html, /id="themeMode"/);
  assert.match(html, /study-os-v93\.base-v161\.css\?v=161/);
});

test('spatial stylesheet defines depth, anchored navigation and responsive dock', () => {
  const css = read('spatial-ui-v1.base-v159.css');
  assert.match(css, /perspective:\s*var\(--spatial-perspective\)/);
  assert.match(css, /transform-style:\s*preserve-3d/);
  assert.match(css, /#studyNavPortalV67 #sTabs\{position:fixed/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /flex-direction:row!important/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test('language and typography runtime support both Persian RTL and English LTR', () => {
  const js = read('spatial-ui-v2.js');
  assert.match(js, /const LANG_KEY='studyOSLanguageV98'/);
  assert.match(js, /document\.documentElement\.lang=currentLanguage/);
  assert.match(js, /document\.documentElement\.dir=currentLanguage==='fa'\?'rtl':'ltr'/);
  assert.match(js, /studyOSFontFamilyV97/);
  for (const font of ['Manrope', 'Inter', 'Plus Jakarta Sans', 'Space Grotesk', 'DM Sans', 'Outfit']) {
    assert.ok(js.includes(font), `missing font ${font}`);
  }
  assert.match(js, /data-user-content/);
  assert.match(js, /contenteditable/);
  assert.match(js, /osFontPanelV97/);
});

test('PWA manifest matches the Persian RTL default shell', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.lang, 'fa');
  assert.equal(manifest.dir, 'rtl');
  assert.match(manifest.name, /محیط هوشمند مطالعه/);
  assert.ok(manifest.icons.some(icon => String(icon.src).includes('study-os-four-drops.svg')));
});

test('service worker precaches the active v161 shell and spatial assets', () => {
  const sw = read('sw.js');
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /spatial-ui-v1\.base-v159\.css\?v=159/);
  assert.match(sw, /spatial-ui-v2\.js\?v=147/);
});

test('standalone PDF report windows retain explicit English and left-to-right output', () => {
  const core = read('study-space-core-v122.js');
  const reportWindows = [...core.matchAll(/const html=`<!doctype html><html lang="en" dir="ltr"([\s\S]*?)`;/g)];
  assert.ok(reportWindows.length >= 2, 'expected aggregate and daily report templates');
  for (const match of reportWindows) {
    assert.match(match[0], /direction:ltr/);
    assert.match(match[0], /Study OS/);
  }
});

test('Solar Hijri dates remain localized to English labels and weekday keys remain stable', () => {
  const core = read('study-space-core-v122.js');
  assert.match(core, /en-US-u-ca-persian-nu-latn/);
  assert.match(core, /const DAYS=\['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'\]/);
  assert.match(core, /const DAY_LABELS_EN=\['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'\]/);
  assert.match(core, /const dayName=s=>DAY_LABELS_EN/);
});
