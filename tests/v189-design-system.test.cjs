const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

test('one application stylesheet replaces the legacy cascade', () => {
 const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
 const links = [...html.matchAll(/<link\b[^>]*href=["']([^"']+\.css(?:\?[^"']*)?)["'][^>]*>/gi)].map(m => m[1]);
 assert.deepEqual(links, ['./study-os-design-v189.css?v=189']);
 assert.doesNotMatch(html, /<style\b/i);
 for (const id of ['studyOS','answerWorkspace','sPanel']) assert.ok(html.includes('id="'+id+'"') || html.includes("id='"+id+"'"));
});

test('lazy functional modules retain scripts but no legacy CSS layers', () => {
 const source = fs.readFileSync(path.join(root, 'study-os-app-shell-v161.js'), 'utf8');
 assert.match(source, /styles:\s*\[\]/);
 for (const script of ['answer-sheet-core-v146.js','dashboard-library-v173.js','management-module-v174.js','cloud-space-module-v174.js']) assert.ok(source.includes(script));
});

test('exactly one CSS file remains in the source tree', () => {
 const found=[];
 const walk=dir=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.name==='.git'||entry.name==='node_modules')continue;const full=path.join(dir,entry.name);if(entry.isDirectory())walk(full);else if(entry.name.endsWith('.css'))found.push(path.relative(root,full).replace(/\\/g,'/'));}};
 walk(root);
 assert.deepEqual(found,['study-os-design-v189.css']);
});

test('the design system covers responsive, RTL, test, dark and a11y surfaces', () => {
 const css=fs.readFileSync(path.join(root,'study-os-design-v189.css'),'utf8');
 for(const needle of ['#studyOSMainNavigationV169','@media(max-width:900px)','body[data-v106-route="test"]','#studyOS.darkish','prefers-reduced-motion',':focus-visible']) assert.ok(css.includes(needle),'missing design support: '+needle);
});

test('offline shell activates v189 and removes previous shell caches', () => {
 const source=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 assert.match(source,/study-os-shell-v189/);
 assert.match(source,/study-os-design-v189\.css\?v=189/);
 assert.match(source,/key\s*!==\s*ACTIVE_CACHE/);
 assert.doesNotMatch(source,/study-os-fieldnote-v188\.css/);
});

test('the app still references its core data and cloud scripts', () => {
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const name of ['study-space-core-v122.js','cloud-sync.js','study-os-app-shell-v161.js','dashboard-v106.js','study-os-navigation-v182.js']) assert.ok(html.includes(name),'missing core script: '+name);
});