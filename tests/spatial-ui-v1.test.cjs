const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('v97 document declares English and LTR and includes spatial assets', () => {
  const html = read('index.html');
  assert.match(html, /<html\s+dir="ltr"\s+lang="en"/);
  assert.match(html, /href="\.\/spatial-ui-v1\.css\?v=1"/);
  assert.match(html, /src="\.\/spatial-ui-v1\.js\?v=1"/);
  assert.match(html, /id="osFontToggle"/);
  assert.match(html, /themeMode/);
  assert.ok(html.indexOf('id="themeMode"') < html.indexOf('id="osFontToggle"'));
  assert.doesNotMatch(html, /<html lang="fa" dir="rtl"/);
});

test('spatial stylesheet defines depth, anchored navigation and responsive dock', () => {
  const css = read('spatial-ui-v1.css');
  assert.match(css, /perspective:\s*var\(--spatial-perspective\)/);
  assert.match(css, /transform-style:\s*preserve-3d/);
  assert.match(css, /#studyNavPortalV67 #sTabs\{position:fixed/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /flex-direction:row!important/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test('English runtime includes font picker and preserves user-entered content', () => {
  const js = read('spatial-ui-v1.js');
  assert.match(js, /document\.documentElement\.lang='en'/);
  assert.match(js, /document\.documentElement\.dir='ltr'/);
  assert.match(js, /studyOSFontFamilyV97/);
  for (const font of ['Manrope', 'Inter', 'Plus Jakarta Sans', 'Space Grotesk', 'DM Sans', 'Outfit']) {
    assert.ok(js.includes(font), `missing font ${font}`);
  }
  assert.match(js, /data-user-content/);
  assert.match(js, /contenteditable/);
  assert.match(js, /fontPanel/);
});

test('PWA manifest is English and LTR', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.lang, 'en');
  assert.equal(manifest.dir, 'ltr');
  assert.match(manifest.name, /Spatial Edition/);
});

test('service worker precaches the new spatial assets in a new shell cache', () => {
  const sw = read('sw.js');
  assert.match(sw, /study-os-shell-v97/);
  assert.match(sw, /spatial-ui-v1\.css\?v=1/);
  assert.match(sw, /spatial-ui-v1\.js\?v=1/);
});

test('standalone PDF report windows use English and left-to-right labels', () => {
  const html = read('index.html');
  const reportBlocks = [...html.matchAll(/const html=`<!doctype html><html lang="en" dir="ltr"([\s\S]*?)`;\n\s*w\.document/g)];
  assert.ok(reportBlocks.length >= 2, 'expected aggregate and daily report templates');
  for (const match of reportBlocks) {
    assert.doesNotMatch(match[0], /[\u0600-\u06ff]/);
    assert.match(match[0], /direction:ltr/);
  }
});

test('date displays use English labels while preserving the Solar Hijri calendar', () => {
  const html = read('index.html');
  assert.match(html, /en-US-u-ca-persian-nu-latn/);
});

test('legacy weekday keys stay unchanged while the displayed weekday labels are English', () => {
  const html = read('index.html');
  assert.match(html, /const DAYS=\['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'\]/);
  assert.match(html, /const DAY_LABELS_EN=\['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'\]/);
  assert.match(html, /const dayName=s=>DAY_LABELS_EN/);
});

test('dynamic time, count and result labels are translated to English units', () => {
  const js = read('spatial-ui-v1.js');
  for (const fragment of ['ساعت/g', 'دقیقه/g', 'تست/g', 'جلسه/g', 'سؤال/g', 'Correct: $1', 'Incorrect: $1']) assert.ok(js.includes(fragment), `missing dynamic translation ${fragment}`);
});
