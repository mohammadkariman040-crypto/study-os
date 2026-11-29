const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('v106 dashboard is loaded by the current v105 application shell', () => {
  const html = read('index.html');
  assert.match(html, /dashboard-v106\\.css\\?v=106/);
  assert.match(html, /dashboard-v106\\.js\\?v=106/);
  assert.match(html, /cloud-sync\\.js\\?v=106/);
  assert.match(html, /favicon-v106\\.svg/);
  assert.match(html, /study-os-mark\\.svg/);
  assert.match(html, /spatial-ui-v2\\.js\\?v=99/);
});

test('v106 keeps the current Study OS data model and report API', () => {
  const js = read('dashboard-v106.js');
  assert.match(js, /pasokhBargStudyOS_v2/);
  assert.match(js, /pasokhBargDigitalV2/);
  assert.match(js, /Array\\.isArray\\(API\\.testRows\\)/);
  assert.match(js, /id:"calendar",tab:"calendar"/); // The rail maps into the existing Jalali calendar module.
  assert.match(js, /studyOSQuickNoteV106/);
  for (const id of ['planner','tasks','stopwatch','review','calendar','manual','assistant','admin','reports']) {
    assert.ok(js.includes('tab:"' + id + '"') || js.includes('id:"' + id + '"'), 'Missing native route: ' + id);
  }
});

test('v106 app shell precaches its versioned assets and prism brand', () => {
  const sw = read('sw.js');
  assert.match(sw, /study-os-shell-v106/);
  assert.match(sw, /cloud-sync\\.js\\?v=106/);
  for (const asset of [
    'dashboard-v106.css?v=106','dashboard-v106.js?v=106',
    'assets-v106/hero.svg','assets-v106/tile-test-center.svg','assets-v106/tile-library.svg',
    'assets-v106/tile-timer.svg','assets-v106/tile-planner.svg','assets-v106/tile-calendar.svg',
    'assets-v106/tile-tasks.svg','assets-v106/plan-plant.svg','assets-v106/daily-motivation.svg',
    'study-os-mark.svg','favicon-v106.svg','app-icon-v106.svg'
  ]) {
    assert.ok(sw.includes(asset), 'Not precached: ' + asset);
    const pathOnly = asset.split('?')[0];
    assert.ok(fs.existsSync(path.join(ROOT, pathOnly)), 'Missing file: ' + pathOnly);
  }
});

test('v106 uses a single prism identity in install metadata and preserves native v105 modules', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.ok(manifest.icons.some(icon => icon.src === 'app-icon-v106.svg'));
  assert.ok(manifest.icons.some(icon => icon.src === 'favicon-v106.svg'));
  assert.match(read('study-os-mark.svg'), /linearGradient/);
  assert.match(read('index.html'), /apple-touch-icon.*app-icon-v106\\.svg/);
  assert.match(read('study-os-v93.js'), /function renderCalendar/);
  assert.match(read('study-os-v93.js'), /function renderManual/);
  assert.match(read('study-os-v93.js'), /function renderAssistant/);
  assert.match(read('study-os-v93.js'), /function renderAdmin/);
});
