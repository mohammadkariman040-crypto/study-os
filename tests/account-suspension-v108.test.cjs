'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const cloud = read('cloud-sync.js');
const admin = read('supabase/functions/study-admin/index.ts');
const migration = read('supabase/migrations/202611290005_account_suspension.sql');
const sw = read('sw.js');
const html = read('index.html');
const dashboard = read('dashboard-v106.js');

const checks = [
  ['suspension is an additive reversible profile state and leaves snapshots untouched', () => {
    assert.match(migration, /add column if not exists access_suspended boolean not null default false/);
    assert.match(migration, /suspended_at timestamptz/);
    assert.match(migration, /suspended_by uuid references auth\.users\(id\)/);
    assert.doesNotMatch(migration, /delete from|truncate|drop table/i);
  }],
  ['only the primary administrator can suspend or restore approved non-admin accounts', () => {
    assert.match(admin, /'suspend_account', 'restore_account'/);
    assert.match(admin, /existing\.role === 'admin'.*cannot be suspended/);
    assert.match(admin, /existing\.approved !== true \|\| existing\.approval_status !== 'approved'/);
    assert.match(admin, /existing\.access_suspended === true.*Account is already suspended/);
    assert.match(admin, /ban_duration: '876000h'/);
    assert.match(admin, /ban_duration: 'none'/);
    assert.match(admin, /educationalDataPreserved: true/);
  }],
  ['suspended identities cannot use account administration or study sync', () => {
    assert.match(admin, /callerProfile\?\.access_suspended === true && action !== 'account_status'/);
    assert.match(admin, /access_suspended,suspended_at/);
    assert.match(cloud, /state\.profile\.access_suspended === true/);
    assert.match(cloud, /latest\.access_suspended !== true && latest\.approved === true/);
    assert.match(cloud, /if \(!state\.profile \|\| state\.profile\.approved !== true \|\| state\.profile\.access_suspended === true\)/);
  }],
  ['admin account cards offer suspension and restoration without deleting user data', () => {
    assert.match(cloud, /accountAction: 'suspend_account'/);
    assert.match(cloud, /accountAction: 'restore_account'/);
    assert.match(cloud, /value="suspended"/);
    assert.match(cloud, /تعلیق دسترسی حساب/);
    assert.match(cloud, /بازگرداندن دسترسی حساب/);
    assert.match(admin, /preservedEducationalData: true/);
    assert.doesNotMatch(admin, /deleteUser\(|from\('study_os_sync'\)\.delete/);
  }],
  ['Study OS management route opens the existing protected approval console', () => {
    assert.match(dashboard, /typeof cloudAPI\?\.openAdminConsole === "function"/);
    assert.match(cloud, /window\.StudyOSCloudV108/);
  }],
  ['v108 cloud client and service worker share the same cache generation', () => {
    assert.match(html, /cloud-sync\.js\?v=137/);
    const shellVersion = Number((sw.match(/const CACHE = 'study-os-shell-v(\d+)'/) || [])[1] || 0);
    const registrationVersion = Number((cloud.match(/sw\.js\?v=(\d+)/) || [])[1] || 0);
    assert.ok(shellVersion >= 124, 'expected the updated app-shell cache generation');
    assert.equal(registrationVersion, shellVersion, 'service-worker registration URL must match the cache generation');
    assert.match(sw, /cloud-sync\.js\?v=137/);
    assert.match(sw, /study-os-shell-v\d+/);
  }]
];
let failed = 0;
for (const [name, fn] of checks) {
  try { fn(); console.log('ok - ' + name); }
  catch (error) { failed++; console.error('not ok - ' + name + '\n' + error.stack); }
}
console.log(`Account suspension v108 contract tests: ${checks.length - failed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
