const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('v118 uses the selected four-colour mark in the shell and dashboard', () => {
  const html = read('index.html');
  const js = read('dashboard-v106.js');
  const css = read('dashboard-v106.css');
  for (const source of [html, js, css]) {
    assert.ok(source.includes('study-os-symbol-v118.png?v=118'));
    assert.ok(!source.includes('study-os-four-drops.svg?v=115'));
  }
  assert.ok(html.includes('os-brand-banner-v118'));
  assert.ok(html.includes('rel="apple-touch-icon" href="study-os-symbol-v118.png"'));
});

test('v118 PWA manifest points to the matching maskable 192px PNG icon', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.lang, 'fa');
  assert.equal(manifest.dir, 'rtl');
  assert.deepEqual(manifest.icons.map(icon => icon.sizes), ['192x192']);
  const icon = manifest.icons[0];
  assert.equal(icon.src, 'study-os-symbol-v118.png');
  assert.equal(icon.type, 'image/png');
  assert.equal(icon.purpose, 'any maskable');
  const data = fs.readFileSync(path.join(root, icon.src));
  assert.equal(data.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(data.readUInt32BE(16), 192);
  assert.equal(data.readUInt32BE(20), 192);
});

test('v118 Service Worker precaches existing, unique shell assets', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes('study-os-shell-v118'));
  const assets = [...sw.matchAll(/^\s*'\.\/([^']+)'[,]?$/gm)].map(match => match[1].split('?')[0]);
  assert.equal(new Set(assets).size, assets.length);
  for (const asset of assets) assert.ok(fs.existsSync(path.join(root, asset)), asset);
});

test('v118 script and manifest cache versions are aligned', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const cloud = read('cloud-sync.js');
  for (const token of ['manifest.webmanifest?v=118','cloud-sync.js?v=118','dashboard-v106.css?v=118','dashboard-v106.js?v=118']) {
    assert.ok(html.includes(token), token);
    assert.ok(sw.includes(token), token);
  }
  assert.ok(cloud.includes("register('./sw.js?v=118'"));
});

test('v118 logo image is the user-selected custom symbol', () => {
  const image = fs.readFileSync(path.join(root, 'study-os-symbol-v118.png'));
  assert.equal(image.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16), 192);
  assert.equal(image.readUInt32BE(20), 192);
});
