const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('v106 dashboard is loaded by the current v105 application shell', () => {
  const html = read('index.html');
  for (const token of ['dashboard-v106.css?v=114','dashboard-v106.js?v=114','cloud-sync.js?v=114','study-os-symbol-v114','study-os-symbol-v114','spatial-ui-v2.js?v=99']) {
    assert.ok(html.includes(token), 'Missing shell integration: ' + token);
  }
});

test('v106 keeps the current Study OS data model and report API', () => {
  const js = read('dashboard-v106.js');
  for (const token of ['pasokhBargStudyOS_v2','pasokhBargDigitalV2','Array.isArray(API.testRows)','id:"calendar",tab:"calendar"','studyOSQuickNoteV106']) {
    assert.ok(js.includes(token), 'Missing data or route integration: ' + token);
  }
  for (const id of ['planner','tasks','stopwatch','review','calendar','settings','assistant','admin','reports']) {
    assert.ok(js.includes('tab:"' + id + '"') || js.includes('id:"' + id + '"'), 'Missing native route: ' + id);
  }
  assert.ok(js.includes('id === "manual"'), 'External test registration must remain reachable inside the Test Center');
});

test('v114 app shell precaches its versioned assets and prism brand', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes('study-os-shell-v114'));
  assert.ok(sw.includes('cloud-sync.js?v=114'));
  for (const asset of [
    'dashboard-v106.css?v=114','dashboard-v106.js?v=114',
    'assets-v106/hero.svg','assets-v106/tile-test-center.svg','assets-v106/tile-library.svg',
    'assets-v106/tile-timer.svg','assets-v106/tile-planner.svg','assets-v106/tile-calendar.svg',
    'assets-v106/tile-tasks.svg','assets-v106/plan-plant.svg','assets-v106/daily-motivation.svg','assets-v106/tile-reports.svg','assets-v106/tile-assistant.svg','assets-v106/tile-admin.svg','assets-v106/tile-review.svg','assets-v106/tile-music.svg','assets-v106/tile-cloud.svg',
    'study-os-symbol-v114','study-os-symbol-v114','study-os-symbol-v114'
  ]) {
    assert.ok(sw.includes(asset), 'Not precached: ' + asset);
    assert.ok(fs.existsSync(path.join(ROOT, asset.split('?')[0])), 'Missing file: ' + asset);
  }
});

test('v114 uses the exact user emblem for the website and installed-app icon', () => {
  const html = read('index.html');
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const png = fs.readFileSync(path.join(ROOT, 'study-os-symbol-v114'));
  assert.deepEqual(Array.from(png.subarray(0,8)), [137,80,78,71,13,10,26,10]);
  assert.equal(png.readUInt32BE(16),192);
  assert.equal(png.readUInt32BE(20),192);
  assert.equal(png[25],6,'Installed-app PNG keeps transparent alpha');
  assert.ok(html.includes('study-os-symbol-v114?v=112'));
  assert.deepEqual([...new Set(manifest.icons.map(icon=>icon.src))], ['study-os-symbol-v114?v=112']);
  assert.ok(manifest.icons.every(icon=>icon.type==='image/png'&&icon.sizes==='192x192'));
  assert.ok(read('index.html').includes('apple-touch-icon" href="study-os-symbol-v114?v=112'));
  assert.ok(read('sw.js').includes('study-os-symbol-v114?v=112'));
  assert.doesNotMatch(read('index.html'), /favicon-(32|48)\\.png/);
  assert.doesNotMatch(read('sw.js'), /favicon-(32|48)\\.png|icon-(192|512)\\.png/);
  const v93 = read('study-os-v93.js');
  for (const fn of ['renderCalendar','renderManual','renderAssistant','renderAdmin','mountMusic']) {
    assert.ok(v93.includes('function ' + fn + '('), 'Missing existing feature module: ' + fn);
  }
});


test('v106 dashboard styles include RTL mirroring and responsive layouts', () => {
  const css = read('dashboard-v106.css');
  assert.ok(css.includes('html[dir="rtl"]'));
  assert.ok(css.includes('@media(max-width:900px)'));
  assert.ok(css.includes('@media(max-width:620px)'));
  let depth = 0;
  for (const ch of css) {
    if (ch === '{') depth++;
    if (ch === '}') depth--;
    assert.ok(depth >= 0, 'CSS closes a block before it opens');
  }
  assert.equal(depth, 0, 'CSS blocks must be balanced');
});


test('v114 keeps the workspace rail and suppresses the obsolete V67 navigation portal', () => {
  const css = read('dashboard-v106.css');
  assert.ok(css.includes('.v106-rail{position:fixed;'), 'The new V106 rail must remain available');
  const portalRule = css.slice(css.indexOf('body.study-os-active-v63 #studyNavPortalV67 {'));
  assert.ok(portalRule.slice(0, 180).includes('display:none!important;'),
    'The obsolete body-level V67 navigation portal must be hidden in the active workspace');
  assert.ok(css.includes('body:not(.study-os-active-v63) .v106-rail{display:none!important;}'),
    'The new rail must remain scoped to the active Study OS workspace');
  const html = read('index.html');
  assert.ok(html.includes('dashboard-v106.css?v=114'), 'The updated single-rail CSS must bypass the old browser cache');
  const sw = read('sw.js');
  assert.ok(sw.includes('study-os-shell-v114'), 'The service-worker cache must advance for installed clients');
  assert.ok(sw.includes('dashboard-v106.css?v=114'), 'The service worker must precache the corrected CSS URL');
});
