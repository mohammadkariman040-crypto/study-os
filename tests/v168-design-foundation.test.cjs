'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const tokens = JSON.parse(read('design-tokens-v168.json'));
const shell = read('study-os-app-shell-v161.js');
const html = read('index.html');
const core = read('study-space-core-v122.js');
const cloud = read('cloud-sync.js');

test('v168 project version marker is synchronized with its checkpoint', () => {
  assert.equal(read('VERSION.txt').trim(), 'Study OS v180 — Test Center Map, Foreground Routing & Persian Text Flow (QA build)');
  assert.match(read('STUDY-OS-CHECKPOINT-v168-FA.md'), /Study OS v168/);
});

test('design tokens are versioned and contain the official four-drop brand colors', () => {
  assert.equal(tokens.version, 'v168');
  assert.equal(tokens.brand.mark, 'study-os-four-drops.svg');
  for (const key of ['blue', 'violet', 'amber', 'teal']) {
    assert.match(tokens.brand.colors[key], /^#[0-9A-Fa-f]{6}$/);
  }
});

test('design token breakpoints and touch target are valid and ordered', () => {
  const b = tokens.breakpointsPx;
  assert.ok(b.phoneMax < b.tabletPortraitMax);
  assert.ok(b.tabletPortraitMax < b.tabletLandscapeMax);
  assert.ok(b.tabletLandscapeMax < b.desktopMin);
  assert.ok(tokens.touchTargetMinPx >= 44);
  assert.equal(tokens.layout.persistentHeader, true);
  assert.equal(tokens.layout.autoHideHeader, false);
  assert.equal(tokens.layout.testCenter.globalHeaderPersistent, true);
  assert.equal(tokens.layout.testCenter.duplicateLocalHeader, false);
  assert.equal(tokens.layout.testCenter.lightingEffects, false);
});

test('the shell route registry retains all public and internal Study OS destinations', () => {
  for (const id of [
    'home', 'test-center', 'library', 'timer', 'planning', 'calendar', 'tasks',
    'review', 'study-assistant', 'reports', 'music', 'cloud-space', 'management',
    'settings', 'manual-entry'
  ]) {
    assert.match(shell, new RegExp(`id: "${id}"`), `missing route: ${id}`);
  }
});

test('Test Center remains on-demand and is not executed from the initial HTML shell', () => {
  assert.doesNotMatch(html, /<script[^>]+src=["'][^"']*answer-sheet-core-v146\.js/i);
  assert.match(shell, /id: "test-center"[^\n]*critical: true/);
  assert.match(shell, /answer-sheet-core-v146\.js\?v=167/);
});

test('the three academic storage preferences remain present in the current core', () => {
  for (const key of ['pasokhBargDigitalV2', 'pasokhBargStudyOS_v2', 'pasokhBargLiveCorrectMode']) {
    assert.ok(core.includes(key), `missing storage key: ${key}`);
  }
});

test('Cloud Sync remains limited to the two academic data stores', () => {
  assert.match(cloud, /var DATA_KEYS = \['pasokhBargDigitalV2', 'pasokhBargStudyOS_v2'\]/);
});

test('the official four-drop mark remains wired into the application launcher and shell', () => {
  assert.ok((html.match(/study-os-four-drops\.svg/g) || []).length >= 2);
});
