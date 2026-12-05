'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const postcss = require('postcss');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const core = read('study-space-core-v122.js');

function bootServices(options = {}) {
  const calls = [];
  const listenersByEvent = Object.create(null);
  const values = new Map(Object.entries(options.storage || {}));
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    key(index) { return [...values.keys()][index] ?? null; },
    get length() { return values.size; }
  };
  let id = 0;
  const data = options.data || {
    plans: {}, tasks: {}, sessions: [], settings: { selectedDate: '2026-12-03', stopwatch: null, selectedGoal: 3600 },
    calendarEvents: [], recurringClasses: [], legacy: {}, externalTests: []
  };
  const window = {
    localStorage: storage,
    fetch: options.fetch || (async () => ({ ok: true, status: 200, json: async () => ({ text: 'پاسخ آزمایشی', quota: { used: 1, limit: 5 } }) })),
    AbortController,
    btoa: globalThis.btoa?.bind(globalThis),
    StudyOSV93: {
      calendarDateTools: {
        jalaliParts: () => ({ y: 1405, m: 9, d: 12 }),
        jalaliKey: value => `${value.y}-${String(value.m).padStart(2, '0')}-${String(value.d).padStart(2, '0')}`
      }
    },
    addEventListener(type, fn) { (listenersByEvent[type] ||= []).push(fn); },
    removeEventListener(type, fn) { listenersByEvent[type] = (listenersByEvent[type] || []).filter(item => item !== fn); },
    dispatchEvent(event) { calls.push(event); (listenersByEvent[event.type] || []).forEach(fn => fn(event)); return true; }
  };
  class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  let selectedDate = '2026-12-03';
  let saveFails = false;
  function plansFor(date) { return data.plans[date] ||= []; }
  function tasksFor(date) { return data.tasks[date] ||= []; }
  function planFind() { return null; }
  function setPlanTaskStateV58() { return false; }
  const context = vm.createContext({
    window, CustomEvent, data, activeTab: 'dash', selectedDate, URL, AbortController,
    emitStudyCoreEvent: (name, detail) => window.dispatchEvent(new CustomEvent('studyos:study:' + name, { detail })),
    save: () => { calls.push({ type: 'save' }); return !saveFails; },
    setTab: tab => calls.push({ type: 'tab', tab }), render: () => calls.push({ type: 'render' }), renderCalendar: () => calls.push({ type: 'render-calendar' }),
    getExamDB: () => ({ subjects: [{ name: 'Biology' }], books: [] }), getSubjects: () => ['Biology', 'Chemistry'],
    makeId: () => `generated-${++id}`, fa: String, fmt: String, dateFull: String, today: () => '2026-12-03',
    dateLabel: String, addDays: (date, count) => `${date}:${count}`,
    saveSelectedDate: date => { context.selectedDate = date; selectedDate = date; data.settings.selectedDate = date; },
    get selectedDate() { return selectedDate; }, set selectedDate(value) { selectedDate = value; },
    plansFor, tasksFor, planFind, setPlanTaskStateV58, movePlan: () => {},
    sessionsFor: date => data.sessions.filter(item => item.date === date), elapsed: timer => timer?.accumulatedSeconds || 0,
    startStopwatch: () => {}, pauseStopwatch: () => {}, finishStopwatch: () => {}, resetStopwatch: () => {},
    resumeAfterGoalPrompt: () => {}, keepGoalPaused: () => {}, playChime: () => Promise.resolve(true),
    get clockHandle() { return null; }, startClock: () => {}, clearClock: () => {},
    testRows: () => [], getTotals: () => ({}), getReportRange: () => ({ from: '2026-12-01', to: '2026-12-03' }), console
  });
  const start = core.indexOf('const legacyStudyApi=window.StudyOSV93=');
  const end = core.lastIndexOf('\n})();');
  assert.ok(start >= 0 && end > start);
  vm.runInContext(core.slice(start, end), context, { timeout: 3000 });
  window.StudyOSV93.calendarDateTools = { jalaliParts: () => ({ y: 1405, m: 9, d: 12 }), jalaliKey: value => `${value.y}-${String(value.m).padStart(2, '0')}-${String(value.d).padStart(2, '0')}` };
  window.StudyOSV93.assistantContextV161 = { buildPerformanceSummary: () => 'خلاصهٔ عملکرد آزمایشی' };
  return { window, calls, data, context, storage, values, listenersByEvent, get saveFails() { return saveFails; }, set saveFails(value) { saveFails = value; } };
}

function validStorage(extra = {}) {
  return {
    studyOSCloudConfigV79: JSON.stringify({ url: 'https://example.supabase.co', key: 'public-anon-key' }),
    studyOSCloudSessionV79: JSON.stringify({ access_token: 'user-access-token' }),
    ...extra
  };
}

