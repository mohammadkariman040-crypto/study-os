'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const ux = read('test-center-ux-v171.js');
const mapCss = read('study-os-test-center-map-v180.css');
const globalCss = read('study-os-responsive-v175.css');
const shell = read('study-os-app-shell-v161.js');
const sw = read('sw.js');
const html = read('index.html');

test('question map assigns one primary colour state and keeps review/important flags secondary', () => {
  const document = { readyState: 'complete', getElementById: () => null, querySelector: () => null, addEventListener: () => {} };
  const window = { addEventListener: () => {}, requestAnimationFrame: fn => fn(), matchMedia: () => ({ matches: true }) };
  vm.runInNewContext(ux, { window, document, Promise, Object, Array, Number, String, Boolean, Map, Set, console });
  const stateOf = window.StudyOSTestCenterUXV171.stateOf;
  const makeCard = ({ selected = false, wrong = false, correct = false, marked = false, important = false } = {}) => ({
    classList: { contains: key => ({ wrong, 'answer-correct-state': correct, 'marked-for-review': marked, important }[key] || false) },
    querySelector: selector => ((selector.includes('selected') && selected) || (selector.includes('answer-wrong') && wrong)) ? {} : null
  });
  const answered = stateOf(makeCard({ selected: true }));
  assert.equal(answered.answered, true); assert.equal(answered.blank, false); assert.equal(answered.wrong, false);
  const blank = stateOf(makeCard());
  assert.equal(blank.answered, false); assert.equal(blank.blank, true);
  const wrong = stateOf(makeCard({ selected: true, wrong: true, marked: true, important: true }));
  assert.equal(wrong.answered, true); assert.equal(wrong.blank, false); assert.equal(wrong.wrong, true);
  assert.equal(wrong.marked, true); assert.equal(wrong.important, true);
  assert.match(ux, /chip\.dataset\.state = primaryState/);
  assert.match(ux, /primaryState = state\.wrong \? 'wrong' : state\.answered \? 'answered' : 'blank'/);
  assert.match(ux, /questionObserver = new MutationObserver\(scheduleRefresh\)/);
  assert.doesNotMatch(mapCss, /color-mix\(/);
  for (const state of ['answered', 'blank', 'wrong', 'marked', 'important']) {
    assert.ok(mapCss.includes(`data-state="${state}"`), `legend/style includes ${state}`);
  }
});

test('question map refreshes after answer/tick interactions and preserves direct navigation', () => {
  assert.match(ux, /grid\.addEventListener\('click',[\s\S]*?scheduleRefresh\(\)/);
  assert.match(ux, /data-target-question/);
  assert.match(ux, /card\.scrollIntoView/);
  assert.match(mapCss, /\.tc-v171-q-chip\[data-state="answered"\]/);
  assert.match(mapCss, /\.tc-v171-q-chip\[data-state="blank"\]/);
  assert.match(mapCss, /\.tc-v171-q-chip\[data-state="wrong"\]/);
});

test('Test Center route immediately removes the full-screen Home workspace from the foreground', () => {
  assert.match(read('dashboard-v106.js'), /if \(id === "test"\) \{ route="test"; setPageTheme\("test"\); hideWorkspace\(\); return; \}/);
  assert.match(globalCss, /body\[data-v106-route="test"\] #studyOS\s*\{[^}]*display:\s*none\s*!important/);
  assert.match(globalCss, /visibility:\s*hidden !important/);
  assert.match(html, /study-os-responsive-v175\.css\?v=180/);
});

test('Persian UI text avoids anywhere wrapping that can split a word into stacked letters', () => {
  assert.match(globalCss, /word-break:\s*normal\s*!important/);
  assert.match(globalCss, /overflow-wrap:\s*break-word\s*!important/);
  assert.match(globalCss, /hyphens:\s*none\s*!important/);
  const repair = globalCss.slice(globalCss.lastIndexOf('/* Study OS v180'));
  assert.doesNotMatch(repair, /overflow-wrap:\s*anywhere/);
});

test('all initially loaded Persian UI styles avoid arbitrary anywhere wrapping', () => {
  const styleRefs = [...html.matchAll(/<link\b[^>]*>/gi)]
    .filter(([tag]) => /rel=[\"']stylesheet[\"']/i.test(tag))
    .map(([tag]) => (tag.match(/href=[\"']([^\"']+)/i) || [])[1])
    .filter(Boolean)
    .map(ref => ref.split('?')[0].replace(/^\.\//, ''));
  for (const file of styleRefs) {
    const css = read(file);
    assert.doesNotMatch(css, /overflow-wrap:\s*anywhere/i, `${file} must preserve word boundaries`);
  }
  assert.doesNotMatch(html, /overflow-wrap:\s*anywhere/i);
});

test('v180 route assets remain lazy where appropriate and all new files are precached', () => {
  const route = shell.match(/id: "test-center"[^\n]+/);
  assert.ok(route);
  assert.match(route[0], /study-os-test-center-map-v180\.css\?v=180/);
  assert.match(route[0], /test-center-ux-v171\.js\?v=180/);
  assert.ok(route[0].indexOf('study-os-test-center-map-v180.css') < route[0].indexOf('answer-sheet-core-v146.js'));
  assert.ok(sw.includes(`'./study-os-test-center-map-v180.css?v=180'`));
  assert.ok(fs.existsSync(path.join(ROOT, 'study-os-test-center-map-v180.css')));
  assert.ok(sw.includes("'./study-os-responsive-v175.css?v=180'"));
  assert.match(shell, /window\.StudyOSAppShellV180 = window\.StudyOSAppShellV148/);
  assert.ok(fs.existsSync(path.join(ROOT, 'study-os-responsive-v175.css')));
  assert.equal(read('VERSION.txt').trim(), 'Study OS v186 — Figma-aligned responsive design, daily motivation and account reactivation UX');
});
