'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'study-space-core-v122.js'), 'utf8');
const start = source.indexOf('function stableIdentityCanonical(');
const end = source.indexOf('function migrateOldData()', start);
assert.ok(start >= 0 && end > start, 'Study OS data normalization helpers must remain discoverable');
const sandbox = {
  today: () => '2026-11-29',
  makeId: () => { throw new Error('Legacy identity repair must not use random IDs'); }
};
vm.runInNewContext(source.slice(start, end) + '\nthis.normalizeData = normalizeData;', sandbox);
const normalizeData = sandbox.normalizeData;
const plain = value => JSON.parse(JSON.stringify(value));

test('legacy task, plan, and session IDs are deterministic across independent migrations', () => {
  const raw = {
    tasks: { '2026-11-29': [{ title: 'Biology', done: false }] },
    plans: { '2026-11-29': [{ title: 'Chemistry', minutes: 45 }] },
    sessions: [{ date: '2026-11-29', subject: 'Biology', duration: 900, createdAt: '2026-11-29T08:00:00Z' }]
  };
  const first = normalizeData(plain(raw));
  const second = normalizeData(plain(raw));
  assert.equal(first.tasks['2026-11-29'][0].id, second.tasks['2026-11-29'][0].id);
  assert.equal(first.plans['2026-11-29'][0].id, second.plans['2026-11-29'][0].id);
  assert.equal(first.sessions[0].id, second.sessions[0].id);
});

test('duplicate task and plan IDs are repaired deterministically without dropping records', () => {
  const raw = {
    tasks: {
      '2026-11-29': [{ id: 'duplicate', title: 'First' }, { id: 'duplicate', title: 'Second' }]
    },
    plans: {
      '2026-11-29': [{ id: 'duplicate', title: 'First plan' }],
      '2026-11-30': [{ id: 'duplicate', title: 'Second plan' }]
    }
  };
  const first = normalizeData(plain(raw));
  const second = normalizeData(plain(raw));
  const taskIds = first.tasks['2026-11-29'].map(x => x.id);
  const planIds = [...first.plans['2026-11-29'], ...first.plans['2026-11-30']].map(x => x.id);
  assert.equal(new Set(taskIds).size, 2);
  assert.equal(new Set(planIds).size, 2);
  assert.deepEqual(taskIds, second.tasks['2026-11-29'].map(x => x.id));
  assert.deepEqual(planIds, [...second.plans['2026-11-29'], ...second.plans['2026-11-30']].map(x => x.id));
  assert.equal(first.tasks['2026-11-29'][1].title, 'Second');
  assert.equal(first.plans['2026-11-30'][0].title, 'Second plan');
});

test('identical duplicate sessions are deduplicated but conflicting records are preserved', () => {
  const same = { id: 'session-shared', date: '2026-11-29', subject: 'Biology', duration: 600, createdAt: '2026-11-29T08:00:00Z' };
  const different = { ...same, duration: 1200, endAt: '2026-11-29T08:20:00Z' };
  const raw = { sessions: [same, { ...same }, different] };
  const first = normalizeData(plain(raw));
  const second = normalizeData(plain(raw));
  assert.equal(first.sessions.length, 2);
  assert.equal(first.sessions[0].id, 'session-shared');
  assert.notEqual(first.sessions[0].id, first.sessions[1].id);
  assert.equal(first.sessions[1].duration, 1200);
  assert.deepEqual(first.sessions.map(x => x.id), second.sessions.map(x => x.id));
});

test('external and auxiliary collections receive stable IDs for keyed cloud merging', () => {
  const raw = {
    externalTests: [{ date: '2026-11-29', subject: 'Biology', total: 20 }, { date: '2026-11-29', subject: 'Chemistry', total: 15 }],
    externalReviewItems: [{ source: 'Workbook', question: 12 }],
    calendarEvents: [{ title: 'Mock exam', date: '2026-12-01' }],
    recurringClasses: [{ title: 'Biology', weekday: 1 }]
  };
  const first = normalizeData(plain(raw));
  const second = normalizeData(plain(raw));
  for (const key of ['externalTests', 'externalReviewItems', 'calendarEvents', 'recurringClasses']) {
    const ids = first[key].map(x => x.id);
    assert.ok(ids.every(Boolean), key + ' entries should have IDs');
    assert.equal(new Set(ids).size, ids.length, key + ' IDs should be unique');
    assert.deepEqual(ids, second[key].map(x => x.id), key + ' IDs should be deterministic');
  }
  assert.notEqual(first.externalTests[0].id, first.externalTests[1].id);
});
