'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { TextEncoder } = require('node:util');

const source = fs.readFileSync(new URL('../study-os-recovery-v1.js', `file://${__filename}`).pathname, 'utf8');
const context = {
  window: { crypto: webcrypto },
  document: { readyState: 'loading', addEventListener() {} },
  localStorage: { getItem() { return null; }, setItem() {}, removeItem() {}, length: 0, key() { return null; } },
  navigator: {},
  indexedDB: {},
  TextEncoder,
  Blob,
  URL,
  setTimeout,
  clearTimeout,
  console,
  Promise,
  Date,
  Math,
  Object,
  Array,
  String,
  Number,
  Error,
  Map,
  Set,
  Uint8Array,
  CustomEvent: function CustomEvent(type, init) { this.type = type; this.detail = init && init.detail; }
};
vm.runInNewContext(source, context, { filename: 'study-os-recovery-v1.js' });
const api = context.window.StudyOSRecoveryV1;
assert.equal(api.version, 1);

const validStudy = {
  sessions: [{ id: 's1', duration: 1800 }],
  plans: { '2026-11-28': [{ id: 'p1', title: 'زیست' }] },
  tasks: { '2026-11-28': [{ id: 't1', title: 'مرور', done: false }] },
  settings: {}, goals: {}, reviewSchedule: {}
};
const validExam = {
  books: [{ id: 'b1', name: 'زیست', chapters: [{ id: 'c1', exams: [{ id: 'e1', name: 'آزمون', questions: [{ n: 1, answer: 2 }] }] }] }],
  subjects: [{ id: 'bio', name: 'زیست' }], dailyTestLog: [{ date: '2026-11-28', keys: ['e1:1'] }]
};

assert.equal(api.validateStudyData(validStudy).ok, true);
assert.equal(api.validateStudyData({ sessions: {}, tasks: {} }).ok, false);
assert.equal(api.validateStudyData({ sessions: [], plans: [] }).ok, false);
assert.equal(api.validateExamDB(validExam).ok, true);
assert.equal(api.validateExamDB({ books: {}, subjects: [] }).ok, false);
assert.equal(api.validateExamDB({ books: [{ chapters: [{ exams: {} }] }] }).ok, false);
assert.equal(api.validateExamDB({ books: [{ chapters: [{ exams: [{ questions: {} }] }] }] }).ok, false);

const counts = api.countData(validStudy, validExam);
assert.deepEqual(JSON.parse(JSON.stringify(counts)), { sessions: 1, plans: 1, tasks: 1, tests: 1, questions: 1 });

(async () => {
  const normalized = await api.normalizeBackup({ app: 'PasokhBargStudyOS', version: 79, studyData: validStudy, examDB: validExam, theme: 'dark' });
  assert.equal(normalized.study.sessions.length, 1);
  assert.equal(normalized.exam.books.length, 1);
  assert.equal(normalized.theme, 'dark');

  const studyText = JSON.stringify(validStudy);
  const examText = JSON.stringify(validExam);
  async function sha(text) {
    const bytes = await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  const goodIntegrity = {
    app: 'PasokhBargStudyOS', version: 80, studyData: validStudy, examDB: validExam,
    integrity: { algorithm: 'SHA-256', studyData: await sha(studyText), examDB: await sha(examText) }
  };
  const good = await api.normalizeBackup(goodIntegrity);
  assert.equal(good.study.sessions.length, 1);
  assert.equal(good.integrityAlgorithm, 'SHA-256');
  const shapeOnly = await api.normalizeBackup({ app: 'PasokhBargStudyOS', version: 80, studyData: validStudy, examDB: validExam, integrity: { algorithm: 'shape-only', studyData: null, examDB: null } });
  assert.equal(shapeOnly.integrityAlgorithm, 'shape-only');
  const corrupted = JSON.parse(JSON.stringify(goodIntegrity));
  corrupted.studyData.sessions[0].duration = 2;
  await assert.rejects(() => api.normalizeBackup(corrupted), /بررسی سلامت دادهٔ مطالعه ناموفق بود/);
  const missingDigest = JSON.parse(JSON.stringify(goodIntegrity));
  delete missingDigest.integrity.studyData;
  await assert.rejects(() => Promise.resolve().then(() => api.normalizeBackup(missingDigest)), /اطلاعات بررسی سلامت فایل پشتیبان ناقص است/);
  const unknownAlgorithm = JSON.parse(JSON.stringify(goodIntegrity));
  unknownAlgorithm.integrity.algorithm = 'SHA-512';
  await assert.rejects(() => Promise.resolve().then(() => api.normalizeBackup(unknownAlgorithm)), /روش بررسی سلامت فایل پشتیبان شناخته‌شده نیست/);
  await assert.rejects(() => Promise.resolve().then(() => api.normalizeBackup({ app: 'PasokhBargStudyOS', studyData: validStudy, localSettings: { pasokhBargTheme: { value: 'dark' } } })), /یکی از تنظیمات محلی فایل پشتیبان قالب معتبری ندارد/);
  const cryptoBefore = context.window.crypto;
  context.window.crypto = null;
  await assert.rejects(() => api.normalizeBackup(goodIntegrity), /مرورگر نتواند آن را بررسی کند/);
  context.window.crypto = cryptoBefore;

  const snapshot = { stores: { study: studyText, exam: examText }, localSettings: {} };
  assert.equal(api.validateSnapshotRecord(snapshot).ok, true);
  assert.equal(api.validateSnapshotRecord({ stores: { study: '{bad' }, localSettings: {} }).ok, false);
  assert.equal(api.validateSnapshotRecord({ stores: {}, localSettings: {} }).ok, false);
  const signatureSource = JSON.stringify([snapshot.stores, snapshot.localSettings]);
  let h = 2166136261;
  for (let i = 0; i < signatureSource.length; i++) { h ^= signatureSource.charCodeAt(i); h = Math.imul(h, 16777619); }
  const signature = ('00000000' + (h >>> 0).toString(16)).slice(-8) + ':' + signatureSource.length;
  assert.equal(api.validateSnapshotRecord({ ...snapshot, signature }).ok, true);
  assert.equal(api.validateSnapshotRecord({ ...snapshot, signature: 'bad:1' }).ok, false);

  console.log('Recovery v1 tests: 25 passed, 0 failed');
})().catch(err => { console.error(err); process.exitCode = 1; });
