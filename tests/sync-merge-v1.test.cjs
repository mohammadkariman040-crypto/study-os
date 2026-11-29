const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'cloud-sync.js'), 'utf8');
const start = source.indexOf('function canonical(value)');
const end = source.indexOf('function parseStoredValue(raw)', start);
assert.ok(start >= 0 && end > start, 'cloud merge helpers must remain discoverable');
const sandbox = {};
vm.runInNewContext(source.slice(start, end) + '\nthis.mergeNode = mergeNode; this.mergeArray = mergeArray;', sandbox);
const mergeNode = sandbox.mergeNode;
const mergeArray = sandbox.mergeArray;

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
