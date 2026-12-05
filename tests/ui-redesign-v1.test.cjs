const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'ui-redesign-v1.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'ui-redesign-v1.base-v155.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('responsive device profile is automatic and manual device picker is not exposed', () => {
  assert.match(js, /StudyOSDeviceProfileV85\?\.setMode\?\.\('auto'\)/);
  assert.match(js, /removeItem\('studyOSDeviceModeManualV85'\)/);
  assert.match(css, /#deviceProfileReselectV90,\s*#deviceProfilePickerV85\s*\{\s*display:\s*none\s*!important;/);
});

test('mobile navigation keeps five primary tabs and hides overflow choices', () => {
  for (const id of ['calendar', 'manual', 'reports', 'assistant', 'admin']) {
    assert.ok(css.includes(`#studyNavPortalV67 #sTabs button[data-tab="${id}"]`), `missing mobile overflow selector for ${id}`);
  }
  assert.match(css, /display:\s*none\s*!important;/);
  assert.match(js, /id: 'studyOSMoreToggle'/);
  assert.match(js, /\['reports', 'assistant', 'admin'\]/);
  assert.match(js, /\['calendar', 'manual'\]/);
});

test('music and advanced visual preferences stay outside the primary navigation', () => {
  assert.match(js, /\$\('uiMoreFocus'\)\?\.appendChild\(musicButton\)/);
  assert.match(js, /<summary>نورپردازی و جلوه‌های محیط<\/summary>/);
  assert.match(js, /\['osPrismPowerToggle', 'osMotionToggle', 'osPrismSettingsToggle'\]/);
});

test('settings provide system, light and dark themes while backup controls are retained', () => {
  for (const mode of ['system', 'light', 'dark']) assert.match(js, new RegExp(`data-ui-theme="${mode}"`));
  assert.match(js, /move\('sExport', dataTools\)/);
  assert.match(js, /move\('sRestore', dataTools\)/);
  assert.match(js, /StudyOSSetThemeMode\?\.\(button\.dataset\.uiTheme\)/);
});

test('mobile book drawer and overlays expose accessible expanded/hidden state', () => {
  assert.match(js, /mobile-book-open/);
  assert.match(js, /setAttribute\('aria-expanded', 'true'\)/);
  assert.match(js, /setAttribute\('aria-hidden', 'false'\)/);
  assert.match(css, /#mobileLibraryBackdrop/);
  assert.match(css, /#studyOSMoreBackdrop/);
});

test('legacy redesign layer remains present beneath the current v161 spatial override', () => {
  assert.match(html, /ui-redesign-v1\.base-v155\.css/);
  assert.match(html, /ui-redesign-v1\.js/);
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(manifest.name, /محیط هوشمند مطالعه/);
  assert.equal(manifest.lang, 'fa');
  assert.equal(manifest.dir, 'rtl');
});
