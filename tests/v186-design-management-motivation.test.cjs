'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
test('v186 responsive system covers desktop, tablet, compact phone and landscape',()=>{
 const css=read('study-os-native-shell-v184.css');
 for(const item of ['min-width:1200px','min-width:901px','max-width:900px','max-width:600px','max-width:380px','orientation:landscape','prefers-reduced-motion:reduce'])assert.ok(css.includes(item),item);
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/env\(safe-area-inset-bottom/);
 assert.match(css,/font-size:16px!important/);
});
test('daily motivation provides at least 40 bilingual messages and rotates by day of year',()=>{
 const js=read('home-dashboard-v170.js'),body=js.slice(js.indexOf('  function quoteFor(today)'),js.indexOf('  function nextAction(model)'));
 assert.ok((body.match(/^\s*\[/gm)||[]).length>=40);
 assert.match(body,/dayOfYear/);
 assert.match(js,/جملهٔ امروز/);
});
test('Cloud Space allows users to resend signup verification email without changing auth contracts',()=>{
 const js=read('cloud-sync.js');
 assert.match(js,/function resendVerification\(\)/);
 assert.match(js,/\/auth\/v1\/resend/);
 assert.match(js,/type: 'signup'/);
 assert.match(js,/sosCloudResendVerification/);
 assert.match(js,/state\.emailVerificationPending = true/);
});
test('suspended account restore stays server-authorized and preserves educational history',()=>{
 const js=read('cloud-sync.js'),edge=read('supabase/functions/study-admin/index.ts');
 assert.match(js,/بازگرداندن دسترسی حساب/);
 assert.match(js,/بازفعال‌سازی، کاربر می‌تواند دوباره وارد شود/);
 assert.match(js,/action === 'restore_account'/);
 assert.match(edge,/restore_account/);
 assert.match(edge,/isPrimaryAdmin/);
 assert.match(edge,/ban_duration: 'none'/);
 assert.match(edge,/preservedEducationalData: true/);
});
test('v186 CSS is loaded after shell styles and precached for installed PWA users',()=>{
 const html=read('index.html'),sw=read('sw.js'),shellCss=read('study-os-native-shell-v184.css');
 assert.match(html,/study-os-native-shell-v184\.css\?v=184/);
 assert.match(shellCss,/Study OS v186 — Figma-aligned responsive design layer/);
 assert.match(sw,/study-os-shell-v187/);
 assert.ok(sw.includes("'./study-os-native-shell-v184.css?v=184'"));
});
test('Test Center map adapts to a four-column touch layout without replacing answer services',()=>{
 assert.match(read('study-os-native-shell-v184.css'),/#answerWorkspace\.tc-v171-workspace/);
 assert.match(read('index.html'),/study-os-native-shell-v184\.css/);
});
