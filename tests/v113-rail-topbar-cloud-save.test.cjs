'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const cloud = fs.readFileSync(path.join(root, 'cloud-sync.js'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/202611300001_fix_sync_save_updated_at_ambiguity.sql'), 'utf8');

test('transparent vector identity replaces bitmap marks inside the interface', () => {
  assert.match(html, /study-os-mark\.svg\?v=113/);
  assert.doesNotMatch(html, /<img[^>]+src="study-os-symbol-v112\.png\?v=112"/);
  assert.match(html, /background:transparent url\("\.\/study-os-mark\.svg\?v=113"\)/);
});

test('section rail uses its own section icons and does not repeat the brand mark', () => {
  const start = html.indexOf('<nav aria-label="بخش‌ها"');
  const end = html.indexOf('</nav>', start);
  assert.ok(start >= 0 && end > start);
  const rail = html.slice(start, end);
  assert.doesNotMatch(rail, /study-os-mark\.svg|study-os-symbol/);
  assert.equal((rail.match(/class="rail-svg"/g) || []).length, 6);
  for (const section of ['dash', 'planner', 'tasks', 'stopwatch', 'reports', 'review']) {
    assert.match(rail, new RegExp('data-tab="' + section + '"'));
  }
});

test('desktop section drawer closes when pointer leaves; touch still has explicit dismissal', () => {
  assert.match(html, /function scheduleNavAutoCloseV113/);
  assert.match(html, /navRailV113\.addEventListener\('pointerleave'/);
  assert.match(html, /\$\('osNavBackdrop'\)\.onclick=\(\)=>setNavOpen\(false\)/);
  assert.match(html, /document\.querySelectorAll\('#sTabs \[data-tab\]'\)\.forEach/);
});

test('top bar has one direction-aware controller without competing v65 hide timer', () => {
  const v65Start = html.indexOf('<script id="study-os-v65-edge-dock-controller">');
  const v65End = html.indexOf('</script>', v65Start);
  const v65 = html.slice(v65Start, v65End);
  const v68Start = html.indexOf('<script id="study-os-v68-topbar-auto-hide">');
  const v68End = html.indexOf('</script>', v68Start);
  const v68 = html.slice(v68Start, v68End);
  assert.doesNotMatch(v65, /hideTopbarSoon|os-topbar-hidden-v65/);
  assert.match(v68, /delta>1/);
  assert.match(v68, /delta<-1/);
  assert.match(v68, /os-topbar-hidden-v68/);
  assert.match(v68, /bar\.addEventListener\('focusin'/);
});

test('Service Worker cache identity and registration are refreshed together', () => {
  assert.match(sw, /study-os-shell-v113/);
  assert.match(sw, /study-os-mark\.svg\?v=113/);
  assert.match(cloud, /sw\.js\?v=113/);
});

test('sync-save update qualifies the timestamp column to avoid output-variable ambiguity', () => {
  assert.match(migration, /UPDATE public\.study_os_sync AS sync_row/i);
  assert.match(migration, /sync_row\.updated_at\s*=\s*p_expected_updated_at/i);
  assert.doesNotMatch(migration, /WHERE\s+user_id\s*=\s*v_user_id\s+AND\s+updated_at\s*=\s*p_expected_updated_at/i);
});
