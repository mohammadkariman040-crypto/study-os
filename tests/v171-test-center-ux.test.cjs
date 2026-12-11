'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');

test('v171 Test Center UX assets remain lazy and ordered after the existing owner module', () => {
  const shell = read('study-os-app-shell-v161.js');
  const sw = read('sw.js');
  const html = read('index.html');
  assert.match(shell, /id:\s*["']test-center["'][\s\S]*?styles:\s*\[[^\]]*study-os-test-center-v146\.css\?v=167[^\]]*study-os-test-center-v171\.css\?v=171/);
  assert.match(shell, /scripts:\s*\[[^\]]*answer-sheet-core-v146\.js\?v=167[^\]]*test-center-ux-v171\.js\?v=180/);
  assert.ok(sw.includes("'./study-os-test-center-v171.css?v=171'"));
  assert.ok(sw.includes("'./test-center-ux-v171.js?v=180'"));
  for (const file of ['study-os-test-center-v171.css', 'test-center-ux-v171.js']) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), `${file} exists`);
  }
  assert.doesNotMatch(html, /<script[^>]+src=["']\.\/test-center-ux-v171\.js/);
  assert.doesNotMatch(html, /<link[^>]+rel=["']stylesheet["'][^>]+href=["']\.\/study-os-test-center-v171\.css/);
});

test('v171 UX layer maps question visual states without creating an alternate data store', () => {
  const document = {
    readyState: 'complete',
    getElementById: () => null,
    querySelector: () => null,
    addEventListener: () => {}
  };
  const window = { addEventListener: () => {}, requestAnimationFrame: fn => fn(), matchMedia: () => ({ matches: true }) };
  const context = { window, document, Promise, Object, Array, Number, String, Boolean, Map, Set, console };
  vm.runInNewContext(read('test-center-ux-v171.js'), context, { filename: 'test-center-ux-v171.js' });
  const api = window.StudyOSTestCenterUXV171;
  assert.ok(api);
  assert.equal(api.version, '180.0.0');
  const card = {
    classList: { contains: key => ['wrong', 'marked-for-review', 'important'].includes(key) },
    querySelector: selector => selector === '.opt.selected' ? {} : selector === '.opt.answer-wrong' ? {} : null
  };
  const state = api.stateOf(card);
  assert.equal(state.answered, true);
  assert.equal(state.blank, false);
  assert.equal(state.wrong, true);
  assert.equal(state.marked, true);
  assert.equal(state.important, true);
  assert.equal(state.correct, false);
  assert.doesNotMatch(read('test-center-ux-v171.js'), /localStorage|sessionStorage|indexedDB|pasokhBargStudyOS_v2/);
  assert.match(read('test-center-ux-v171.js'), /changed\.includes\('pasokhBargDigitalV2'\)/);
  assert.match(read('test-center-ux-v171.js'), /studyos:test-center:data-changed/);
});

test('v171 answer sheet has touch-sized choices, mobile layouts and reduced-motion support', () => {
  const css = read('study-os-test-center-v171.css');
  assert.match(css, /#answerWorkspace\.tc-v171-workspace #questions \.opt\{[^}]*min-height:42px/);
  assert.match(css, /@media\(max-width:600px\)[\s\S]*?#answerWorkspace\.tc-v171-workspace #questions\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /@media\(max-width:360px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /\.tc-v171-question-map/);
});

test('v171 exposes focus, pressed state, question navigation and fullscreen state accessibly', () => {
  const js = read('test-center-ux-v171.js');
  const css = read('study-os-test-center-v171.css');
  assert.match(js, /aria-pressed/);
  assert.match(js, /aria-current/);
  assert.match(js, /aria-live/);
  assert.match(js, /data-target-question/);
  assert.match(js, /card\.focus/);
  assert.match(js, /syncWorkspaceState/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /tc-v171-keyboard-help/);
});

test('v171 keyboard help matches the existing answer sheet shortcut handler', () => {
  const ux = read('test-center-ux-v171.js');
  const core = read('answer-sheet-core-v146.js');
  for (const token of ["['۱ تا ۴', 'ثبت گزینه']", "['Space', 'سؤال بعدی']", "['←', 'سؤال بعدی']", "['→', 'سؤال قبلی']", "['I', 'علامت مهم']", "['O', 'برای مرور']", "['Delete', 'پاک‌کردن پاسخ']", "['Esc', 'خروج از تمام‌صفحه']"]) {
    assert.ok(ux.includes(token), `help includes ${token}`);
  }
  for (const token of ["rawKey===' '||code==='Space'", "isLeft=rawKey==='arrowleft'", "isRight=rawKey==='arrowright'", "rawKey==='delete'", "rawKey==='backspace'", "rawKey==='i'", "rawKey==='o'"]) {
    assert.ok(core.includes(token), `existing core handles ${token}`);
  }
});

test('v171 keeps existing storage, cloud and server contracts untouched', () => {
  const core = read('answer-sheet-core-v146.js');
  const cloud = read('cloud-sync.js');
  const config = read('supabase/config.toml');
  const manifest = read('manifest.webmanifest');
  assert.ok(core.includes("const STORE='pasokhBargDigitalV2'"));
  assert.ok(core.includes('StudyOSStudyServicesV167?.testCenter?.commands'));
  assert.ok(cloud.includes('pasokhBargDigitalV2'));
  assert.ok(cloud.includes('pasokhBargStudyOS_v2'));
  assert.ok(config.length > 0);
  assert.ok(manifest.includes('Study OS'));
  assert.equal(read('VERSION.txt').trim(), 'Study OS v186 — Figma-aligned responsive design, daily motivation and account reactivation UX');
});
