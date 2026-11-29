const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'cloud-sync.js'), 'utf8');
const start = source.indexOf('function canonical(value)');
const end = source.indexOf('function payloadEqual(', start);
assert.ok(start >= 0 && end > start, 'cloud merge helpers must remain discoverable');
const sandbox = {
  DATA_KEYS: ['pasokhBargStudyOS_v2'],
  STUDY_DATA_KEY: 'pasokhBargStudyOS_v2',
  cloneJSON: value => value == null ? value : JSON.parse(JSON.stringify(value))
};
vm.runInNewContext(source.slice(start, end) + '\nthis.mergeNode = mergeNode; this.mergeArray = mergeArray; this.mergePayload = mergePayload;', sandbox);
const mergeNode = sandbox.mergeNode;
const mergeArray = sandbox.mergeArray;
const mergePayload = sandbox.mergePayload;
const STUDY_KEY = 'pasokhBargStudyOS_v2';
function mergeStudy(base, local, remote, localTime = 20, remoteTime = 30) {
  const payload = value => ({ [STUDY_KEY]: JSON.stringify(value) });
  const result = mergePayload(payload(base), payload(local), payload(remote), localTime, remoteTime);
  return JSON.parse(result[STUDY_KEY]);
}

function plain(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

test('independent edits to different fields are combined', () => {
  const base = { title: 'Chapter 1', done: false };
  const local = { title: 'Chapter 2', done: false };
  const remote = { title: 'Chapter 1', done: true };
  assert.deepEqual(plain(mergeNode(base, local, remote, 10, 20)), { title: 'Chapter 2', done: true });
});

test('independent additions to a keyed collection are both retained', () => {
  const base = [{ id: 'a', label: 'A' }];
  const local = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }];
  const remote = [{ id: 'a', label: 'A' }, { id: 'c', label: 'C' }];
  assert.deepEqual(plain(mergeArray(base, local, remote, 10, 20)), [
    { id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }
  ]);
});

test('an unchanged remote record does not resurrect a local deletion', () => {
  const base = [{ id: 'a', value: 1 }];
  assert.deepEqual(plain(mergeArray(base, [], base, 20, 10)), []);
});

test('a concurrent edit wins over a deletion instead of being silently lost', () => {
  const base = [{ id: 'a', value: 1 }];
  const remote = [{ id: 'a', value: 2 }];
  assert.deepEqual(plain(mergeArray(base, [], remote, 30, 20)), remote);
});

test('a concurrent edit wins over a deletion symmetrically', () => {
  const base = [{ id: 'a', value: 1 }];
  const local = [{ id: 'a', value: 3 }];
  assert.deepEqual(plain(mergeArray(base, local, [], 20, 30)), local);
});

test('duplicate fallback keys do not collapse distinct collection records', () => {
  const base = [{ id: 'same', value: 1 }, { id: 'same', value: 2 }];
  const local = [{ id: 'same', value: 1 }, { id: 'same', value: 2 }];
  const remote = [{ id: 'same', value: 1 }, { id: 'same', value: 2 }];
  assert.deepEqual(plain(mergeArray(base, local, remote, 10, 20)), base);
});


test('moving a plan while the other device edits it keeps one edited record in the destination day', () => {
  const base = {
    plans: { '2026-11-29': [{ id: 'plan-a', title: 'Biology' }], '2026-11-30': [] },
    tasks: { '2026-11-29': [{ id: 'task-a', planId: 'plan-a', title: 'Biology' }], '2026-11-30': [] }
  };
  const local = {
    plans: { '2026-11-29': [], '2026-11-30': [{ id: 'plan-a', title: 'Biology' }] },
    tasks: { '2026-11-29': [], '2026-11-30': [{ id: 'task-a', planId: 'plan-a', title: 'Biology' }] }
  };
  const remote = {
    plans: { '2026-11-29': [{ id: 'plan-a', title: 'Biology — revised' }], '2026-11-30': [] },
    tasks: { '2026-11-29': [{ id: 'task-a', planId: 'plan-a', title: 'Biology — revised' }], '2026-11-30': [] }
  };
  const merged = mergeStudy(base, local, remote);
  assert.deepEqual(merged.plans['2026-11-29'] || [], []);
  assert.equal(merged.plans['2026-11-30'].length, 1);
  assert.equal(merged.plans['2026-11-30'][0].title, 'Biology — revised');
  assert.deepEqual(merged.tasks['2026-11-29'] || [], []);
  assert.equal(merged.tasks['2026-11-30'].length, 1);
  assert.equal(merged.tasks['2026-11-30'][0].title, 'Biology — revised');
});

test('a deleted date-bucketed record is not resurrected when the other device left it unchanged', () => {
  const base = { plans: { '2026-11-29': [{ id: 'plan-a', title: 'Biology' }] } };
  const local = { plans: { '2026-11-29': [] } };
  const remote = { plans: { '2026-11-29': [{ id: 'plan-a', title: 'Biology' }] } };
  const merged = mergeStudy(base, local, remote);
  assert.deepEqual(merged.plans['2026-11-29'] || [], []);
});

test('first-sync date-bucket additions from both devices are retained', () => {
  const base = {};
  const local = { plans: { '2026-11-29': [{ id: 'local-plan', title: 'Biology' }] } };
  const remote = { plans: { '2026-11-29': [{ id: 'remote-plan', title: 'Chemistry' }] } };
  const merged = mergeStudy(base, local, remote);
  assert.equal(merged.plans['2026-11-29'].length, 2);
  assert.deepEqual(merged.plans['2026-11-29'].map(x => x.id).sort(), ['local-plan', 'remote-plan']);
});
