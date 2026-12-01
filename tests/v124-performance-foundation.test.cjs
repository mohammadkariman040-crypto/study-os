'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const cloud = read('cloud-sync.js');

const scriptRefs = [...html.matchAll(/<script\\b[^>]*\\bsrc=["']([^"']+)["'][^>]*>/g)].map(match => match[1]);
const styleRefs = [...html.matchAll(/<link\\b[^>]*>/g)].map(match => {
  const tag = match[0];
  const rel = (tag.match(/\\brel=["']([^"']+)["']/i) || [])[1] || '';
  const href = (tag.match(/\\bhref=["']([^"']+)["']/i) || [])[1] || '';
  return rel.toLowerCase() === 'stylesheet' ? href : '';
}).filter(href => href.startsWith('./'));
const preloadRefs = [...html.matchAll(/<link\\b[^>]*rel=["']preload["'][^>]*>/gi)].map(match => (match[0].match(/\\bhref=["']([^"']+)["']/i) || [])[1] || '');
const cacheVersion = Number((sw.match(/const CACHE = 'study-os-shell-v(\\d+)'/) || [])[1] || 0);
const registrationVersion = Number((cloud.match(/sw\\.js\\?v=(\\d+)/) || [])[1] || 0);

const scriptOrder = [
  'answer-sheet-core-v122.js?v=122',
  'study-space-core-v122.js?v=122',
  'study-os-ui-controls-v122.js?v=122',
  'cloud-sync.js?v=120',
  'study-os-ui-late-v122.js?v=122'
];
for (let i = 1; i < scriptOrder.length; i++) {
  assert.ok(scriptRefs.indexOf('./' + scriptOrder[i - 1]) < scriptRefs.indexOf('./' + scriptOrder[i]), 'script execution order changed');
}
const styleOrder = [
  'study-os-inline-shell-v124.css?v=124',
  'spatial-ui-v1.css?v=1',
  'study-os-inline-theme-v124.css?v=124',
  'study-os-inline-atelier-v124.css?v=124',
  'study-os-inline-edge-v124.css?v=124',
  'study-os-layer-v121.css?v=121',
  'study-os-inline-tail-v124.css?v=124',
  'study-os-v115-repair.css?v=116'
];
for (let i = 0; i < styleOrder.length; i++) {
  assert.equal(styleRefs[i], './' + styleOrder[i], 'stylesheet cascade order changed');
  assert.ok(preloadRefs.includes('./' + styleOrder[i]), 'stylesheet should be preloaded: ' + styleOrder[i]);
  assert.ok(sw.includes("'" + './' + styleOrder[i] + "'"), 'stylesheet missing from offline shell: ' + styleOrder[i]);
}
for (const ref of scriptRefs) {
  assert.ok(sw.includes("'" + ref + "'"), 'script missing from offline shell: ' + ref);
}
assert.ok(cacheVersion >= 124, 'offline shell cache must be updated');
assert.equal(registrationVersion, cacheVersion, 'service-worker registration and shell cache must share a generation');
assert.equal((html.match(/<style\\b/g) || []).length, 3, 'only the intentionally dynamic inline styles should remain');
console.log('Study OS v124 performance foundation checks passed');
