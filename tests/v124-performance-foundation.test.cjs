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
  'study-space-core-v122.js?v=167',
  'study-os-ui-controls-v122.js?v=122',
  'cloud-sync.js?v=142',
  'study-os-ui-late-v122.js?v=122'
];
for (let i = 1; i < scriptOrder.length; i++) {
  assert.ok(scriptRefs.indexOf('./' + scriptOrder[i - 1]) < scriptRefs.indexOf('./' + scriptOrder[i]), 'script execution order changed');
}
const styleOrder = [
  'study-os-inline-shell-v124.base-v155.css?v=155','spatial-ui-v1.base-v159.css?v=159','study-os-inline-theme-v124.base-v159.css?v=159',
  'study-os-inline-atelier-v124.base-v155.css?v=155','study-os-inline-edge-v124.base-v155.css?v=155',
  'study-os-v93.base-v161.css?v=161','ui-redesign-v1.base-v155.css?v=155','ui-quality-v2.base-v155.css?v=155','ui-quality-v3.css?v=3',
  'ui-quality-v4.css?v=4','ui-quality-v5.base-v159.css?v=159','ui-quality-v6.css?v=6','ui-quality-v7.base-v155.css?v=155','ui-quality-v8.base-v159.css?v=159',
  'spatial-ui-v2.css?v=99','dashboard-v106.base-v161.css?v=161','study-os-inline-tail-v124.css?v=124','study-os-v115-repair.base-v155.css?v=155','study-os-mobile-v126.base-v155.css?v=155','study-os-refresh-v127.base-v155.css?v=155','study-os-mobile-v129.css?v=129','study-os-polish-v131.css?v=131','study-os-polish-v134.css?v=134','study-os-navigation-v138.css?v=138','study-os-polish-v137.css?v=137','study-os-navigation-v141.css?v=141','study-os-liquid-glass-v143.css?v=143'
];
let previousIndex = -1;
for (const ref of styleOrder) {
  const currentIndex = styleRefs.indexOf('./' + ref);
  assert.ok(currentIndex > previousIndex, 'stylesheet cascade order changed at ' + ref);
  previousIndex = currentIndex;
}
const lateSpatialV1 = styleRefs.lastIndexOf('./spatial-ui-v1.base-v159.css?v=159');
assert.ok(lateSpatialV1 > styleRefs.indexOf('./study-os-inline-edge-v124.base-v155.css?v=155'), 'late spatial v1 cascade was lost');
assert.ok(lateSpatialV1 < styleRefs.indexOf('./study-os-v93.base-v161.css?v=161'), 'late spatial v1 cascade moved after v93');
assert.ok(!styleRefs.includes('./study-os-layer-v121.css?v=121'), 'duplicated 211 KB layer bundle must not be loaded');
assert.ok(!preloadRefs.includes('./study-os-layer-v121.css?v=121'), 'duplicated layer bundle must not be preloaded');
assert.ok(!sw.includes("'./study-os-layer-v121.css?v=121'"), 'duplicated layer bundle must not be precached');
assert.ok(html.includes('spatial-ui-v2.js?v=147') && sw.includes("'./spatial-ui-v2.js?v=147'"), 'optimized font loader must be versioned in the shell');
for (const ref of styleRefs) {
  assert.ok(preloadRefs.includes(ref), 'stylesheet should be preloaded: ' + ref);
  assert.ok(sw.includes("'" + ref + "'"), 'stylesheet missing from offline shell: ' + ref);
}
for (const ref of scriptRefs) {
  assert.ok(sw.includes("'" + ref + "'"), 'script missing from offline shell: ' + ref);
}
assert.ok(!scriptRefs.includes('./answer-sheet-core-v146.js?v=167'), 'Test Center code must not execute at startup');
assert.ok(!preloadRefs.includes('./answer-sheet-core-v146.js?v=167'), 'Test Center code must not be preloaded at startup');
assert.ok(sw.includes("'./answer-sheet-core-v146.js?v=167'"), 'Test Center must remain available offline');
assert.ok(cacheVersion >= 130, 'offline shell cache must be updated for global refresh v127');
assert.equal(registrationVersion, cacheVersion, 'service-worker registration and shell cache must share a generation');
assert.equal((html.match(/<style\b/g) || []).length, 3, 'only the intentionally dynamic inline styles should remain');
console.log('Study OS v127 performance foundation checks passed');
