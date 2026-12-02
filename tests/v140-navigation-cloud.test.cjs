'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const dashboard=read('dashboard-v106.js');
const cloud=read('cloud-sync.js');
const media=read('ui-quality-v4.js');
const headerCss=read('study-os-polish-v134.css')+'\n'+read('study-os-polish-v137.css');
const navigationCss=read('study-os-navigation-v138.css');
const sw=read('sw.js');

test('v140 preserves the established placement of Music, Cloud and Management',()=>{
 const nav=dashboard.slice(dashboard.indexOf('const nav = ['),dashboard.indexOf('const quoteSet'));
 assert.ok(!nav.includes('id:"music"'));
 assert.ok(!nav.includes('id:"cloud"'));
 assert.ok(nav.includes('id:"admin"'));
 assert.match(media,/nav\.insertBefore\(musicButton, railBottom \|\| null\)/);
 assert.match(media,/classList\.remove\('ui-more-music'\)/);
 assert.doesNotMatch(media,/focusSlot\.appendChild\(musicButton\)/);
 assert.match(dashboard,/cloud\.onclick=\(\)=>go\("cloud"\)/);
 assert.match(dashboard,/management\.onclick=\(\)=>go\("admin"\)/);
 assert.match(headerCss,/\.v134-global-topbar #v133Cloud/);
 assert.match(headerCss,/\.v134-global-topbar #v133Management/);
});

test('v140 opens Cloud as an independent workspace while keeping the global header visible',()=>{
 assert.match(cloud,/function ensureCloudWorkspace\(\)/);
 assert.match(cloud,/workspace\.id = 'sosCloudWorkspace'/);
 assert.match(cloud,/var workspace = ensureCloudWorkspace\(\)/);
 assert.match(cloud,/var management = byId\('sosManagementWorkspace'\)/);
 assert.match(cloud,/if \(management\) management\.hidden = true/);
 assert.match(cloud,/#sosCloudWorkspace\[hidden\]\{display:none!important\}/);
 assert.match(cloud,/#sosCloudWorkspace\{[\s\S]*inset:var\(--v134-global-offset,82px\) 0 0 0[\s\S]*z-index:1009000/);
 assert.match(cloud,/if \(!open && workspace\) workspace\.hidden = true/);
 assert.match(cloud,/closeCloudPanel: function \(\)/);
 assert.match(media,/closeCloudPanel\?\.\(\)/);
 assert.match(navigationCss,/#sosManagementWorkspace\{[\s\S]*inset:var\(--v134-global-offset,82px\) 0 0 0/);
 assert.match(cloud,/sw\.js\?v=138/);
});

test('v140 refreshes the installed offline shell without changing study data schemas',()=>{
 assert.match(sw,/v140: refresh the existing shell cache/);
 assert.match(sw,/study-os-shell-v138/);
 assert.match(cloud,/pasokhBargStudyOS_v2/);
 assert.match(cloud,/pasokhBargDigitalV2/);
});
