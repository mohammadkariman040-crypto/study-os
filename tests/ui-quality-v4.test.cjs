const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'ui-quality-v4.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'ui-quality-v4.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('v3 and v4 responsive quality layers are included inside the document body in order', () => {
  const bodyClose = html.indexOf('</body>');
  const htmlClose = html.lastIndexOf('</html>');
  assert.ok(bodyClose > 0 && htmlClose > bodyClose, 'well-formed body/html close order');
  for (const token of ['ui-quality-v3.css', 'ui-quality-v3.js', 'ui-quality-v4.css', 'ui-quality-v4.js']) {
    assert.ok(html.indexOf(token) >= 0 && html.indexOf(token) < bodyClose, `${token} should load before </body>`);
  }
  assert.ok(html.indexOf('ui-quality-v3.js') < html.indexOf('ui-quality-v4.js'));
});

test('late-mounted music control remains in the navigation rail and avoids the More panel', () => {
  assert.match(js, /new MutationObserver/);
  assert.match(js, /byId\('v93MusicNavButton'\)/);
  assert.match(js, /nav\.insertBefore\(musicButton, railBottom \|\| null\)/);
  assert.match(js, /musicButton\.classList\.remove\('ui-more-music'\)/);
  assert.match(js, /uiV4Bound/);
  assert.doesNotMatch(js, /focusSlot\.appendChild\(musicButton\)/);
});

test('selecting music closes More and the cloud panel so the music dialog remains topmost', () => {
  assert.match(js, /window\.setTimeout\(closeMore, 0\)/);
  assert.match(js, /studyOSMoreBackdrop/);
  assert.match(js, /sosCloudPanel/);
  assert.match(js, /setAttribute\('aria-expanded', 'false'\)/);
});

test('media-dialog controls remain touch friendly and form fields avoid mobile auto-zoom', () => {
  assert.match(css, /\.v93-media-dialog input,[\s\S]*font-size: 16px !important/);
  assert.match(css, /\.v93-media-dialog button \{ min-height: 44px/);
  assert.match(css, /\.v93-media-dialog \.v93-icon-action \{ width: 44px/);
  assert.match(css, /\.v93-media-dialog \.v93-icon-action \{[\s\S]*width: 40px/);
});

test('answer-sheet header book and settings actions have 44px mobile hit boxes', () => {
  assert.match(css, /#mobileBooksToggle,[\s\S]*#uiSettingsGearAnswer/);
  assert.match(css, /width: 44px !important; min-width: 44px !important/);
  assert.match(css, /height: 44px !important; min-height: 44px !important/);
});

test('report export labels provide a large hit area while native checkbox indicators stay compact', () => {
  assert.match(css, /#reportBody \.export-fields label[\s\S]*min-height: 44px !important/);
  assert.match(css, /input\[type="checkbox"\][\s\S]*width: 18px !important/);
});

test('release manifest identifies the Persian RTL edition and the service-worker shell moves to v161', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(manifest.name, /محیط هوشمند مطالعه/);
  assert.equal(manifest.lang, 'fa');
  assert.equal(manifest.dir, 'rtl');
});

test('answer-sheet library controls preserve 44px touch targets on portrait and landscape tablets', () => {
  assert.match(css, /html\.sos-device-tablet #sidebarPanel input[\s\S]*min-height:44px !important; font-size:16px !important/);
  assert.match(css, /html\.sos-device-tablet #sidebarPanel button:not\(\.delete-category\)[\s\S]*min-height:44px !important/);
  assert.match(css, /#collapseSidebar[\s\S]*flex-basis:44px !important/);
  assert.match(css, /#studyOSBtn\.study-launch-inline-v63[\s\S]*width:auto !important/);
});

test('media dialog close button scales to 44px for touch and 40px for desktop pointer', () => {
  assert.match(css, /@media \(pointer: coarse\)[\s\S]*\.v93-media-dialog \.v93-icon-action[\s\S]*width:44px !important/);
  assert.match(css, /\.v93-media-dialog \.v93-icon-action \{[\s\S]*width: 40px !important/);
});