function bootShell() {
  const appended = [];
  const listeners = Object.create(null);
  const location = { pathname: '/', search: '', hash: '' };
  const head = { appendChild(node) { node.parentNode = head; appended.push(node); queueMicrotask(() => node.onload?.()); return node; }, removeChild(node) { node.parentNode = null; } };
  const document = { head, createElement(tag) { return { tagName: String(tag).toUpperCase(), setAttribute(name, value) { this[name] = value; } }; }, addEventListener() {} };
  const window = {
    location,
    history: { pushState(_state, _title, url) { location.hash = '#' + String(url).split('#')[1]; }, replaceState(_state, _title, url) { location.hash = '#' + String(url).split('#')[1]; } },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatchEvent(event) { (listeners[event.type] || []).forEach(fn => fn(event)); },
    CustomEvent: class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  };
  vm.runInNewContext(read('study-os-app-shell-v161.js'), { window, document, Promise, Map, Set, Object, String, Array, Number, Boolean, TypeError, Error, queueMicrotask, setTimeout, console });
  return { api: window.StudyOSAppShellV148, window, appended };
}

test('v161 exposes the Assistant service while preserving previous shared-service aliases', () => {
  const { window } = bootServices();
  const api = window.StudyOSStudyServicesV161;
  assert.ok(api);
  for (const version of [151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161]) assert.equal(window[`StudyOSStudyServicesV${version}`], api);
  assert.equal(api.assistant.historyKey, 'studyOS_AI_CHAT_DEVICE_V93');
  assert.equal(api.assistant.historyLimit, 80);
  for (const method of ['getHistorySnapshot', 'getPerformanceSummary', 'getStatus', 'clearHistory', 'sendMessage']) assert.equal(typeof api.assistant[method], 'function');
});

