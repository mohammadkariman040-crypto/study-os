const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'ui-quality-v5.base-v159.css'), 'utf8');
const reviewCss = fs.readFileSync(path.join(root, 'review-module-v155.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('v5 typography layer is included after responsive and touch quality layers', () => {
  const bodyClose = html.indexOf('</body>');
  assert.ok(html.indexOf('ui-quality-v3.css') < html.indexOf('ui-quality-v4.css'));
  assert.ok(html.indexOf('ui-quality-v4.css') < html.indexOf('ui-quality-v5.base-v159.css'));
  assert.ok(html.indexOf('ui-quality-v5.base-v159.css') < bodyClose);
});

test('repeated dashboard and review instructions are removed without hiding useful empty states', () => {
  assert.match(css, /\.home-head > div > p\s*\{\s*display: none/);
  assert.match(reviewCss, /\.review-hero-copy > p/);
  assert.match(reviewCss, /\.review-controls-v53 > \.section-head > small/);
  assert.doesNotMatch(css, /review-empty-v53/);
});

test('secondary form text receives a readable minimum and weekday labels remain compact', () => {
  assert.match(css, /#sPanel small,[\s\S]*font-size: 11px !important/);
  assert.match(css, /#sPanel label,[\s\S]*font-size: 11px !important/);
  assert.match(css, /#sPanel \.day-name\s*\{\s*font-size: 10\.5px/);
});

test('privacy and security explanations are not targeted for hiding', () => {
  assert.doesNotMatch(css, /v93-consent|privacy|security|admin.*p/);
});
