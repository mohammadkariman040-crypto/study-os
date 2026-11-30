'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : (pb <= pc ? b : c);
}
function decodeRgbaPng(file) {
  const buffer = fs.readFileSync(file);
  assert.equal(buffer.toString('hex', 0, 8), '89504e470d0a1a0a', 'valid PNG signature');
  let offset = 8, width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idat = [];
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const start = offset + 8, end = start + length;
    assert.ok(end + 4 <= buffer.length, 'PNG chunk remains inside the file');
    if (type === 'IHDR') {
      width = buffer.readUInt32BE(start);
      height = buffer.readUInt32BE(start + 4);
      bitDepth = buffer[start + 8];
      colorType = buffer[start + 9];
    } else if (type === 'IDAT') {
      idat.push(buffer.subarray(start, end));
    } else if (type === 'IEND') break;
    offset = end + 4;
  }
  assert.equal(bitDepth, 8, '8-bit channel data');
  assert.equal(colorType, 6, 'RGBA PNG with a real alpha channel');
  const stride = width * 4;
  const packed = zlib.inflateSync(Buffer.concat(idat));
  const pixels = Buffer.alloc(height * stride);
  let input = 0;
  for (let y = 0; y < height; y++) {
    const filter = packed[input++];
    const row = y * stride, previous = row - stride;
    for (let x = 0; x < stride; x++) {
      const raw = packed[input++];
      const left = x >= 4 ? pixels[row + x - 4] : 0;
      const above = y > 0 ? pixels[previous + x] : 0;
      const upperLeft = y > 0 && x >= 4 ? pixels[previous + x - 4] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = above;
      else if (filter === 3) predictor = Math.floor((left + above) / 2);
      else if (filter === 4) predictor = paeth(left, above, upperLeft);
      else if (filter !== 0) throw new Error('Unsupported PNG row filter: ' + filter);
      pixels[row + x] = (raw + predictor) & 255;
    }
  }
  return { width, height, pixels };
}

test('the original Study OS symbol keeps its exact artwork and has a transparent exterior', () => {
  const file = path.join(root, 'study-os-symbol-v112.png');
  const { width, height, pixels } = decodeRgbaPng(file);
  assert.equal(width, 384);
  assert.equal(height, 384);
  const alphaAt = (x, y) => pixels[(y * width + x) * 4 + 3];
  for (const [x, y] of [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]]) {
    assert.equal(alphaAt(x, y), 0, 'all exterior corners must be transparent');
  }
  let transparent = 0, visible = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] === 0) transparent++;
    else visible++;
  }
  assert.ok(transparent > 100000, 'the former black matte must be transparent');
  assert.ok(visible > 10000, 'the emblem artwork must remain visible');
});

test('all main brand placements and PWA metadata use the original transparent symbol', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const dashboard = fs.readFileSync(path.join(root, 'dashboard-v106.js'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const cloud = fs.readFileSync(path.join(root, 'cloud-sync.js'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.match(html, /study-os-symbol-v112\.png\?v=115/);
  assert.match(dashboard, /study-os-symbol-v112\.png\?v=115/);
  assert.doesNotMatch(html, /study-os-mark\.svg/);
  assert.doesNotMatch(dashboard, /study-os-mark\.svg/);
  assert.match(sw, /study-os-shell-v115/);
  assert.match(sw, /study-os-symbol-v112\.png\?v=115/);
  assert.match(cloud, /sw\.js\?v=115/);
  assert.ok(manifest.icons.every(icon => icon.src === 'study-os-symbol-v112.png?v=115'));
  assert.ok(manifest.icons.every(icon => icon.sizes === '384x384'));
});
