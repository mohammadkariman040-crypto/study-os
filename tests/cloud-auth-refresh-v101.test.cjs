'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const cloud = fs.readFileSync(path.join(root, 'cloud-sync.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

const checks = [
  ['HTTP errors preserve status, code and Retry-After metadata', () => {
    assert.match(cloud, /err\.status = res\.status/);
    assert.match(cloud, /err\.code = body\.code \|\| body\.error_code/);
    assert.match(cloud, /err\.retryAfter = retryAfter/);
  }],
  ['invalid refresh tokens clear only the cloud session and stop retry loops', () => {
    const start = cloud.indexOf('function requireFreshLogin');
    const end = cloud.indexOf('function api(', start);
    const fn = cloud.slice(start, end);
    assert.match(fn, /localStorage\.removeItem\(SESSION_KEY\)/);
    assert.match(fn, /stopRealtime\(\)/);
    assert.match(fn, /stopDeviceHeartbeat\(\)/);
    assert.match(fn, /state\.poll\) clearInterval/);
    assert.doesNotMatch(fn, /DATA_KEYS\.forEach|localStorage\.clear\(/);
    assert.match(fn, /اطلاعات آموزشی این دستگاه پاک نشده‌اند/);
  }],
  ['a refresh rotated by another tab is adopted instead of invalidating the session', () => {
    assert.match(cloud, /Another open tab may have rotated the one-time refresh token first/);
    assert.match(cloud, /latest\.refresh_token !== s\.refresh_token/);
  }],
  ['session changes in other tabs update Realtime auth and cloud UI', () => {
    assert.match(cloud, /event\.key === SESSION_KEY/);
    assert.match(cloud, /event: 'access_token'/);
  }],
  ['429 responses use bounded Retry-After-aware backoff', () => {
    assert.match(cloud, /err\.status === 429 \? Math\.max\(12000/);
    assert.match(cloud, /scheduleStartupRetry\(delayOverride\)/);
  }],
  ['installed clients receive the v101 cloud and Service Worker assets', () => {
    assert.match(html, /cloud-sync\.js\?v=120/);
    const shellVersion = Number((sw.match(/const CACHE = 'study-os-shell-v(\\d+)'/) || [])[1] || 0);
    const registrationVersion = Number((cloud.match(/sw\\.js\\?v=(\\d+)/) || [])[1] || 0);
    assert.ok(shellVersion >= 124);
    assert.equal(registrationVersion, shellVersion);
    assert.match(sw, /cloud-sync\.js\?v=120/);
  }],
];
let failed = 0;
for (const [name, fn] of checks) {
  try { fn(); console.log('ok - ' + name); }
  catch (error) { failed++; console.error('not ok - ' + name + '\\n' + error.stack); }
}
console.log(`Cloud auth recovery v101: ${checks.length - failed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
