'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { TextEncoder } = require('node:util');

class MemoryIndexedDB {
  constructor() { this.databases = new Map(); }
  open(name, version) {
    const request = {};
    setImmediate(() => {
      let db = this.databases.get(name), isNew = !db;
      if (!db) {
        db = {
          stores: new Map(),
          objectStoreNames: { contains: key => db.stores.has(key) },
          createObjectStore: key => { db.stores.set(key, new Map()); return {}; },
          transaction: (storeName, mode) => makeTransaction(db, storeName, mode)
        };
        this.databases.set(name, db);
      }
      request.result = db;
      if (isNew && request.onupgradeneeded) request.onupgradeneeded({ target: request });
      setImmediate(() => request.onsuccess && request.onsuccess({ target: request }));
    });
    return request;
  }
}
function clone(value) { return value == null ? value : JSON.parse(JSON.stringify(value)); }
function makeTransaction(db, storeName) {
  const tx = { error: null, oncomplete: null, onerror: null, onabort: null, pending: 0, doneScheduled: false };
  tx._scheduleComplete = () => {
    if (tx.pending || tx.doneScheduled) return;
    tx.doneScheduled = true;
    setImmediate(() => {
      tx.doneScheduled = false;
      if (!tx.pending && tx.oncomplete) tx.oncomplete({ target: tx });
    });
  };
  tx.objectStore = name => {
    assert.equal(name, storeName);
    const map = db.stores.get(name);
    return {
      put(value) { return request(tx, () => { const copy = clone(value); map.set(copy.id, copy); return copy.id; }); },
      delete(key) { return request(tx, () => map.delete(key)); },
      get(key) { return request(tx, () => clone(map.get(key))); },
      getAll() { return request(tx, () => [...map.values()].map(clone)); }
    };
  };
  return tx;
}
function request(tx, operation) {
  const req = {};
  tx.pending++;
  setImmediate(() => {
    try { req.result = operation(); if (req.onsuccess) req.onsuccess({ target: req }); }
    catch (err) { req.error = err; tx.error = err; if (req.onerror) req.onerror({ target: req }); if (tx.onerror) tx.onerror({ target: tx }); }
    finally { tx.pending--; tx._scheduleComplete(); }
  });
  return req;
}

const source = fs.readFileSync(new URL('../study-os-recovery-v1.js', `file://${__filename}`).pathname, 'utf8');
const storage = new Map();
const localStorage = {
  getItem(key) { return storage.has(key) ? storage.get(key) : null; },
  setItem(key, value) { storage.set(key, String(value)); },
  removeItem(key) { storage.delete(key); },
  get length() { return storage.size; },
  key(index) { return [...storage.keys()][index] || null; }
};
const memoryIndexedDB = new MemoryIndexedDB();
const context = {
  window: { crypto: webcrypto, dispatchEvent() {}, indexedDB: memoryIndexedDB },
  document: { readyState: 'loading', addEventListener() {} },
  localStorage, navigator: {}, indexedDB: memoryIndexedDB, TextEncoder,
  Blob, URL, setTimeout, clearTimeout, console, Promise, Date, Math, Object,
  Array, String, Number, Error, Map, Set, Uint8Array,
  CustomEvent: function CustomEvent(type, init) { this.type = type; this.detail = init && init.detail; }
};
vm.runInNewContext(source, context, { filename: 'study-os-recovery-v1.js' });
const api = context.window.StudyOSRecoveryV1;
const studyKey = 'pasokhBargStudyOS_v2', examKey = 'pasokhBargDigitalV2';
const study = { sessions: [{ id: 's-1', duration: 900 }], tasks: {}, plans: {}, settings: {}, goals: {}, reviewSchedule: {} };
const exam = { books: [{ id: 'b-1', chapters: [{ id: 'c-1', exams: [{ id: 'e-1', questions: [{ n: 1, answer: 2 }] }] }] }] };

(async () => {
  localStorage.setItem(studyKey, JSON.stringify(study));
  localStorage.setItem(examKey, JSON.stringify(exam));
  const first = await api.takeSnapshot('automatic');
  assert.ok(first && first.id);
  assert.equal((await api.listSnapshots()).length, 1);
  assert.equal(await api.takeSnapshot('automatic'), null, 'identical automatic snapshot is deduplicated');

  for (let i = 2; i <= 6; i++) {
    study.sessions[0].duration = i * 900;
    study.sessions[0].id = 's-' + i;
    localStorage.setItem(studyKey, JSON.stringify(study));
    await api.takeSnapshot('automatic');
  }
  for (let i = 0; i < 4; i++) await api.takeSnapshot('before-cloud-apply');
  for (let i = 0; i < 4; i++) await api.takeSnapshot('before-restore');

  const all = await api.listSnapshots();
  assert.equal(all.length, 7, 'bounded history retains 3 general + 2 pre-cloud + 2 pre-restore snapshots');
  assert.equal(all.filter(x => x.reason === 'before-cloud-apply').length, 2);
  assert.equal(all.filter(x => x.reason === 'before-restore').length, 2);
  assert.equal(all.filter(x => x.reason === 'automatic').length, 3);
  assert.equal(api.validateSnapshotRecord(all[0]).ok, true);
  console.log('Recovery IndexedDB tests: 8 passed, 0 failed');
})().catch(err => { console.error(err); process.exitCode = 1; });
