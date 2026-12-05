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

function loadMutationFactory() {
  const start = answer.indexOf('function createTestCenterMutationAdapterV166(bridge){');
  const end = answer.indexOf('\nconst testCenterMutationCommandsV166=', start);
  assert.ok(start >= 0 && end > start, 'the v166 multi-store mutation factory must be present');
  const context = vm.createContext({ structuredClone, JSON, Object, Array, String, Number, Map, Set, Math });
  vm.runInContext(answer.slice(start, end) + '\nthis.factory=createTestCenterMutationAdapterV166;', context);
  return context.factory;
}

function fixture() {
  let db = {
    subjects: [{ id: 'bio', name: 'زیست‌شناسی' }, { id: 'chem', name: 'شیمی' }],
    books: [
      { id: 'book-bio', name: 'زیست جامع', subject: 'bio', chapters: [
        { id: 'chapter-a', name: 'فصل اول', exams: [
          { id: 'exam-a', name: 'آزمون اول', start: 1, end: 5, subject: 'bio', perQuestion: 50, duration: 250, remaining: 240,
            questions: [1,2,3,4,5].map(n => ({ n, answer: n % 4 + 1, key: 2, important: n === 2, note: `note-${n}` })),
            subtests: [{ id: 'st-a', name: 'نیمهٔ اول', questionNums: [1,2,3] }, { id: 'st-b', name: 'سؤال پنجم', questionNums: [5] }],
            subtestRemaining: { 'st-a': 110, 'st-b': 40 }, history: [{ date: '2026-12-01', correct: 2 }]
          },
          { id: 'exam-b', name: 'آزمون دوم', start: 1, end: 2, subject: 'bio', questions: [{ n: 1 }, { n: 2 }] }
        ] },
        { id: 'chapter-empty', name: 'فصل خالی', exams: [] }
      ] },
      { id: 'book-chem', name: 'شیمی جامع', subject: 'chem', chapters: [{ id: 'chapter-c', name: 'فصل شیمی', exams: [{ id: 'exam-c', name: 'شیمی', start: 1, end: 1, questions: [{ n: 1 }] }] }] }
    ],
    dailyTestLog: [
      { date: '2026-12-01', keys: ['exam-a:1','exam-a:3','exam-b:2','exam-c:1'], manualKeys: ['exam-a:1'], autoAnswerKeys: ['exam-a:3'], excludedKeys: ['exam-a:5'], studySnapshots: { 'exam-a:1': { status: 'wrong' }, 'exam-a:3': { status: 'correct' }, 'exam-b:2': { status: 'wrong' } } },
      { date: '2026-12-02', keys: ['exam-a:5','exam-c:1'], manualKeys: ['exam-a:5'], autoAnswerKeys: [], excludedKeys: [], studySnapshots: { 'exam-a:5': { status: 'blank' } } }
    ]
  };
  let metadata = {
    reviewSchedule: { 'exam-a:1': { step: 2, dueDate: '2026-12-05' }, 'exam-a:3': { step: 1 }, 'exam-a:5': { step: 4 }, 'exam-b:2': { step: 3 }, 'exam-c:1': { step: 1 }, 'external:x:1': { step: 1 } },
    reviewed: { 'exam-a:1': '2026-12-01T10:00:00Z', 'exam-a:5': '2026-12-02T10:00:00Z', 'exam-c:1': '2026-12-02T10:00:00Z' },
    plans: {
      '2026-12-03': [
        { id: 'plan-review', kind: 'review', title: 'مرور زیست', done: true, reviewKeys: ['exam-a:1','exam-a:5','exam-b:2','external:x:1'] },
        { id: 'plan-study', kind: 'study', title: 'مطالعه', done: false }
      ]
    }
  };
  let dbPersisted = structuredClone(db), metaWrites = 0, dbWrites = 0, commits = 0, notifications = 0;
  let dbPersistOk = true, metaPersistOk = true, dbFailOnWrite = 0;
  const factory = loadMutationFactory();
  const api = factory({
    getDB: () => db,
    replaceDB: value => { db = structuredClone(value); },
    persistDB: () => { dbWrites++; if (!dbPersistOk || dbWrites === dbFailOnWrite) return false; dbPersisted = structuredClone(db); return true; },
    getReviewMetadata: () => structuredClone(metadata),
    replaceReviewMetadata: value => { metaWrites++; if (!metaPersistOk) return false; metadata = structuredClone(value); return true; },
    onCommit: () => { commits++; },
    notify: () => { notifications++; }
  });
  return {
    api,
    get db() { return db; },
    get metadata() { return metadata; },
    get dbPersisted() { return dbPersisted; },
    get commits() { return commits; },
    get notifications() { return notifications; },
    get dbWrites() { return dbWrites; },
    get metaWrites() { return metaWrites; },
    set dbPersistOk(value) { dbPersistOk = value; },
    set dbFailOnWrite(value) { dbFailOnWrite = value; },
    set metaPersistOk(value) { metaPersistOk = value; }
  };
}

