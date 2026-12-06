'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('study-os-mobile-v126.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const cloud = fs.readFileSync('cloud-sync.js', 'utf8');

test('v126 mobile layer remains preloaded and offline after the v127 global layer', () => {
  const ref = './study-os-mobile-v126.base-v155.css?v=155';
  const styles = [...html.matchAll(/<link\b[^>]*>/g)].map(m => {
    const tag = m[0];
    const rel = (tag.match(/\brel=["']([^"']+)["']/i) || [])[1] || '';
    const href = (tag.match(/\bhref=["']([^"']+)["']/i) || [])[1] || '';
    return rel.toLowerCase() === 'stylesheet' ? href : '';
  }).filter(Boolean);
  const preloads = [...html.matchAll(/<link\b[^>]*rel=["']preload["'][^>]*>/gi)].map(m => (m[0].match(/\bhref=["']([^"']+)["']/i) || [])[1] || '');
  assert.ok(styles.includes(ref), 'mobile overrides must follow the legacy cascade');
  assert.ok(styles.includes('./study-os-refresh-v127.base-v155.css?v=155'), 'v127 global layer must remain in the cascade');
  assert.equal(styles.at(-1), './study-os-responsive-v175.css?v=180', 'v175 responsive/accessibility layer must be the final cascade');
  assert.ok(styles.includes('./study-os-navigation-v169.css?v=169'), 'v169 navigation remains in the cascade before v175');
  assert.ok(preloads.includes('./study-os-refresh-v127.base-v155.css?v=155'));
  assert.ok(preloads.includes(ref), 'mobile stylesheet should be preloaded');
  assert.ok(sw.includes("'" + ref + "'"), 'mobile stylesheet should be part of the offline shell');
  assert.match(sw, /const CACHE = 'study-os-shell-v143'/);
  assert.ok(cloud.includes("sw.js?v=143"));
});

test('phone drawer respects RTL/LTR direction and iOS safe areas', () => {
  assert.match(css, /html\.sos-device-phone body > main > #sidebarPanel/);
  assert.match(css, /html\[dir="ltr"\]\.sos-device-phone/);
  assert.match(css, /env\(safe-area-inset-top/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /body > main\.sidebar-hidden > #sidebarPanel/);
  assert.match(css, /body > main:not\(\.sidebar-hidden\) > #sidebarPanel/);
  assert.match(css, /#showSidebar:not\(\.hidden\)/);
  assert.match(css, /body > main:not\(\.sidebar-hidden\)::before/);
});

test('answer cards use accessible two-column phone layout and touch-sized choices', () => {
  assert.match(css, /html\.sos-device-phone #questions,\s*html\.sos-device-phone #answerKey/);
  assert.match(css, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /#questions \.opt[\s\S]*?min-height: 44px/);
  assert.match(css, /#answerToolbar[\s\S]*?grid-template-columns: repeat\(2/);
});

test('fullscreen and mini-dock layouts account for dynamic viewport height', () => {
  assert.match(css, /#answerWorkspace\.answer-fullscreen[\s\S]*?height: 100dvh/);
  assert.match(css, /#answerWorkspace\.answer-mini-dock[\s\S]*?env\(safe-area-inset-bottom/);
  assert.match(css, /overscroll-behavior: contain/);
});

test('touch devices and reduced-motion preferences are respected', () => {
  assert.match(css, /@media \(hover: none\), \(pointer: coarse\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /font-size: 16px/);
});
