'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const cloud = read('cloud-sync.js');
const sql = read('supabase/migrations/202611290001_account_devices_approval.sql');
const admin = read('supabase/functions/study-admin/index.ts');
const sw = read('sw.js');
const html = read('index.html');

const checks = [
  ['offline reconnect restarts full account/device startup', () => {
    assert.match(cloud, /window\.addEventListener\('online',[\s\S]*?startSync\(false\)/);
    assert.match(cloud, /function startSync\(fromLogin\)[\s\S]*?loadAccountStatus\(\)[\s\S]*?registerCurrentDevice\(\)[\s\S]*?runSync\(true\)/);
    assert.match(cloud, /function scheduleStartupRetry\([^)]*\)[\s\S]*?startSync\(false\)/);
    assert.match(cloud, /scheduleStartupRetry\(/);
  }],
  ['failed cloud requests schedule bounded exponential retry', () => {
    assert.match(cloud, /function scheduleSyncRetry\([\s\S]*?Math\.min\(60000, 1800 \* Math\.pow\(1\.8, state\.syncRetryAttempt\+\+\)\)/);
    assert.match(cloud, /state\.dirty = true; setMeta\(\{ dirty: true \}\);[\s\S]*?scheduleSyncRetry\(\)/);
  }],
  ['signup is an approval request and sync is blocked until approved', () => {
    assert.match(cloud, /id="sosCloudSignup"/);
    assert.match(cloud, /approval_status !== 'approved'/);
    assert.match(cloud, /در انتظار تأیید مدیر/);
    assert.match(cloud, /if \(data\.access_token\) \{ storeSession\(data\); return startSync\(false\)/);
  }],
  ['legacy cloud accounts retain access while new profiles remain pending', () => {
    assert.match(sql, /left join public\.study_os_sync s on s\.user_id = u\.id/);
    assert.match(sql, /case when s\.user_id is not null then 'approved' else 'pending' end/);
    assert.match(sql, /on conflict \(user_id\) do nothing/);
  }],
  ['device limit is checked by a serialized database function', () => {
    assert.match(sql, /pg_advisory_xact_lock\(hashtextextended\(v_user_id::text, 0\)\)/);
    assert.match(sql, /if v_count >= 3 then/);
    assert.match(sql, /'device_limit'/);
    assert.match(sql, /v_status = 'revoked'[\s\S]*?'device_revoked'/);
  }],
  ['device registry reports online and current activity', () => {
    assert.match(sql, /online_until timestamptz/);
    assert.match(sql, /current_section text/);
    assert.match(sql, /study_os_device_heartbeat/);
    assert.match(sql, /sync_signal_at timestamptz/);
    assert.match(sql, /set sync_signal_at = v_row\.updated_at/);
    assert.match(cloud, /p_current_section: currentSectionLabel\(\)/);
    assert.match(cloud, /setInterval\(heartbeatDevice, 15000\)/);
  }],
  ['both cloud read and write validate approved account and active device', () => {
    assert.match(sql, /function public\.study_os_sync_read\(p_device_key text\)/);
    assert.match(sql, /function public\.study_os_sync_save\([\s\S]*?p_device_key text\s*\)/);
    assert.match(sql, /Device is not registered or has been revoked/);
    assert.match(cloud, /rpc\/study_os_sync_read/);
    assert.match(cloud, /p_device_key: getDeviceKey\(\)/);
    assert.match(sql, /function public\.study_os_sync_version\(p_device_key text\)/);
    assert.match(cloud, /rpc\/study_os_sync_version/);
    assert.match(cloud, /}, 8000\);/);
    assert.doesNotMatch(cloud, /table: 'study_os_sync'/);
    assert.match(cloud, /record\.sync_signal_at/);
    assert.match(cloud, /signaledAt > lastAppliedAt/);
  }],
  ['primary admin can approve/reject and revoke devices', () => {
    assert.match(admin, /action === 'approve_account' \|\| action === 'reject_account'/);
    assert.match(admin, /action === 'revoke_any_device'/);
    assert.match(admin, /action === 'restore_any_device'/);
    assert.match(admin, /body\.deviceId/);
    assert.match(admin, /\.eq\('id', deviceId\)/);
    assert.match(admin, /approval_status: approved \? 'approved' : 'rejected'/);
    assert.match(admin, /const isPrimaryAdmin = callerProfile\?\.role === 'admin' && callerProfile\?\.approved === true && callerProfile\?\.approval_status === 'approved'/);
  }],
  ['direct invitations are disabled in favor of self-signup approval requests', () => {
    assert.match(cloud, /درخواست ساخت حساب/);
    assert.doesNotMatch(cloud, /sosCloudInviteSetup|sosCloudSetPassword|studyOSCloudInvitePendingV79/);
    assert.match(admin, /if \(action === 'invite'\)[\s\S]*?Direct invitations are disabled/);
    assert.match(admin, /action === 'approve_account' \|\| action === 'reject_account'/);
  }],
  ['account manager UI exposes approvals and current device controls', () => {
    assert.match(cloud, /sosCloudAdminPanel/);
    assert.match(cloud, /appendAdminAction\(actions, 'تأیید حساب', 'approve', \{ accountAction: 'approve_account'/);
    assert.match(cloud, /dataset.revokeDevice = row.device_key/);
    assert.match(cloud, /dataset.restoreDevice = row.id/);
    assert.match(cloud, /adminRevokeDevice: device.id/);
    assert.match(cloud, /adminRestoreDevice: device.id/);
    assert.match(cloud, /device.activity_state === 'background'/);
    assert.match(cloud, /var online = device.status === 'active' && device.online === true/);
    assert.match(sql, /function public\.study_os_restore_device\(p_device_id uuid\)/);
    assert.match(sql, /function public\.study_os_admin_restore_device\(p_admin_user_id uuid, p_device_id uuid\)/);
  }],
  ['concurrent 401 responses share one rotating refresh-token request', () => {
    assert.match(cloud, /if \(state\.refreshPromise\) return state\.refreshPromise/);
    assert.match(cloud, /state\.refreshPromise = request\.then/);
    assert.match(cloud, /state\.refreshPromise = null/);
  }],
  ['service worker cache is bumped for installed devices', () => {
    assert.match(html, /cloud-sync\.js\?v=120/);
    const shellVersion = Number((sw.match(/const CACHE = 'study-os-shell-v(\\d+)'/) || [])[1] || 0);
    const registrationVersion = Number((cloud.match(/sw\\.js\\?v=(\\d+)/) || [])[1] || 0);
    assert.ok(shellVersion >= 124, 'expected the updated app-shell cache generation');
    assert.equal(registrationVersion, shellVersion, 'service-worker registration URL must match the cache generation');
    assert.match(sw, /study-os-shell-v\\d+/);
    assert.match(sw, /cloud-sync\.js\?v=120/);
  }],
];
let failed = 0;
for (const [name, fn] of checks) {
  try { fn(); console.log('ok - ' + name); }
  catch (error) { failed++; console.error('not ok - ' + name + '\n' + error.stack); }
}
console.log(`Account/device v96 contract tests: ${checks.length - failed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
