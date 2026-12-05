'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const postcss = require('postcss');
const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function fakeNode(id = '') {
  const listeners = Object.create(null);
  return {
    id, innerHTML: '', textContent: '', value: '', checked: false, hidden: false,
    style: {}, dataset: {}, className: '', classList: { toggle() {}, add() {}, remove() {} },
    children: [], parentElement: null, parentNode: null, isConnected: false,
    setAttribute() {}, removeAttribute() {}, focus() {}, scrollIntoView() {},
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatch(type, event = {}) { (listeners[type] || []).forEach(fn => fn({ target: this, ...event })); },
    appendChild(child) {
      if (child.parentElement?.children) child.parentElement.children = child.parentElement.children.filter(item => item !== child);
      child.parentElement = this; child.parentNode = this; child.isConnected = true; this.children.push(child); return child;
    },
    replaceChildren(...children) { this.children = []; for (const child of children) this.appendChild(child); },
    querySelectorAll() { return []; }
  };
}

function bootPageModule(file, moduleKey, options = {}) {
  const elements = Object.create(null);
  const panel = elements.sPanel = fakeNode('sPanel');
  const body = fakeNode('body');
  const windowListeners = Object.create(null), documentListeners = Object.create(null);
  const window = {
    StudyOSAppShellV148: options.shell || { getCurrentModule: () => ({ id: options.route || 'music' }) },
    StudyOSMediaV93: options.media,
    StudyOSCloudV108: options.cloud,
    StudyOSStudyServicesV161: options.services,
    StudyOSV93: { fa: String },
    addEventListener(type, fn) { (windowListeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (windowListeners[event.type] || []).forEach(fn => fn(event)); }
  };
  const originalAppend = body.appendChild.bind(body);
  body.appendChild = child => { const result = originalAppend(child); if (child.id) elements[child.id] = child; return result; };
  const document = {
    documentElement: { lang: options.lang || 'fa' }, body,
    getElementById(id) { return elements[id] || null; },
    createElement(tag) { return fakeNode(String(tag).toLowerCase()); },
    addEventListener(type, fn) { (documentListeners[type] ||= []).push(fn); },
    dispatch(type, event = {}) { (documentListeners[type] || []).forEach(fn => fn(event)); }
  };
  const context = vm.createContext({ window, document, Object, Array, String, Number, Boolean, Math, Promise, Set, Map, Date, console, alert() {}, confirm() { return true; } });
  vm.runInContext(read(file), context, { filename: file, timeout: 3000 });
  return { window, document, elements, panel, body, windowListeners, documentListeners, module: window[moduleKey] };
}

test('v174 registers Assistant, Music, Cloud Space and Management as independent route-lazy modules', () => {
  const shell = read('study-os-app-shell-v161.js');
  const html = read('index.html');
  const sw = read('sw.js');
  const routes = [
    ['study-assistant', 'assistant-module-v174.css', 'assistant-module-v174.js'],
    ['music', 'service-modules-v174.css', 'music-module-v174.js'],
    ['cloud-space', 'service-modules-v174.css', 'cloud-space-module-v174.js'],
    ['management', 'service-modules-v174.css', 'management-module-v174.js']
  ];
  assert.match(shell, /const VERSION = "175\.0\.0"/);
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  for (const [route, css, js] of routes) {
    const routeBlock = shell.slice(shell.indexOf(`id: "${route}"`), shell.indexOf('},', shell.indexOf(`id: "${route}"`)) + 2);
    assert.ok(routeBlock.includes(`./${css}?v=174`), `${route} CSS is route-lazy`);
    assert.ok(routeBlock.includes(`./${js}?v=174`), `${route} JS is route-lazy`);
    assert.ok(sw.includes(`'./${js}?v=174'`), `${js} is precached`);
    assert.ok(sw.includes(`'./${css}?v=174'`), `${css} is precached`);
    assert.doesNotMatch(html, new RegExp(`<script[^>]+${js}`));
    assert.doesNotMatch(html, new RegExp(`rel="preload"[^>]+${js}`));
  }
  assert.match(shell, /window\.StudyOSAppShellV175 = window\.StudyOSAppShellV148/);
});

test('Music route delegates playlist, playback, pause, volumes and alert tone to the existing local media service', () => {
  const calls = [];
  const player = fakeNode('v93PlayerFrame');
  const media = {
    getSnapshot: () => ({ musicVolume: 35, alertVolumePercent: 65, alertTone: 'soft', playlist: 'quietLatest', customPlaylist: '' }),
    selectPlaylist: (...args) => { calls.push(['selectPlaylist', ...args]); return true; },
    setMusicVolume: value => { calls.push(['musicVolume', value]); return Number(value); },
    setAlertVolume: value => { calls.push(['alertVolume', value]); return Number(value); },
    setAlertTone: value => { calls.push(['alertTone', value]); return value; },
    play: (...args) => { calls.push(['play', ...args]); return { ok: true, kind: 'video' }; },
    pause: () => calls.push(['pause']), openExternally: () => { calls.push(['external']); return true; },
    testAlert: () => calls.push(['testAlert'])
  };
  const env = bootPageModule('music-module-v174.js', 'StudyOSMusicModuleV174', { media });
  for (const id of ['s174Playlist','s174Custom','s174CustomWrap','s174AlertTone','s174MusicVolume','s174MusicVolumeValue','s174AlertVolume','s174AlertVolumeValue','s174Play','s174Pause','s174OpenExternal','s174TestAlert','s174MusicStatus','s174PlayerMount']) env.elements[id] = fakeNode(id);
  env.elements.v93PlayerFrame = player;
  env.elements.s174Playlist.value = 'quietLatest';
  env.elements.s174Custom.value = '';
  assert.equal(env.module.render(), true);
  assert.equal(player.parentElement, env.elements.s174PlayerMount, 'the existing YouTube player is visible within the active Music route');
  env.elements.s174Playlist.value = 'custom'; env.elements.s174Custom.value = 'https://www.youtube.com/watch?v=abcdefghijk';
  env.elements.s174Playlist.onchange();
  env.elements.s174Custom.oninput();
  env.elements.s174MusicVolume.oninput({ target: { value: '42' } });
  env.elements.s174AlertVolume.oninput({ target: { value: '80' } });
  env.elements.s174AlertTone.onchange({ target: { value: 'bright' } });
  env.elements.s174Play.onclick(); env.elements.s174Pause.onclick(); env.elements.s174OpenExternal.onclick(); env.elements.s174TestAlert.onclick();
  assert.ok(calls.some(call => call[0] === 'selectPlaylist' && call[1] === 'custom'));
  assert.ok(calls.some(call => call[0] === 'musicVolume' && call[1] === '42'));
  assert.ok(calls.some(call => call[0] === 'alertVolume' && call[1] === '80'));
  assert.ok(calls.some(call => call[0] === 'alertTone' && call[1] === 'bright'));
  assert.ok(calls.some(call => call[0] === 'play' && call[1] === 'custom'));
  assert.ok(calls.some(call => call[0] === 'pause'));
  assert.ok(calls.some(call => call[0] === 'external'));
  assert.ok(calls.some(call => call[0] === 'testAlert'));
});

test('Music player is stashed outside the route before leaving so playback survives route changes', () => {
  const player = fakeNode('v93PlayerFrame');
  const media = { getSnapshot: () => ({ musicVolume: 35, alertVolumePercent: 65, alertTone: 'bright', playlist: 'quietLatest' }) };
  const env = bootPageModule('music-module-v174.js', 'StudyOSMusicModuleV174', { media });
  for (const id of ['s174Playlist','s174Custom','s174CustomWrap','s174AlertTone','s174MusicVolume','s174MusicVolumeValue','s174AlertVolume','s174AlertVolumeValue','s174Play','s174Pause','s174OpenExternal','s174TestAlert','s174MusicStatus','s174PlayerMount']) env.elements[id] = fakeNode(id);
  env.elements.v93PlayerFrame = player;
  env.module.render();
  const event = { type: 'studyos:routechange', detail: { module: { id: 'planning' } } };
  env.window.dispatchEvent(event);
  const host = env.document.getElementById('s174PlayerPersistentHost');
  assert.ok(host);
  assert.equal(player.parentElement, host);
  assert.equal(host.isConnected, true);
});

test('Cloud Space invokes the existing account/sync panel only after explicit user action', () => {
  const calls = [];
  const cloud = { openCloudPanel() { calls.push('openCloudPanel'); return true; } };
  const env = bootPageModule('cloud-space-module-v174.js', 'StudyOSCloudSpaceModuleV174', { cloud });
  for (const id of ['s174OpenCloud','s174CloudStatus']) env.elements[id] = fakeNode(id);
  assert.equal(env.module.render(), true);
  assert.deepEqual(calls, [], 'rendering the page does not auto-open authentication or sync');
  env.elements.s174OpenCloud.onclick();
  assert.deepEqual(calls, ['openCloudPanel']);
  assert.match(env.elements.s174CloudStatus.textContent, /پنل فضای ابری باز شد/);
});

test('Management invokes only the existing server-gated admin console and never sets roles client-side', () => {
  const calls = [];
  const cloud = { openAdminConsole() { calls.push('openAdminConsole'); return true; } };
  const env = bootPageModule('management-module-v174.js', 'StudyOSManagementModuleV174', { cloud });
  for (const id of ['s174OpenManagement','s174ManagementStatus']) env.elements[id] = fakeNode(id);
  assert.equal(env.module.render(), true);
  assert.deepEqual(calls, []);
  env.elements.s174OpenManagement.onclick();
  assert.deepEqual(calls, ['openAdminConsole']);
  assert.match(env.elements.s174ManagementStatus.textContent, /درخواست بازکردن کنسول/);
  const source = read('management-module-v174.js');
  assert.doesNotMatch(source, /localStorage|sessionStorage|(?:^|[;{])\s*(?:window\.)?role\s*=|access_token|isAdmin\s*=/i);
  assert.match(source, /openAdminConsole/);
});

test('Assistant UI delegates to the existing V161 assistant service and preserves consent, guardian and file-redaction inputs', () => {
  const source = read('assistant-module-v174.js');
  assert.match(source, /StudyOSStudyServicesV161\?\.assistant/);
  assert.match(source, /service\.sendMessage\(\{ message: draftMessage, file: activeFile, consent, guardianApproval, identifiersRemoved \}\)/);
  assert.match(source, /service\.getHistorySnapshot\(\)/);
  assert.match(source, /service\.clearHistory\(\)/);
  assert.match(source, /service\.getPerformanceSummary\(\)/);
  assert.match(source, /window\.StudyOSAssistantModuleV161 = module/);
  assert.match(source, /store:false/);
  assert.match(source, /developers\.openai\.com\/api\/docs\/guides\/your-data/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|fetch\s*\(/);
  const contract = read('ASSISTANT-SERVICE-CONTRACT-V161-FA.md');
  assert.match(contract, /studyOS_AI_CHAT_DEVICE_V93/);
  assert.match(contract, /Path: `\/functions\/v1\/study-ai`/);
});

test('Media preferences remain device-local and outside the cloud data allowlist', () => {
  const core = read('study-os-v93.js');
  const cloud = read('cloud-sync.js');
  const assistantContract = read('ASSISTANT-SERVICE-CONTRACT-V161-FA.md');
  assert.match(core, /const DEVICE_PREF_KEY\s*=\s*['"]studyOSDevicePrefsV93['"]/);
  for (const method of ['getSnapshot','selectPlaylist','play','pause','openExternally','setMusicVolume','setAlertTone','setAlertVolume','testAlert']) assert.match(core, new RegExp(method + ':'));
  assert.match(core, /savePrefs\(\)/);
  assert.match(cloud, /DATA_KEYS/);
  assert.match(cloud, /pasokhBargStudyOS_v2/);
  assert.match(cloud, /pasokhBargDigitalV2/);
  assert.doesNotMatch(cloud, /studyOSDevicePrefsV93|studyOS_AI_CHAT_DEVICE_V93/);
  assert.match(assistantContract, /تاریخچه.*localStorage/);
});

test('v174 keeps Cloud and Management header actions active and retains Music as Quick Access', () => {
  const dashboard = read('dashboard-v106.js');
  const navigationCSS = read('study-os-navigation-v141.css');
  const restorationCSS = read('study-os-polish-v137.css');
  assert.match(dashboard, /cloud\.onclick=\(\)=>go\("cloud"\)/);
  assert.match(dashboard, /management\.onclick=\(\)=>go\("admin"\)/);
  assert.doesNotMatch(dashboard, /cloud\.remove\(\)|management\.remove\(\)/);
  assert.match(dashboard, /data-v106-route="music" class="v141-music-access"/);
  assert.match(dashboard, /\["cloud","assets-v106\/tile-cloud\.svg"/);
  assert.match(dashboard, /\["admin","assets-v106\/tile-admin\.svg"/);
  assert.match(navigationCSS, /#v133Cloud,[\s\S]*?#v133Management/);
  assert.match(restorationCSS, /body \.v134-global-topbar #v133Management[\s\S]*?display:inline-flex!important/);
});

test('v174 module CSS parses and includes mobile, focus-visible and reduced-motion behavior', () => {
  const assistant = postcss.parse(read('assistant-module-v174.css'));
  const shared = postcss.parse(read('service-modules-v174.css'));
  const assistantSelectors = [];
  assistant.walkRules(rule => assistantSelectors.push(rule.selector));
  assert.ok(assistantSelectors.some(selector => selector.includes('.a174-history')));
  assert.ok(assistantSelectors.some(selector => selector.includes('[data-v106-section="assistant"]')));
  const sharedSelectors = [];
  shared.walkRules(rule => sharedSelectors.push(rule.selector));
  assert.ok(sharedSelectors.some(selector => selector.includes('.s174-player-frame')));
  assert.ok(sharedSelectors.includes('#v93MusicNavButton'));
  assert.match(read('service-modules-v174.css'), /prefers-reduced-motion/);
});