test('Assistant loads at most the newest 80 local messages and returns detached snapshots', () => {
  const messages = Array.from({ length: 85 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', text: `message-${i}`, time: 't' }));
  const { window } = bootServices({ storage: { studyOS_AI_CHAT_DEVICE_V93: JSON.stringify(messages) } });
  const assistant = window.StudyOSStudyServicesV161.assistant;
  const snapshot = assistant.getHistorySnapshot();
  assert.equal(snapshot.length, 80);
  assert.equal(snapshot[0].text, 'message-5');
  snapshot[0].text = 'changed'; snapshot.push({ role: 'user', text: 'fake' });
  assert.equal(assistant.getHistorySnapshot()[0].text, 'message-5');
});

test('Clearing Assistant history removes only the device-local chat key', () => {
  const { window, values } = bootServices({ storage: { ...validStorage(), studyOS_AI_CHAT_DEVICE_V93: JSON.stringify([{ role: 'user', text: 'keep private' }]), unrelated: 'preserve' } });
  const assistant = window.StudyOSStudyServicesV161.assistant;
  const result = assistant.clearHistory();
  assert.equal(result.ok, true);
  assert.equal(result.code, 'cleared');
  assert.equal(assistant.getHistorySnapshot().length, 0);
  assert.equal(values.has('studyOS_AI_CHAT_DEVICE_V93'), false);
  assert.equal(values.get('unrelated'), 'preserve');
  assert.equal(values.has('pasokhBargStudyOS_v2'), false);
});

test('Consent, guardian approval, and file redaction are required before any network call', async () => {
  let networkCalls = 0;
  const { window } = bootServices({ storage: validStorage(), fetch: async () => { networkCalls++; return { ok: true, json: async () => ({ text: 'ok' }) }; } });
  const assistant = window.StudyOSStudyServicesV161.assistant;
  assert.equal((await assistant.sendMessage({ message: 'سلام' })).code, 'consent-required');
  assert.equal((await assistant.sendMessage({ message: 'سلام', consent: true })).code, 'guardian-required');
  const file = { name: 'report.pdf', type: 'application/pdf', size: 4, arrayBuffer: async () => new Uint8Array([1, 2]).buffer };
  assert.equal((await assistant.sendMessage({ file, consent: true, guardianApproval: true })).code, 'redaction-required');
  assert.equal(networkCalls, 0);
});

test('Authenticated request preserves the existing study-ai contract and local-only history', async () => {
  const requests = [];
  const { window, values } = bootServices({ storage: { ...validStorage(), studyOS_AI_CHAT_DEVICE_V93: JSON.stringify([{ role: 'user', text: 'پرسش قبلی', time: 't' }]) }, fetch: async (url, init) => {
    requests.push({ url, init });
    return { ok: true, status: 200, json: async () => ({ text: 'پاسخ امن', quota: { used: 1, limit: 5 } }) };
  }});
  const assistant = window.StudyOSStudyServicesV161.assistant;
  const result = await assistant.sendMessage({ message: 'این نتیجه را توضیح بده', consent: true, guardianApproval: true });
  assert.equal(result.ok, true);
  assert.equal(result.value.text, 'پاسخ امن');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://example.supabase.co/functions/v1/study-ai');
  assert.equal(requests[0].init.method, 'POST');
  assert.equal(requests[0].init.headers.apikey, 'public-anon-key');
  assert.equal(requests[0].init.headers.Authorization, 'Bearer user-access-token');
  const body = JSON.parse(requests[0].init.body);
  assert.equal(body.action, 'chat');
  assert.equal(body.message, 'این نتیجه را توضیح بده');
  assert.deepEqual(body.history, [{ role: 'user', content: 'پرسش قبلی' }]);
  assert.equal(body.studentContext, 'خلاصهٔ عملکرد آزمایشی');
  assert.equal(body.guardianApproval, true);
  assert.equal(body.fileIdentifiersRemoved, false);
  assert.equal(Object.hasOwn(body, 'file'), true);
  assert.equal(body.file, null);
  const saved = JSON.parse(values.get('studyOS_AI_CHAT_DEVICE_V93'));
  assert.deepEqual(saved.map(item => item.text), ['پرسش قبلی', 'این نتیجه را توضیح بده', 'پاسخ امن']);
  assert.equal(values.has('pasokhBargStudyOS_v2'), false);
});

test('File validation rejects unsupported formats, mismatched MIME, invalid size and oversize files', async () => {
  const { window } = bootServices({ storage: validStorage() });
  const assistant = window.StudyOSStudyServicesV161.assistant;
  const base = { consent: true, guardianApproval: true, identifiersRemoved: true, message: 'این فایل را بررسی کن' };
  const file = (name, type, size) => ({ name, type, size, arrayBuffer: async () => new Uint8Array([1, 2]).buffer });
  assert.equal((await assistant.sendMessage({ ...base, file: file('notes.exe', 'application/octet-stream', 2) })).code, 'unsupported-file');
  assert.equal((await assistant.sendMessage({ ...base, file: file('notes.pdf', 'text/plain', 2) })).code, 'file-type-mismatch');
  assert.equal((await assistant.sendMessage({ ...base, file: file('notes.pdf', 'application/pdf', NaN) })).code, 'invalid-file-size');
  assert.equal((await assistant.sendMessage({ ...base, file: file('notes.pdf', 'application/pdf', 4.5 * 1024 * 1024 + 1) })).code, 'file-too-large');
});

test('CSV legacy Excel MIME remains accepted and file payload matches Edge Function fields', async () => {
  let sentBody;
  const { window } = bootServices({ storage: validStorage(), fetch: async (_url, init) => {
    sentBody = JSON.parse(init.body);
    return { ok: true, status: 200, json: async () => ({ text: 'فایل بررسی شد' }) };
  }});
  const file = { name: 'results.csv', type: 'application/vnd.ms-excel', size: 2, arrayBuffer: async () => new Uint8Array([65, 66]).buffer };
  const result = await window.StudyOSStudyServicesV161.assistant.sendMessage({ message: 'گزارش را بررسی کن', file, consent: true, guardianApproval: true, identifiersRemoved: true });
  assert.equal(result.ok, true);
  assert.equal(sentBody.file.filename, 'report.csv');
  assert.equal(sentBody.file.mimeType, 'application/vnd.ms-excel');
  assert.equal(sentBody.file.base64, 'QUI=');
  assert.equal(sentBody.fileIdentifiersRemoved, true);
});

test('Clearing history during an in-flight request prevents a late response from restoring it', async () => {
  let resolveFetch;
  const { window, values } = bootServices({ storage: validStorage(), fetch: () => new Promise(resolve => { resolveFetch = resolve; }) });
  const assistant = window.StudyOSStudyServicesV161.assistant;
  const pending = assistant.sendMessage({ message: 'پرسش زنده', consent: true, guardianApproval: true });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(assistant.getStatus().busy, true);
  assert.equal(JSON.parse(values.get('studyOS_AI_CHAT_DEVICE_V93')).length, 1);
  assert.equal(assistant.clearHistory().ok, true);
  resolveFetch({ ok: true, status: 200, json: async () => ({ text: 'پاسخ دیررس' }) });
  const result = await pending;
  assert.equal(result.code, 'cancelled');
  assert.equal(assistant.getStatus().busy, false);
  assert.equal(assistant.getHistorySnapshot().length, 0);
  assert.equal(values.has('studyOS_AI_CHAT_DEVICE_V93'), false);
});

test('Study Assistant CSS and JavaScript load only on route entry, stylesheet first', async () => {
  const { api, appended, window } = bootShell();
  const route = api.modules.find(item => item.id === 'study-assistant');
  assert.ok(route);
  assert.equal(window.StudyOSAppShellV161, api);
  assert.deepEqual(Array.from(route.assets.styles), ['./assistant-module-v174.css?v=174']);
  assert.deepEqual(Array.from(route.assets.scripts), ['./assistant-module-v174.js?v=174']);
  await api.loadModule('study-assistant');
  assert.deepEqual(appended.map(item => item.href || item.src), ['./assistant-module-v174.css?v=174', './assistant-module-v174.js?v=174']);
});

test('Initial shell excludes Assistant assets; service worker caches them for offline route use', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const shell = read('study-os-app-shell-v161.js');
  assert.match(html, /study-os-app-shell-v161\.js\?v=175/);
  assert.match(html, /study-space-core-v122\.js\?v=167/);
  assert.match(html, /study-os-v93\.base-v161\.css\?v=161/);
  assert.match(html, /dashboard-v106\.base-v161\.css\?v=161/);
  assert.doesNotMatch(html, /assistant-module-v174\.(?:css|js)/);
  assert.match(shell, /assistant-module-v174\.css\?v=174[\s\S]*assistant-module-v174\.js\?v=174/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/);
  assert.match(sw, /assistant-module-v174\.css\?v=174/);
  assert.match(sw, /assistant-module-v174\.js\?v=174/);
});

test('Assistant selectors are extracted from global CSS and all three stylesheets parse', () => {
  const route = postcss.parse(read('assistant-module-v174.css'));
  const v93 = postcss.parse(read('study-os-v93.base-v161.css'));
  const dashboard = postcss.parse(read('dashboard-v106.base-v161.css'));
  let selectors = [];
  route.walkRules(rule => selectors.push(rule.selector));
  assert.ok(selectors.some(selector => selector.includes('.a174-history')));
  assert.ok(selectors.some(selector => selector.includes('data-v106-section="assistant"')));
  for (const root of [v93, dashboard]) {
    root.walkRules(rule => assert.doesNotMatch(rule.selector, /v93-ai|v93-chat|v93-consent|data-v106-section="assistant"/));
  }
});

test('Assistant UI escapes saved conversation content and preserves selected file redaction state after failed send', async () => {
  const elements = Object.create(null);
  const makeElement = id => elements[id] ||= { id, style: {}, checked: false, value: '', files: [], scrollTop: 0, scrollHeight: 12, focus() {} };
  const panel = makeElement('sPanel');
  for (const id of ['a174File','a174Redaction','a174FileName','a174Clear','a174Analyze','a174Input','a174Consent','a174Guardian','a174Send','a174History','a174RedactionWrap']) makeElement(id);
  const service = {
    getHistorySnapshot: () => [{ role: 'user', text: '<img src=x onerror=alert(1)>', time: 'زمان' }],
    getStatus: () => ({ busy: false }),
    getPerformanceSummary: () => 'خلاصه',
    clearHistory: () => ({ ok: true }),
    sendMessage: async () => ({ ok: false, code: 'request-failed' })
  };
  const window = {
    StudyOSStudyServicesV161: { assistant: service },
    StudyOSAppShellV148: { getCurrentModule: () => ({ id: 'study-assistant' }) },
    StudyOSV93: { fa: String }
  };
  const document = { documentElement: { lang: 'fa' }, addEventListener() {}, getElementById: id => id === 'sPanel' ? panel : makeElement(id) };
  const alerts = [];
  vm.runInNewContext(read('assistant-module-v174.js'), { window, document, String, Object, Array, Math, Number, alert: value => alerts.push(value), confirm: () => true, Promise, console });
  assert.equal(window.StudyOSAssistantModuleV161.render(), true);
  assert.match(panel.innerHTML, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(panel.innerHTML, /<img src=x/);
  const file = { name: 'student-report.pdf', type: 'application/pdf', size: 10, arrayBuffer: async () => new Uint8Array([1]).buffer };
  elements.a174File.onchange({ target: { files: [file] } });
  elements.a174Redaction.checked = true;
  elements.a174Redaction.onchange({ target: { checked: true } });
  elements.a174Input.value = 'تحلیل';
  elements.a174Consent.checked = true;
  elements.a174Guardian.checked = true;
  await elements.a174Send.onclick();
  assert.match(panel.innerHTML, /student-report\.pdf/);
  assert.match(panel.innerHTML, /id="a174Redaction" type="checkbox" checked/);
  assert.match(panel.innerHTML, /<textarea id="a174Input"[^>]*>تحلیل<\/textarea>/, 'draft message remains available after failed send');
});
