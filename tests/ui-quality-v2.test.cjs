const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'ui-quality-v2.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'ui-quality-v2.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('v2 quality layer is loaded after the integrated v1 redesign', () => {
  assert.match(html, /ui-redesign-v1\.js\?v=1[\s\S]*ui-quality-v2\.base-v155\.css\?v=155[\s\S]*ui-quality-v2\.js\?v=2/);
});

test('semantic icon metadata matches all primary and secondary destinations', () => {
  for (const name of ['home','calendar-days','list-checks','timer','chart-no-axes-combined','sparkles','calendar-range','clipboard-check','brain-circuit','shield-check']) {
    assert.ok(js.includes(`'${name}'`), `missing icon meaning ${name}`);
  }
  assert.match(css, /#studyOS \.rail-svg[\s\S]*stroke-linejoin: round/);
});

test('active navigation exposes current page to assistive technology', () => {
  assert.match(js, /setAttribute\('aria-current', 'page'\)/);
  assert.match(js, /removeAttribute\('aria-current'\)/);
});

test('page motion is triggered only by explicit navigation and reduced motion is respected', () => {
  assert.match(js, /button\[data-tab\]/);
  assert.match(css, /#studyOS #sPanel\.ui-page-change > :first-child/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('first-run guide has persistent local dismissal and does not reappear after dismissal', () => {
  assert.match(js, /studyOSOnboardingV2Done/);
  assert.match(js, /safeRead\(ONBOARDING_KEY\) === '1'/);
  assert.match(js, /safeWrite\(ONBOARDING_KEY, '1'\)/);
  assert.match(js, /study-os-active-v63/);
});

test('redundant visual copy is reduced but critical privacy/security copy is not removed', () => {
  assert.match(css, /\.v93-plan-note \{ display: none/);
  assert.match(css, /\.ui-settings-card > p/);
  assert.doesNotMatch(js, /v93AiConsent.*remove/);
  assert.doesNotMatch(js, /v93AiGuardianConsent.*remove/);
});

test('generic page-head explanations are hidden while dates and privacy context remain available', () => {
  assert.match(js, /function compactPageIntro/);
  assert.match(js, /تقویم شمسی\|تاریخچه روی همین دستگاه\|حریم خصوصی/);
  assert.match(js, /intro\.hidden = !retain/);
});

test('touch targets, safe areas and mobile input sizes receive explicit finishing rules', () => {
  assert.match(css, /@media \(pointer:coarse\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /font-size: 16px/);
});

test('v2 quality layer remains compatible with the current Persian RTL manifest and v161 shell cache', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(manifest.name, /محیط هوشمند مطالعه/);
  assert.equal(manifest.lang, 'fa');
  assert.equal(manifest.dir, 'rtl');
});