function examById(db, id) {
  for (const book of db.books) for (const chapter of book.chapters) for (const exam of chapter.exams) if (exam.id === id) return exam;
  return null;
}

 test('v166 deleteExam removes the exam, daily marks, snapshots, review metadata and plan links in one committed operation', () => {
  const f = fixture();
  const result = f.api.deleteExam({ examId: 'exam-a' });
  assert.equal(result.ok, true);
  assert.equal(result.code, 'deleted');
  assert.equal(examById(f.db, 'exam-a'), null);
  assert.deepEqual(f.db.dailyTestLog[0].keys, ['exam-b:2','exam-c:1']);
  assert.deepEqual(f.db.dailyTestLog[0].manualKeys, []);
  assert.deepEqual(f.db.dailyTestLog[0].autoAnswerKeys, []);
  assert.deepEqual(f.db.dailyTestLog[0].excludedKeys, []);
  assert.deepEqual(Object.keys(f.db.dailyTestLog[0].studySnapshots), ['exam-b:2']);
  assert.equal(f.metadata.reviewSchedule['exam-a:1'], undefined);
  assert.equal(f.metadata.reviewed['exam-a:5'], undefined);
  assert.deepEqual(f.metadata.plans['2026-12-03'][0].reviewKeys, ['exam-b:2','external:x:1']);
  assert.equal(f.metadata.plans['2026-12-03'][0].done, true, 'the linked study plan state is preserved');
  assert.equal(f.metadata.reviewSchedule['external:x:1'].step, 1);
  assert.equal(f.commits, 1);
  assert.equal(f.notifications, 1);
  assert.equal(f.dbWrites, 1);
  assert.equal(f.metaWrites, 1);
});

test('v166 deleteSubject cascades through its books, chapters, exams and review links while leaving other subjects intact', () => {
  const f = fixture();
  const result = f.api.deleteSubject({ subjectId: 'bio' });
  assert.equal(result.ok, true);
  assert.deepEqual(Array.from(result.value.examIds).sort(), ['exam-a','exam-b'].sort());
  assert.deepEqual(f.db.subjects.map(x => x.id), ['chem']);
  assert.deepEqual(f.db.books.map(x => x.id), ['book-chem']);
  assert.deepEqual(f.db.dailyTestLog.flatMap(row => row.keys), ['exam-c:1','exam-c:1']);
  assert.equal(f.metadata.reviewSchedule['exam-b:2'], undefined);
  assert.equal(f.metadata.reviewSchedule['exam-c:1'].step, 1);
  assert.deepEqual(f.metadata.plans['2026-12-03'][0].reviewKeys, ['external:x:1']);
});

test('v166 deleteBook and deleteChapter remove only their descendant test records', () => {
  const f = fixture();
  const chapter = f.api.deleteChapter({ chapterId: 'chapter-a' });
  assert.equal(chapter.ok, true);
  assert.deepEqual(Array.from(chapter.value.examIds).sort(), ['exam-a','exam-b'].sort());
  assert.equal(f.db.books[0].chapters.some(x => x.id === 'chapter-a'), false);
  assert.equal(f.metadata.reviewSchedule['exam-a:1'], undefined);
  const book = f.api.deleteBook({ bookId: 'book-chem' });
  assert.equal(book.ok, true);
  assert.equal(f.db.books.some(x => x.id === 'book-chem'), false);
  assert.deepEqual(f.db.dailyTestLog.flatMap(row => row.keys), []);
  assert.equal(f.metadata.reviewSchedule['external:x:1'].step, 1);
});

