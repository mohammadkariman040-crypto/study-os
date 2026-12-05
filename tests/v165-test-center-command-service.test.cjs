"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const answer = read('answer-sheet-core-v146.js');
const study = read('study-space-core-v122.js');
const library = read('dashboard-library-v150.js');
const shell = read('study-os-app-shell-v161.js');
const sw = read('sw.js');
const html = read('index.html');

function loadCommandFactory() {
  const start = answer.indexOf('function createTestCenterCommandAdapterV165(bridge){');
  const end = answer.indexOf('\nwindow.StudyOSTestCenterCommandsV165=', start);
  assert.ok(start >= 0 && end > start, 'the command factory must be present in the Test Center owner');
  const context = vm.createContext({ structuredClone, JSON, Object, Array, String, Number, Set });
  vm.runInContext(answer.slice(start, end) + '\nthis.factory=createTestCenterCommandAdapterV165;', context);
  return context.factory;
}

function fixture() {
  let db = {
    subjects: [{ id: 'bio', name: 'زیست‌شناسی' }],
    books: [{ id: 'book-1', name: 'منبع زیست', subject: 'bio', chapters: [{ id: 'chapter-1', name: 'فصل اول', exams: [] }] }],
    dailyTestLog: []
  };
  let serial = 0, persistOk = true, commits = 0, saves = 0;
  const factory = loadCommandFactory();
  const api = factory({
    getDB: () => db,
    replaceDB: value => { db = value; },
    makeId: () => `generated-${++serial}`,
    persist: () => { saves++; return persistOk; },
    onCommit: () => { commits++; }
  });
  return { api, get db() { return db; }, set persistOk(value) { persistOk = value; }, get commits() { return commits; }, get saves() { return saves; } };
}

test('v165 command factory creates catalog entities through validated owner-side transactions', () => {
  const f = fixture();
  const subject = f.api.createSubject({ name: 'فیزیک' });
  assert.equal(subject.ok, true); assert.equal(subject.code, 'created');
  const book = f.api.createBook({ name: 'فیزیک جامع', subjectId: subject.value.id });
  assert.equal(book.ok, true);
  const chapter = f.api.createChapter({ name: 'حرکت‌شناسی', bookId: book.value.id });
  assert.equal(chapter.ok, true);
  const exam = f.api.createExam({ name: 'آزمون فصل اول', chapterId: chapter.value.id, subjectId: subject.value.id, start: 1, end: 4, perQuestion: 75 });
  assert.equal(exam.ok, true);
  assert.equal(exam.value.questions.length, 4);
  assert.deepEqual(Array.from(exam.value.questions, q => q.n), [1, 2, 3, 4]);
  assert.equal(exam.value.duration, 300);
  assert.equal(f.commits, 4);
  assert.equal(f.saves, 4);
});

test('v165 commands reject duplicates, invalid ranges, wrong parents and unexpected fields', () => {
  const f = fixture();
  assert.equal(f.api.createSubject({ name: 'زیست‌شناسی' }).code, 'duplicate-name');
  assert.equal(f.api.createBook({ name: 'کتاب', subjectId: 'missing' }).code, 'subject-not-found');
  assert.equal(f.api.createChapter({ name: 'فصل', bookId: 'missing' }).code, 'book-not-found');
  assert.equal(f.api.createExam({ name: 'آزمون', chapterId: 'chapter-1', subjectId: 'chem', start: 1, end: 2 }).code, 'subject-mismatch');
  assert.equal(f.api.createExam({ name: 'آزمون', chapterId: 'chapter-1', subjectId: 'bio', start: 0, end: 2 }).code, 'invalid-input');
  assert.equal(f.api.createExam({ name: 'آزمون', chapterId: 'chapter-1', subjectId: 'bio', start: 1, end: 501 }).code, 'invalid-input');
  assert.equal(f.api.createSubject({ name: 'فیزیک', extra: 'ignored?' }).code, 'invalid-input');
  assert.equal(f.commits, 0);
  assert.equal(f.saves, 0);
});

