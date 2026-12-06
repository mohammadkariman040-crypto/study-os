'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const core = read('study-space-core-v122.js');
const tasks = read('tasks-module-v173.js');
const html = read('index.html');
const shell = read('study-os-app-shell-v161.js');
const sw = read('sw.js');

test('task-start sends task identity and date into the existing timer service', () => {
  assert.match(tasks, /taskId:\s*task\.id/);
  assert.match(tasks, /taskDate:\s*date/);
  assert.match(tasks, /planId:\s*task\.planId\s*\|\|\s*null/);
  assert.match(tasks, /targetSeconds:\s*linked\s*\?/);
});

test('active timer retains task identity and finished sessions retain the same source identity', () => {
  assert.match(core, /taskId:config\.taskId\|\|null,taskDate:config\.taskId\?String\(config\.taskDate\|\|selectedDate\):null/);
  assert.match(core, /taskId:t\.taskId\|\|null,taskDate:t\.taskId\?String\(t\.taskDate\|\|dateKey\(start\)\):null/);
  assert.match(core, /if\(t\.taskId\)applyTaskStudySessionV181\(t\.taskId,t\.taskDate\|\|dateKey\(start\),secs,end\.toISOString\(\),data\.tasks\)/);
});

test('task session progress helper accumulates real seconds, counts sessions and completes only an incomplete task', () => {
  const match = core.match(/function applyTaskStudySessionV181\([^\n]*\}/);
  assert.ok(match, 'task progress helper exists');
  const context = vm.createContext({ result: null });
  vm.runInContext(match[0] + '\nthis.apply = applyTaskStudySessionV181;', context);
  const buckets = {
    '2026-12-06': [{ id: 'task-a', title: 'Biology', done: false, actualSeconds: 120 }],
    '2026-12-05': [{ id: 'task-b', title: 'Chemistry', done: true, completedAt: '2026-12-05T10:00:00.000Z', actualSeconds: 300 }]
  };
  const first = context.apply('task-a', '2026-12-06', 900, '2026-12-06T12:00:00.000Z', buckets);
  assert.equal(first.actualSeconds, 1020);
  assert.equal(first.studySessionCount, 1);
  assert.equal(buckets['2026-12-06'][0].done, true);
  assert.equal(buckets['2026-12-06'][0].completedAt, '2026-12-06T12:00:00.000Z');
  const moved = context.apply('task-b', '2026-12-04', 600, '2026-12-06T13:00:00.000Z', buckets);
  assert.equal(moved.date, '2026-12-05');
  assert.equal(moved.actualSeconds, 900);
  assert.equal(buckets['2026-12-05'][0].completedAt, '2026-12-05T10:00:00.000Z');
  assert.equal(context.apply('missing', '2026-12-06', 600, '2026-12-06T14:00:00.000Z', buckets), null);
  assert.equal(context.apply('task-a', '2026-12-06', 0, '2026-12-06T14:00:00.000Z', buckets), null);
});

test('a paused timer cannot silently change its task or plan association', () => {
  assert.ok(core.includes('if(current&&(next.taskId||next.planId)&&('));
  assert.ok(core.includes('یک جلسهٔ دیگر باز است؛ ابتدا همان جلسه را ذخیره یا لغو کن'));
});

test('Tasks shows accumulated study time without creating a second task store', () => {
  assert.match(tasks, /task\.actualSeconds/);
  assert.match(tasks, /task-v181-study-time/);
  assert.match(core, /next\.actualSeconds=Math\.max\(0,Number\(x\.actualSeconds\)\|\|0\)/);
  assert.match(core, /task\.studySessionCount=Math\.max\(0,Number\(task\.studySessionCount\)\|\|0\)\+1/);
});

test('copying a task to another day starts a fresh progress record', () => {
  assert.ok(core.includes('actualSeconds:0,studySessionCount:0,lastStudiedAt:null'));
});

test('v181 assets are cache-busted and included in the offline shell', () => {
  assert.match(html, /study-space-core-v122\.js\?v=181/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=181/);
  assert.match(shell, /tasks-module-v173\.js\?v=181/);
  assert.ok(sw.includes("'./study-space-core-v122.js?v=181'"));
  assert.ok(sw.includes("'./tasks-module-v173.js?v=181'"));
  assert.ok(sw.includes("'./tasks-module-v159.css?v=181'"));
});