test('v166 updateExam preserves in-range answers, prunes out-of-range links and adjusts subtests and timers', () => {
  const f = fixture();
  const result = f.api.updateExam({ examId: 'exam-a', name: 'نسخهٔ ویرایش‌شده', chapterId: 'chapter-a', subjectId: 'bio', start: 2, end: 4, perQuestion: 50 });
  assert.equal(result.ok, true);
  const exam = examById(f.db, 'exam-a');
  assert.equal(exam.name, 'نسخهٔ ویرایش‌شده');
  assert.deepEqual(exam.questions.map(q => q.n), [2,3,4]);
  assert.deepEqual(exam.questions.map(q => q.note), ['note-2','note-3','note-4']);
  assert.deepEqual(exam.history, [{ date: '2026-12-01', correct: 2 }]);
  assert.equal(exam.duration, 150);
  assert.equal(exam.remaining, 150);
  assert.deepEqual(exam.subtests.map(x => x.questionNums), [[2,3]]);
  assert.deepEqual(exam.subtestRemaining, { 'st-a': 100 });
  assert.deepEqual(f.db.dailyTestLog[0].keys, ['exam-a:3','exam-b:2','exam-c:1']);
  assert.deepEqual(f.db.dailyTestLog[1].keys, ['exam-c:1']);
  assert.equal(f.metadata.reviewSchedule['exam-a:1'], undefined);
  assert.equal(f.metadata.reviewSchedule['exam-a:5'], undefined);
  assert.equal(f.metadata.reviewSchedule['exam-a:3'].step, 1);
  assert.deepEqual(f.metadata.plans['2026-12-03'][0].reviewKeys, ['exam-b:2','external:x:1']);
  assert.equal(f.commits, 1);
});

test('v166 moves an exam by stable ID and updates its subject only when target parents match', () => {
  const f = fixture();
  const result = f.api.updateExam({ examId: 'exam-a', name: 'جابجاشده', chapterId: 'chapter-c', subjectId: 'chem', start: 1, end: 5, perQuestion: 60 });
  assert.equal(result.ok, true);
  assert.equal(examById(f.db, 'exam-a').name, 'جابجاشده');
  assert.equal(examById(f.db, 'exam-a').subject, 'chem');
  assert.equal(f.db.books[0].chapters[0].exams.some(x => x.id === 'exam-a'), false);
  assert.equal(f.db.books[1].chapters[0].exams.some(x => x.id === 'exam-a'), true);
  assert.equal(f.metadata.reviewSchedule['exam-a:1'].step, 2, 'moving an exam keeps question identity and review metadata');
  assert.equal(f.db.dailyTestLog[0].studySnapshots['exam-a:1'].subjectId, 'chem');
  assert.equal(f.db.dailyTestLog[0].studySnapshots['exam-a:1'].subjectName, 'شیمی');
  assert.equal(f.db.dailyTestLog[0].studySnapshots['exam-a:1'].examName, 'جابجاشده');
});

test('v166 refuses destructive commands if Study OS review metadata is unavailable', () => {
  const factory = loadMutationFactory();
  let dbWrites = 0;
  const api = factory({ getDB: () => ({ subjects: [], books: [], dailyTestLog: [] }), getReviewMetadata: () => null,
    replaceDB() {}, persistDB() { dbWrites++; return true; } });
  assert.equal(api.deleteExam({ examId: 'missing' }).code, 'study-data-unavailable');
  assert.equal(dbWrites, 0);
});

