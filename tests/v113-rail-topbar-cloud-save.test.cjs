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

test('v114 transparent logo and offline resources are versioned together', () => {
  assert.match(html, /study-os-symbol-v112\.png\?v=115/);
  assert.match(html, /study-os-symbol-v112\.png\?v=115/);
  assert.match(sw, /study-os-shell-v115/);
  assert.match(cloud, /sw\.js\?v=115/);
});

test('sync-save update qualifies the timestamp column to avoid output-variable ambiguity', () => {
  assert.match(migration, /UPDATE public\.study_os_sync AS sync_row/i);
  assert.match(migration, /sync_row\.updated_at\s*=\s*p_expected_updated_at/i);
  assert.doesNotMatch(migration, /WHERE\s+user_id\s*=\s*v_user_id\s+AND\s+updated_at\s*=\s*p_expected_updated_at/i);
});