test('v165 rename preserves exam identity and rejects unknown exam identifiers', () => {
  const f = fixture();
  const created = f.api.createExam({ chapterId: 'chapter-1', subjectId: 'bio', start: 1, end: 2 });
  const examId = created.value.id;
  const renamed = f.api.renameExam({ examId, name: 'آزمون بازبینی' });
  assert.equal(renamed.ok, true);
  assert.equal(renamed.value.id, examId);
  assert.equal(f.db.books[0].chapters[0].exams[0].name, 'آزمون بازبینی');
  assert.equal(f.api.renameExam({ examId: 'missing', name: 'نام تازه' }).code, 'exam-not-found');
  assert.equal(f.api.renameExam({ examId, name: 'آزمون بازبینی' }).code, 'no-change');
});

test('failed local persistence rolls back the draft and does not emit a commit notification', () => {
  const f = fixture();
  const before = JSON.stringify(f.db);
  f.persistOk = false;
  const result = f.api.createSubject({ name: 'شیمی' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'storage-failed');
  assert.equal(JSON.stringify(f.db), before);
  assert.equal(f.commits, 0);
});

test('Study service exposes write commands but fails closed until the lazy Test Center route is loaded', () => {
  assert.match(study, /commands:Object\.freeze\(/);
  assert.match(study, /getExamDB\(\)\{return testCenterServiceV164\.getDatabase\(\)\}/);
  assert.match(study, /code:'test-center-not-loaded'/);
  assert.match(study, /window\.StudyOSStudyServicesV165=studyServicesV151/);
  assert.match(answer, /window\.StudyOSTestCenterCommandsV165=createTestCenterCommandAdapterV165/);
  assert.match(answer, /if\(!saved\)\{bridge\.replaceDB\(current\);return result\(false,'storage-failed'\)\}/);
});

test('Library prefers the Test Center read snapshot and retains a read-only legacy fallback', () => {
  assert.match(library, /StudyOSStudyServicesV165\?\.testCenter/);
  assert.match(library, /service\.getSnapshot\(\)/);
  assert.match(library, /legacy\.getExamDB\(\)/);
  const examDB = {
    subjects: [{ id: 'bio', name: 'زیست‌شناسی' }],
    books: [{ id: 'book-1', name: 'منبع زیست', subject: 'bio', chapters: [{ id: 'c1', name: 'فصل', exams: [{ id: 'e1', name: 'آزمون', questions: [{ n: 1 }] }] }] }]
  };
  const panel = { innerHTML: '', querySelectorAll() { return []; } };
  const document = { documentElement: { lang: 'fa' }, getElementById(id) { return id === 'sPanel' ? panel : null; }, querySelectorAll() { return []; } };
  const window = {
    StudyOSV93: { getExamDB() { throw new Error('legacy direct reader should not be called'); }, fa: String },
    StudyOSStudyServicesV165: { testCenter: { getSnapshot: () => JSON.parse(JSON.stringify(examDB)) } },
    StudyOSAppShellV148: { navigate() {}, loadModule() { return Promise.resolve(); } }
  };
  const context = vm.createContext({ window, document, console, Object, Array, String, Number, Math });
  vm.runInContext(library, context, { timeout: 3000 });
  assert.equal(window.StudyOSLibraryV150.render(), true);
  assert.match(panel.innerHTML, /منبع زیست/);
  assert.match(panel.innerHTML, /آزمون/);
});

test('Test Center creation controls route through the v166 command facade', () => {
  const addSubject = answer.slice(answer.indexOf('function addNewSubject(pairedInput){'), answer.indexOf('function startEditExam(id){'));
  assert.match(addSubject, /testCenterCommandsV166\(\)\?\.createSubject/);
  assert.match(addSubject, /testCenterCommandsV166\(\)\?\.createBook/);
  assert.match(addSubject, /testCenterCommandsV166\(\)\?\.createChapter/);
  assert.doesNotMatch(addSubject, /db\.subjects\.push|db\.books\.push|book\.chapters\.push/);
  const createButton = answer.slice(answer.indexOf("$('createExam').onclick=()=>{"), answer.indexOf("$('toggleSubtests').onclick"));
  assert.match(createButton, /testCenterCommandsV166\(\)\?\.createExam/);
  assert.doesNotMatch(createButton, /c\.exams\.push/);
});

test('v166 versions the active shell and offline assets without making Test Center eager', () => {
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(shell, /dashboard-library-v173\.js\?v=173/);
  assert.match(shell, /answer-sheet-core-v146\.js\?v=167/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /dashboard-library-v173\.js\?v=173/);
  assert.match(sw, /answer-sheet-core-v146\.js\?v=167/);
  assert.doesNotMatch(html, /<script[^>]+answer-sheet-core-v146/);
});
