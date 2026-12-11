const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('v120 uses the original four-drop mark throughout the active app', () => {
  const html = read('index.html');
  const js = read('dashboard-v106.js');
  const css = read('dashboard-v106.css');
  for (const source of [html, js, css]) {
    assert.ok(source.includes('study-os-four-drops.svg?v=120'));
    assert.ok(!source.includes('study-os-symbol-v118.png'));
    assert.ok(!source.includes('study-os-logo-round.png'));
  }
  assert.ok(html.includes('favicon-v106.svg?v=120'));
  assert.ok(html.includes('apple-touch-icon.png?v=120'));
});

test('v120 PWA manifest has matching SVG and PNG four-drop icons', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.lang, 'fa');
  assert.equal(manifest.dir, 'rtl');
  const svg = manifest.icons.find(icon => icon.type === 'image/svg+xml');
  const png = manifest.icons.find(icon => icon.type === 'image/png');
  assert.ok(svg); assert.ok(png);
  assert.equal(svg.src, 'study-os-four-drops.svg?v=120');
  assert.equal(svg.sizes, 'any');
  assert.equal(png.src, 'study-os-symbol-v120.png?v=120');
  assert.equal(png.sizes, '192x192');
  assert.equal(png.purpose, 'any maskable');
  for (const icon of manifest.icons) {
    const file = icon.src.split('?')[0];
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
  const image = fs.readFileSync(path.join(root, 'study-os-symbol-v120.png'));
  assert.equal(image.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16), 192);
  assert.equal(image.readUInt32BE(20), 192);
});

test('v120 Service Worker precaches existing, unique identity and shell assets', () => {
  const sw = read('sw.js');
  assert.ok(/const CACHE = 'study-os-shell-v\d+'/.test(sw));
  const assets = [...sw.matchAll(/^\s*'\.\/([^']+)'[,]?$/gm)].map(match => match[1].split('?')[0]);
  assert.equal(new Set(assets).size, assets.length);
  assert.equal(assets.length, 102, 'v187 adds one experience stylesheet and two unique vector artworks to the offline shell');
  for (const asset of assets) assert.ok(fs.existsSync(path.join(root, asset)), asset);
});

test('v120 script and manifest cache versions are aligned', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const cloud = read('cloud-sync.js');
  for (const token of ['manifest.webmanifest?v=120','cloud-sync.js?v=142','dashboard-v106.js?v=178']) {
    assert.ok(html.includes(token), token);
    assert.ok(sw.includes(token), token);
  }
  assert.ok(html.includes('dashboard-v106.base-v161.css?v=161'));
  assert.ok(sw.includes('dashboard-v106.base-v161.css?v=161'));
  assert.ok(html.includes('tasks-module-v159.css') === false, 'Tasks CSS must not be loaded in the initial HTML');
  assert.ok(sw.includes("'./tasks-module-v159.css?v=181'"));
  const shellVersion = Number((sw.match(/const CACHE = 'study-os-shell-v(\d+)'/) || [])[1] || 0);
  const registrationVersion = Number((cloud.match(/sw\.js\?v=(\d+)/) || [])[1] || 0);
  assert.ok(shellVersion >= 124);
  assert.equal(registrationVersion, shellVersion);
});

test('v120 legacy icon aliases no longer contain the former book artwork', () => {
  const mark = read('study-os-mark.svg');
  const app = read('app-icon-v108.svg');
  const favicon = read('favicon-v108.svg');
  assert.ok(mark.includes('url(#blue)') && mark.includes('url(#violet)') && mark.includes('url(#amber)') && mark.includes('url(#teal)'));
  assert.ok(app.includes('url(#blue)') && app.includes('url(#violet)') && app.includes('url(#amber)') && app.includes('url(#teal)'));
  assert.ok(!favicon.includes('open-book') && favicon.includes('url(#blue)'));
});
