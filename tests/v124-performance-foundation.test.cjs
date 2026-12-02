'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const cloud = read('cloud-sync.js');

const scriptRefs = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/g)].map(match => match[1]);
const styleRefs = [...html.matchAll(/<link\b[^>]*>/g)].map(match => {
  const tag = match[0];
  const rel = (tag.match(/\brel=["']([^"']+)["']/i) || [])[1] || '';
  const href = (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] || '';
  return rel.toLowerCase() === 'stylesheet' ? href : '';
}).filter(href => href.startsWith('./'));
const preloadRefs = [...html.matchAll(/<link\b[^>]*rel=["']preload["'][^>]*>/gi)].map(match => (match[0].match(/\bhref=["']([^"']+)["']/i) || [])[1] || '');
const cacheVersion = Number((sw.match(/const CACHE = 'study-os-shell-v(\d+)'/) || [])[1] || 0);
const registrationVersion = Number((cloud.match(/sw\.js\?v=(\d+)/) || [])[1] || 0);

const scriptOrder = [
  'answer-sheet-core-v146.js?v=146',
  'study-space-core-v122.js?v=122',
  'study-os-ui-controls-v122.js?v=122',
  'cloud-sync.js?v=142',
  'study-os-ui-late-v122.js?v=122'
];
for (let i = 1; i < scriptOrder.length; i++) {
  assert.ok(scriptRefs.indexOf('./' + scriptOrder[i - 1]) < scriptRefs.indexOf('./' + scriptOrder[i]), 'script execution order changed');
}
const styleOrder = [
  'study-os-inline-shell-v124.css?v=124','spatial-ui-v1.css?v=1','study-os-inline-theme-v124.css?v=124',
  'study-os-inline-atelier-v124.css?v=124','study-os-inline-edge-v124.css?v=124','study-os-layer-v121.css?v=121',
  'study-os-v93.css?v=95','ui-redesign-v1.css?v=1','ui-quality-v2.css?v=2','ui-quality-v3.css?v=3',
  'ui-quality-v4.css?v=4','ui-quality-v5.css?v=5','ui-quality-v6.css?v=6','ui-quality-v7.css?v=7','ui-quality-v8.css?v=8',
  'spatial-ui-v2.css?v=99','dashboard-v106.css?v=120','study-os-inline-tail-v124.css?v=124','study-os-v115-repair.css?v=116','study-os-mobile-v126.css?v=126','study-os-refresh-v127.css?v=127','study-os-mobile-v129.css?v=129','study-os-polish-v131.css?v=131','study-os-polish-v134.css?v=134','study-os-navigation-v138.css?v=138','study-os-polish-v137.css?v=137','study-os-navigation-v141.css?v=141','study-os-liquid-glass-v143.css?v=143','study-os-test-center-v146.css?v=146'
];
let previousIndex = -1;
for (const ref of styleOrder) {
  const currentIndex = styleRefs.indexOf('./' + ref);
  assert.ok(currentIndex > previousIndex, 'stylesheet cascade order changed at ' + ref);
  previousIndex = currentIndex;
}
for (const ref of styleRefs) {
  assert.ok(preloadRefs.includes(ref), 'stylesheet should be preloaded: ' + ref);
  assert.ok(sw.includes("'" + ref + "'"), 'stylesheet missing from offline shell: ' + ref);
}
for (const ref of scriptRefs) {
  assert.ok(sw.includes("'" + ref + "'"), 'script missing from offline shell: ' + ref);
}
assert.ok(cacheVersion >= 130, 'offline shell cache must be updated for global refresh v127');
assert.equal(registrationVersion, cacheVersion, 'service-worker registration and shell cache must share a generation');
assert.equal((html.match(/<style\b/g) || []).length, 3, 'only the intentionally dynamic inline styles should remain');
console.log('Study OS v127 performance foundation checks passed');
