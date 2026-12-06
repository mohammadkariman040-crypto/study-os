'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

const html=read('index.html');
const js=read('dashboard-v106.js');
const cloud=read('cloud-sync.js');
const media=read('ui-quality-v4.js');
const css=read('study-os-refresh-v127.css');
const mobile130=read('study-os-polish-v134.css');
const sw=read('sw.js');

test('v127 global layer is the final responsive stylesheet and cached offline',()=>{
  assert.ok(html.includes('./study-os-refresh-v127.base-v155.css?v=155'));
  assert.ok(sw.includes("'./study-os-refresh-v127.base-v155.css?v=155'"));
  assert.match(sw,/study-os-shell-v143/);
  assert.match(cloud,/sw\.js\?v=143/);
  const links=[...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)].map(x=>x[0]);
  assert.match(links.at(-1),/study-os-native-shell-v182\.css\?v=182/);
  assert.ok(links.some(link=>/study-os-navigation-v169\.css\?v=169/.test(link)),'v169 navigation remains loaded before v175 responsive layer');
  assert.ok(mobile130.includes('display:none!important'));
  assert.ok(html.includes('study-os-navigation-v141.css?v=141'));
  assert.ok(html.includes('study-os-liquid-glass-v143.css?v=143'));
  assert.ok(sw.includes("'./study-os-liquid-glass-v143.css?v=143'"));
  assert.ok(sw.includes("'./study-os-navigation-v141.css?v=141'"));
});

test('v141 places Cloud and Management in the dashboard and Music in Quick Access',()=>{
  const nav=js.slice(js.indexOf('const nav = ['),js.indexOf('const quoteSet'));
  for(const id of ['home','library','test','planner','calendar','tasks','stopwatch','review','settings','assistant','reports'])assert.ok(nav.includes('id:"'+id+'"')||nav.includes('tab:"'+id+'"'),id);
  assert.ok(!nav.includes('id:"music"'),'Music has one Quick Access entry, not a route-rail duplicate');
  assert.ok(!nav.includes('id:"cloud"'),'Cloud has a dashboard tile and global header action, not a duplicate legacy rail entry');
  assert.ok(nav.includes('id:"admin"'));
  assert.ok(js.includes('["cloud","assets-v106/tile-cloud.svg"'));
  assert.ok(js.includes('["admin","assets-v106/tile-admin.svg"'));
  assert.ok(js.includes('data-v106-route="music" class="v141-music-access"'));
  assert.doesNotMatch(js,/cloud\.remove\(\)|management\.remove\(\)/,'v174 keeps both global header actions available');
  assert.ok(js.includes('cloud.onclick=()=>go("cloud")') && js.includes('management.onclick=()=>go("admin")'));
  assert.ok(read('study-os-polish-v137.css').includes('body .v134-global-topbar #v133Management'));
  assert.ok(js.includes('buildTopbar();$("v106Rail")?.remove();'));
  assert.match(media,/nav\.insertBefore\(musicButton,\s*railBottom\s*\|\|\s*null\)/);
  assert.doesNotMatch(media,/focusSlot\.appendChild\(musicButton\)/);
  assert.ok(js.includes('openAdminConsole'));
  assert.ok(js.includes('v133Cloud'));
  assert.ok(js.includes('data-v106-route="cloud"') === false, 'Cloud access is provided by the persistent header and home module grid');
  assert.ok(js.includes('v93MusicNavButton'));
});

test('quick notes now live inside the synced study data store with one-time legacy migration',()=>{
  assert.ok(js.includes('legacy.studyOSQuickNotesV127'));
  assert.ok(js.includes('API?.save'));
  assert.ok(js.includes('localStorage.getItem(NOTE_KEY)'));
  assert.ok(js.includes('localStorage.removeItem(NOTE_KEY)'));
  assert.ok(cloud.includes("'pasokhBargStudyOS_v2'"));
  assert.ok(cloud.includes('یادداشت‌های سریع'));
  assert.ok(!cloud.includes('studyOSQuickNotesV106'));
});

test('device preferences stay local while the shared academic workspace sync scope is explicit',()=>{
  assert.ok(cloud.includes('تمام داده‌های آموزشی مشترک'));
  for(const term of ['آزمون‌ها','پاسخ‌ها','برنامه‌ها','تقویم','کارها','مرورها','جلسه‌های مطالعه','یادداشت‌های سریع'])assert.ok(cloud.includes(term),term);
  assert.ok(cloud.includes('تنظیمات ظاهری، قلم، اعلان‌ها و چیدمان هر دستگاه جداگانه باقی می‌مانند'));
});

test('calm desktop and mobile layout reduces chrome and keeps key actions reachable',()=>{
  for(const id of ['osPrismPowerToggle','osMotionToggle','osPrismSettingsToggle','themeMode','osFontToggle','sExport','sRestore'])assert.ok(css.includes('#'+id),id);
  assert.match(css,/v106-nav-group button\[data-v106-route="library"\]/);
  assert.match(css,/v106-nav-group button\[data-v106-route="reports"\]/);
  assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/hero-v110\.svg/);
  assert.match(js,/plan-plant\.svg/);
  assert.match(js,/daily-motivation\.svg/);
  assert.match(css,/prefers-reduced-motion/);
});

test('new stylesheet and reused illustrations exist in the offline-capable repository',()=>{
  for(const asset of ['study-os-refresh-v127.css','study-os-navigation-v141.css','assets-v106/hero-v110.svg','assets-v106/plan-plant.svg','assets-v106/daily-motivation.svg','assets-v106/tile-assistant.svg','assets-v106/tile-cloud.svg','assets-v106/tile-admin.svg','assets-v106/tile-music.svg'])assert.ok(fs.existsSync(path.join(root,asset)),asset);
});
