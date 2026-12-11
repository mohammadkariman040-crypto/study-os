'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync('index.html', 'utf8');
const js = fs.readFileSync('spatial-ui-v2.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');

test('font catalogue is requested dynamically for the selected family, not all 14 families at boot', () => {
  assert.doesNotMatch(html, /id="studyOsFontCatalogV97"/);
  assert.match(html, /fonts\.googleapis\.com" rel="preconnect"/);
  assert.match(html, /fonts\.gstatic\.com" rel="preconnect"/);
  assert.match(js, /const FONT_WEIGHT_AXES=/);
  assert.match(js, /const requestedFonts=new Set\(\['Vazirmatn',chosen\]\)/);
  assert.match(js, /familyParams\.join\('&'\)/);
  assert.match(js, /if\(fontLink\.getAttribute\('href'\)!==fontHref\)fontLink\.href=fontHref/);
  assert.doesNotMatch(js, /family=DM\+Sans:[\s\S]{0,500}family=IBM\+Plex\+Sans\+Arabic/);
});

test('optimized spatial UI script and service-worker generation are versioned consistently', () => {
  assert.match(html, /spatial-ui-v2\.js\?v=147/);
  assert.match(sw, /spatial-ui-v2\.js\?v=147/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v187'/);
  assert.match(sw, /const CACHE = 'study-os-shell-v143'/);
});
