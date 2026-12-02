'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('study-os-liquid-glass-v143.css', 'utf8');
const js = fs.readFileSync('study-os-liquid-glass-v143.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const cloud = fs.readFileSync('cloud-sync.js', 'utf8');

test('v143 Liquid Glass assets are loaded at the end of the cascade and cached offline', () => {
  assert.ok(html.includes('<link rel="preload" as="style" href="./study-os-liquid-glass-v143.css?v=143">'));
  assert.ok(html.includes('<link rel="stylesheet" href="./study-os-liquid-glass-v143.css?v=143">'));
  assert.ok(html.includes('<script src="./study-os-liquid-glass-v143.js?v=143" defer></script>'));
  const styles = [...html.matchAll(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi)].map(m => m[0]);
  assert.ok(styles.at(-1).includes('study-os-liquid-glass-v143.css?v=143'));
  assert.ok(sw.includes("const CACHE = 'study-os-shell-v143'"));
  assert.ok(sw.includes("'./study-os-liquid-glass-v143.css?v=143'"));
  assert.ok(sw.includes("'./study-os-liquid-glass-v143.js?v=143'"));
  assert.ok(cloud.includes("navigator.serviceWorker.register('./sw.js?v=143'"));
});

test('Liquid Glass is opt-in, persistent, and controlled from Settings', () => {
  assert.ok(js.includes('studyOS.liquidGlass.v143'));
  assert.ok(js.includes('study-liquid-glass-v143'));
  assert.ok(js.includes('#sPanel .v108-settings-grid'));
  assert.ok(js.includes('data-v143-liquid-toggle'));
  assert.ok(js.includes('localStorage.setItem(KEY, enabled ? "on" : "off")'));
  assert.ok(js.includes('apply(read())'));
  assert.ok(!js.includes('localStorage.setItem(KEY, "on")'), 'theme must not enable itself by default');
});

test('Liquid Glass includes translucent materials, accessible motion and mobile fallback', () => {
  assert.ok(css.includes('backdrop-filter:blur'));
  assert.ok(css.includes('-webkit-backdrop-filter:blur'));
  assert.ok(css.includes('prefers-reduced-motion:reduce'));
  assert.ok(css.includes('@media(max-width:680px)'));
  assert.ok(css.includes('v143-liquid-toggle'));
});
