'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const html = read('index.html');
const recovery = read('study-os-recovery-v1.js');
const cloud = read('cloud-sync.js');
const sw = read('sw.js');
const manifest = read('manifest.webmanifest');

function test(name, fn) {
  try { fn(); console.log('ok - ' + name); }
  catch (err) { console.error('not ok - ' + name + '\n' + err.stack); process.exitCode = 1; }
}
let passed = 0;
function check(name, fn) { test(name, () => { fn(); passed++; }); }

check('recovery module is included after the application and UI layers', () => {
  assert.ok(html.indexOf('study-os-inline-tail-v124.css?v=124') < html.indexOf('study-os-recovery-v1.js?v=1'));
});
check('automatic recovery uses IndexedDB and keeps a bounded snapshot history', () => {
  assert.match(recovery, /indexedDB\.open\(DB_NAME, DB_VERSION\)/);
  assert.match(recovery, /var MAX_SNAPSHOTS = 3/);
  assert.match(recovery, /var MAX_BEFORE_RESTORE = 2/);
  assert.match(recovery, /var MAX_BEFORE_CLOUD_APPLY = 2/);
  assert.match(recovery, /store\.put\(record\)/);
});
check('legacy localStorage cloud backup is migrated before being removed', () => {
  assert.match(recovery, /studyOSLocalBackupBeforeCloudV89/);
  assert.match(recovery, /Delete the duplicate localStorage copy only after IndexedDB confirms the snapshot commit/);
  assert.match(recovery, /localStorage\.removeItem\(legacyKey\)/);
});
check('full backup includes schema version 80 and optional SHA-256 digests', () => {
  assert.match(recovery, /version: 80/);
  assert.match(recovery, /current\.study == null \? '' : JSON\.stringify\(current\.study\)/);
  assert.match(recovery, /current\.exam == null \? '' : JSON\.stringify\(current\.exam\)/);
  assert.match(recovery, /window\.fullBackup = exportFullBackup/);
  assert.match(recovery, /exportAllButton\.onclick = exportFullBackup/);
  assert.match(recovery, /algorithm: digests\[0\] && digests\[1\] \? 'SHA-256' : 'shape-only'/);
});
check('restore validates nested exam/study shapes and verifies integrity when present', () => {
  assert.match(recovery, /function validateStudyData/);
  assert.match(recovery, /function validateExamDB/);
  assert.match(recovery, /parsed\.integrity\.studyData/);
  assert.match(recovery, /parsed\.integrity\.examDB/);
  assert.match(recovery, /typeof parsed\.integrity\.studyData !== 'string'/);
  assert.match(recovery, /parsed\.integrity\.algorithm === 'shape-only'/);
  assert.match(recovery, /این فایل checksum رمزنگاری‌شده ندارد/);
  assert.match(recovery, /localSettings\[key\]/);
  assert.match(recovery, /!digests\[0\]/);
});
check('restore writes a before-state snapshot and recovery marker before touching local data', () => {
  assert.match(recovery, /saveSnapshotRecord\(currentSnapshot\)[\s\S]*?setRecoveryMarker\(marker\)[\s\S]*?applyRawState\(nextRaw\)/);
  assert.match(recovery, /restore-in-progress/);
  assert.match(recovery, /applyRawState\(rawBefore\)/);
  assert.match(recovery, /function validateSnapshotRecord/);
  assert.match(recovery, /record\.signature !== expected/);
  assert.match(recovery, /function flushSnapshot/);
  assert.match(recovery, /button\.disabled = !canRestore/);
  assert.match(recovery, /marker = \{ createdAt: new Date\(\)\.toISOString\(\), reason: reason \|\| 'restore', snapshotId: null \}/);
});
check('cloud reconciliation awaits a local recovery snapshot before applying remote data', () => {
  assert.match(cloud, /StudyOSRecoveryV1\.takeSnapshot\('before-cloud-apply'\)/);
  assert.match(cloud, /return backupLocalBeforeRestore\(\)\.then\(function \(\) \{/);
  assert.match(cloud, /return writeLocalPayload\(merged, remote && remote\.updated_at, function \(latestLocal\)/);
  assert.match(cloud, /mergePayload\(base, latestLocal, remotePayload, latestLocalTime, remoteTime\)/);
  assert.match(cloud, /catch \(readError\)[\s\S]*?دریافت نسخهٔ ابری برای حفظ داده‌ها متوقف شد/);
});
check('cloud metadata quota failures do not throw through the primary study-data write', () => {
  assert.match(cloud, /try \{ writeJSON\(META_KEY, m\); state\.metaPersistFailed = false; return true; \}/);
  assert.match(cloud, /state\.metaPersistFailed = true; state\.dirty = true/);
});
check('PWA shell cache identity is bumped for account/sync code', () => {
  const shellVersion = Number((sw.match(/const CACHE = 'study-os-shell-v(\d+)'/) || [])[1] || 0);
  const registrationVersion = Number((cloud.match(/sw\.js\?v=(\d+)/) || [])[1] || 0);
  assert.ok(shellVersion >= 124);
  assert.equal(registrationVersion, shellVersion);
  assert.match(html, /cloud-sync\.js\?v=120/);
  assert.match(sw, /cloud-sync\.js\?v=120/);
  assert.match(cloud, /navigator\.serviceWorker\.register\(['"]\.\/sw\.js\?v=124/);
  const parsed = JSON.parse(manifest);
  assert.equal(parsed.name, 'Study OS — محیط هوشمند مطالعه و کنکور');
  assert.equal(parsed.lang, 'fa');
  assert.equal(parsed.dir, 'rtl');
});
check('offline shell continues caching successful same-origin GET assets dynamically', () => {
  assert.match(sw, /caches\.match\(req\)\.then\(hit => hit \|\| fetch\(req\)/);
  assert.match(sw, /cache\.put\(req, copy\)/);
});

if (!process.exitCode) console.log(`Storage/sync v1 contract tests: ${passed} passed, 0 failed`);
