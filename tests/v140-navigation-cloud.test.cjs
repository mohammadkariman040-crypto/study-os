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
const sw=read('sw.js');

test('v140 preserves the intended locations of Music, Cloud and Management',()=>{
 const nav=dashboard.slice(dashboard.indexOf('const nav = ['),dashboard.indexOf('const quoteSet'));
 assert.ok(!nav.includes('id:"music"'));
 assert.ok(!nav.includes('id:"cloud"'));
 assert.ok(nav.includes('id:"admin"'));
 assert.match(media,/nav\.insertBefore\(musicButton,\s*railBottom\s*\|\|\s*null\)/);
 assert.doesNotMatch(media,/focusSlot\.appendChild\(musicButton\)/);
 assert.doesNotMatch(media,/classList\.add\('ui-more-music'\)/);
 assert.match(dashboard,/cloud\.onclick=\(\)=>go\("cloud"\)/);
 assert.match(dashboard,/management\.onclick=\(\)=>go\("admin"\)/);
 assert.match(headerCss,/\.v134-global-topbar #v133Cloud/);
 assert.match(headerCss,/\.v134-global-topbar #v133Management/);
});

test('v140 opens Cloud as a separate full workspace and switches cleanly from Management',()=>{
 assert.match(cloud,/function ensureCloudWorkspace\(\)/);
 assert.match(cloud,/workspace\.id = 'sosCloudWorkspace'/);
 assert.match(cloud,/var workspace = ensureCloudWorkspace\(\)/);
 assert.match(cloud,/var management = byId\('sosManagementWorkspace'\)/);
 assert.match(cloud,/if \(management\) management\.hidden = true/);
 assert.match(cloud,/#sosCloudWorkspace\[hidden\]\{display:none!important\}/);
 assert.match(cloud,/#sosCloudWorkspace\{[\s\S]*position:fixed!important[\s\S]*z-index:1009000/);
 assert.match(cloud,/if \(!open && workspace\) workspace\.hidden = true/);
 assert.match(media,/cloudWorkspace\.hidden = true/);
 assert.match(cloud,/if \(!byId\('sosCloudPanel'\)\)[\s\S]*?buildUI\(\)/);
 assert.match(cloud,/sw\.js\?v=140/);
});

test('v140 refreshes the installed offline shell without changing study data schemas',()=>{
 assert.match(sw,/v140: reinstall this shell/);
 assert.match(sw,/study-os-shell-v140/);
 assert.match(cloud,/pasokhBargStudyOS_v2/);
 assert.match(cloud,/pasokhBargDigitalV2/);
});
