const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const answerSheet = fs.readFileSync(path.join(root, 'answer-sheet-core-v146.js'), 'utf8');
const js = fs.readFileSync(path.join(root, 'ui-quality-v6.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'ui-quality-v6.css'), 'utf8');

test('v6 quality layer is included after v5', () => {
  assert.ok(html.indexOf('ui-quality-v5.css') < html.indexOf('ui-quality-v6.css'));
  assert.ok(html.indexOf('ui-quality-v6.css') < html.indexOf('ui-quality-v6.js'));
});

test('custom task blank title receives inline accessible validation', () => {
  assert.match(js, /customTaskTitleErrorV6/);
  assert.match(js, /عنوان کار را بنویس/);
  assert.match(js, /aria-live/);
  assert.match(js, /aria-invalid/);
});

test('custom planner task blank title receives inline accessible validation', () => {
  assert.match(js, /planCustomTitleErrorV6/);
  assert.match(js, /عنوان فعالیت را وارد کن/);
});

test('task deletion and bulk clear require explicit confirmation', () => {
  assert.match(js, /این کار از فهرست امروز حذف شود/);
  assert.match(js, /کار انجام‌شده حذف شوند/);
});

test('validation error styling remains legible in both themes', () => {
  assert.match(css, /ui-v6-inline-error/);
  assert.match(css, /:root\.dark/);
});


test('custom form accessibility state survives MutationObserver rerenders', () => {
  assert.match(js, /String\(!error\.hidden&&!!error\.textContent\.trim\(\)\)/);
  assert.doesNotMatch(js, /input\.setAttribute\('aria-invalid','false'\);\s*\}\s*function enhancePlanTitle/);
});

test('opening an exam preserves its subject and rebuilds book and chapter selectors', () => {
  const openExam = answerSheet.match(/function openExam\(id\)\{[\s\S]*?function activeExamById/);
  assert.ok(openExam, 'openExam function exists');
  assert.match(openExam[0], /\$\('subjectFilter'\)\.value=found\.book\.subject\|\|e\.subject\|\|'';renderSelectors\(\);\$\('bookSelect'\)\.value=found\.book\.id/);
  assert.match(openExam[0], /\$\('bookSelect'\)\.dispatchEvent\(new Event\('change'\)\);\$\('chapterSelect'\)\.value=found\.chapter\.id/);
  assert.doesNotMatch(openExam[0], /renderSelectors\(false\);\$\('bookSelect'\)/);
});