test('v166 rolls back the Test Center storage if review metadata persistence fails', () => {
  const f = fixture();
  const beforeDB = JSON.stringify(f.db), beforeMeta = JSON.stringify(f.metadata);
  f.metaPersistOk = false;
  const result = f.api.deleteExam({ examId: 'exam-a' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'study-storage-failed');
  assert.equal(JSON.stringify(f.db), beforeDB);
  assert.equal(JSON.stringify(f.dbPersisted), beforeDB);
  assert.equal(JSON.stringify(f.metadata), beforeMeta);
  assert.equal(f.commits, 0);
  assert.equal(f.notifications, 0);
  assert.equal(f.dbWrites, 2, 'the Test Center DB is restored after the second-store failure');
});

test('v166 reports rollback failure explicitly when the second store and DB restoration both fail', () => {
  const f = fixture();
  const beforeDB = JSON.stringify(f.db), beforeMeta = JSON.stringify(f.metadata);
  f.metaPersistOk = false;
  f.dbFailOnWrite = 2;
  const result = f.api.deleteExam({ examId: 'exam-a' });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'rollback-failed');
  assert.equal(JSON.stringify(f.db), beforeDB, 'the in-memory DB is restored even when persistence rollback fails');
  assert.equal(JSON.stringify(f.metadata), beforeMeta);
  assert.equal(f.commits, 0);
  assert.equal(f.notifications, 0);
  assert.equal(f.dbWrites, 2);
});

test('v166 does not alter either store when Test Center persistence fails', () => {
  const f = fixture();
  const beforeDB = JSON.stringify(f.db), beforeMeta = JSON.stringify(f.metadata);
  f.dbPersistOk = false;
  const result = f.api.deleteSubject({ subjectId: 'bio' });
  assert.equal(result.code, 'storage-failed');
  assert.equal(JSON.stringify(f.db), beforeDB);
  assert.equal(JSON.stringify(f.metadata), beforeMeta);
  assert.equal(f.metaWrites, 0);
  assert.equal(f.commits, 0);
});

test('v166 validates deletion and range commands without accepting unexpected payload fields', () => {
  const f = fixture();
  assert.equal(f.api.deleteExam({ examId: 'exam-a', force: true }).code, 'invalid-input');
  assert.equal(f.api.deleteSubject({ subjectId: 'missing' }).code, 'subject-not-found');
  assert.equal(f.api.deleteBook({ bookId: 'missing' }).code, 'book-not-found');
  assert.equal(f.api.deleteChapter({ chapterId: 'missing' }).code, 'chapter-not-found');
  assert.equal(f.api.updateExam({ examId: 'exam-a', name: 'x', chapterId: 'chapter-a', subjectId: 'bio', start: 0, end: 5, perQuestion: 60 }).code, 'invalid-range');
  assert.equal(f.api.updateExam({ examId: 'exam-a', name: 'x', chapterId: 'chapter-c', subjectId: 'bio', start: 1, end: 5, perQuestion: 60 }).code, 'subject-mismatch');
  assert.equal(f.commits, 0);
  assert.equal(f.dbWrites, 0);
});

test('v166 Study OS API snapshots and replaces only the linked review metadata and plans', () => {
  assert.match(study, /getTestCenterMetadataSnapshot\(\)\{return \{reviewSchedule:/);
  assert.match(study, /replaceTestCenterMetadata\(value\)/);
  assert.match(study, /data\.reviewSchedule=cloneStudyServiceValue\(nextSchedule\);data\.reviewed=cloneStudyServiceValue\(nextReviewed\);data\.plans=cloneStudyServiceValue\(nextPlans\)/);
});

test('v166 destructive and range UI actions route through the command service, not local direct deletion', () => {
  const deleteBlock = answer.slice(answer.indexOf('function deleteExamById(id){'), answer.indexOf('\nfunction showCategoryMessage', answer.indexOf('function deleteExamById(id){')));
  assert.match(deleteBlock, /\.deleteExam\(/);
  assert.match(deleteBlock, /\.deleteSubject\(/);
  assert.match(deleteBlock, /\.deleteBook\(/);
  assert.match(deleteBlock, /\.deleteChapter\(/);
  assert.doesNotMatch(deleteBlock, /db\.books\s*=|\.exams\s*=.*filter|removeExamDailyTestData\(/);
  const editBlock = answer.slice(answer.indexOf('function saveEditedExam(){'), answer.indexOf('\nfunction deleteExamById', answer.indexOf('function saveEditedExam(){')));
  assert.match(editBlock, /\.updateExam\(/);
  assert.doesNotMatch(editBlock, /removeExamQuestionDailyTestDataV146|exam\.questions\s*=/);
  assert.match(answer, /\$\('deleteExam'\)\.onclick=\(\)=>\{const x=activeExam\(\);if\(!x\)return;deleteExamById\(activeId\)\}/);
});
