'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const html = read('index.html');
const shellSource = read('study-os-app-shell-v161.js');
const navigationSource = read('study-os-navigation-v169.js');
const swSource = read('sw.js');

function parseLiteral(source, pattern, description) {
  const match = source.match(pattern);
  assert.ok(match, `${description} literal block exists`);
  return vm.runInNewContext(`(${match[1]})`, { Object, Array, String, Number });
}

const modules = parseLiteral(
  shellSource,
  /const MODULES = (\[[\s\S]*?\])\.map\(item => Object\.freeze\(item\)\);/,
  'app-shell module registry'
);
const routes = parseLiteral(
  navigationSource,
  /const ROUTES = Object\.freeze\((\[[\s\S]*?\])\);/,
  'primary navigation registry'
);
const shellCacheBlock = swSource.match(/const SHELL = \[([\s\S]*?)\n\];/);
assert.ok(shellCacheBlock, 'service-worker shell cache list exists');
const cachedAssets = [...shellCacheBlock[1].matchAll(/["']([^"']+)["']/g)].map(match => match[1]);
const cachedSet = new Set(cachedAssets);

function createShellHarness(options = {}) {
  const records = [];
  const events = [];
  const listeners = new Map();
  const deferred = new Map();
  const failOnce = new Set(options.failOnce || []);
  const delayed = new Set(options.delay || []);

  const location = { hash: '#/', pathname: '/', search: '' };
  const window = {
    location,
    history: {
      pushState(_state, _title, url) {
        const parsed = new URL(url, 'https://studyos.test');
        location.pathname = parsed.pathname;
        location.search = parsed.search;
        location.hash = parsed.hash;
      },
      replaceState(_state, _title, url) {
        const parsed = new URL(url, 'https://studyos.test');
        location.pathname = parsed.pathname;
        location.search = parsed.search;
        location.hash = parsed.hash;
      }
    },
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
    },
    dispatchEvent(event) {
      events.push(event);
      for (const handler of listeners.get(event.type) || []) handler(event);
      return true;
    },
    CustomEvent: class CustomEvent {
      constructor(type, init = {}) { this.type = type; this.detail = init.detail; }
    }
  };

  const head = {
    appendChild(element) {
      const kind = element.tagName.toLowerCase() === 'link' ? 'style' : 'script';
      const url = kind === 'style' ? element.href : element.src;
      element.parentNode = head;
      records.push({ kind, url, element });
      const finish = () => {
        if (failOnce.has(url)) {
          failOnce.delete(url);
          element.onerror?.(new Error(`simulated load failure: ${url}`));
        } else {
          element.onload?.();
        }
      };
      if (delayed.has(url)) deferred.set(url, finish);
      else queueMicrotask(finish);
      return element;
    },
    removeChild(element) { element.parentNode = null; return element; }
  };

  const document = {
    head,
    addEventListener() {},
    createElement(tagName) {
      return {
        tagName: String(tagName).toUpperCase(),
        attributes: {},
        setAttribute(name, value) { this.attributes[name] = String(value); },
        parentNode: null
      };
    }
  };

  vm.runInNewContext(shellSource, {
    window, document, Map, Set, Promise, Object, Array, String, Number,
    URL, Error, TypeError, setTimeout, queueMicrotask
  }, { timeout: 3000 });

  return {
    window,
    document,
    records,
    events,
    deferred,
    api: window.StudyOSAppShellV148,
    release(url) {
      const finish = deferred.get(url);
      assert.ok(finish, `a deferred asset load exists for ${url}`);
      deferred.delete(url);
      finish();
    }
  };
}

function localAssetPath(reference) {
  return String(reference).split(/[?#]/, 1)[0].replace(/^\.\//, '');
}

function parseScriptTags(source) {
  return [...source.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)];
}

function parseLocalHtmlReferences(source) {
  const refs = [];
  const tags = source.match(/<(?:script|link|img|source|video|audio|iframe)[^>]*>/gi) || [];
  for (const tag of tags) {
    for (const match of tag.matchAll(/\b(?:src|href|poster)=["']([^"']+)["']/gi)) {
      const ref = match[1];
      if (/^(?:https?:|data:|blob:|mailto:|tel:|#|\/\/)/i.test(ref)) continue;
      if (ref.startsWith('./') || !ref.includes(':')) refs.push(ref);
    }
  }
  return refs;
}

test('v177 route registry is unique and includes all public, tool and internal destinations', () => {
  const ids = modules.map(module => module.id);
  const paths = modules.map(module => module.path);
  assert.equal(modules.length, 15);
  assert.equal(new Set(ids).size, ids.length, 'module IDs are unique');
  assert.equal(new Set(paths).size, paths.length, 'canonical route paths are unique');
  for (const id of ['home', 'test-center', 'library', 'timer', 'planning', 'calendar', 'tasks', 'review', 'study-assistant', 'reports', 'music', 'cloud-space', 'management', 'settings', 'manual-entry']) {
    assert.ok(ids.includes(id), `module registry contains ${id}`);
  }
  assert.equal(modules.find(module => module.id === 'manual-entry').internal, true);
});

test('v177 primary navigation matches the 13 visible destinations and keeps Music in Quick Access', () => {
  assert.equal(routes.length, 13);
  assert.equal(new Set(routes.map(route => route.id)).size, routes.length);
  for (const route of routes) assert.ok(modules.some(module => module.id === route.id), `navigation target ${route.id} exists`);
  assert.ok(!routes.some(route => route.id === 'music'), 'Music is not duplicated in the main navigation');
  assert.ok(navigationSource.includes("id = 'v169MusicQuickAccess'") || navigationSource.includes("id='v169MusicQuickAccess'"));
  assert.match(navigationSource, /api\.navigate\('music', \{ source: 'quick-access' \}\)/);
  assert.ok(!routes.some(route => route.id === 'manual-entry'));
});

test('all lazy route styles and scripts exist locally and are present in the offline shell', () => {
  const lazyModules = modules.filter(module => module.assets);
  assert.equal(lazyModules.length, 12);
  for (const module of lazyModules) {
    const styles = module.assets.styles || [];
    const scripts = module.assets.scripts || [];
    assert.ok(styles.length + scripts.length > 0, `${module.id} has route assets`);
    for (const asset of styles) {
      assert.ok(fs.existsSync(path.join(ROOT, localAssetPath(asset))), `${module.id} stylesheet exists: ${asset}`);
      assert.ok(cachedSet.has(asset), `${module.id} stylesheet is offline-cached: ${asset}`);
    }
    for (const asset of scripts) {
      assert.ok(fs.existsSync(path.join(ROOT, localAssetPath(asset))), `${module.id} script exists: ${asset}`);
      assert.ok(cachedSet.has(asset), `${module.id} script is offline-cached: ${asset}`);
    }
  }
});

test('all route modules are lazy and are not eagerly linked or preloaded by the entry HTML', () => {
  const eagerScripts = parseScriptTags(html).map(match => match[1]);
  const eagerStyles = [...html.matchAll(/<link\b[^>]*rel=["'](?:stylesheet|preload)["'][^>]*href=["']([^"']+)["'][^>]*>/gi)].map(match => match[1]);
  for (const module of modules.filter(item => item.assets)) {
    for (const asset of [...(module.assets.styles || []), ...(module.assets.scripts || [])]) {
      assert.ok(!eagerScripts.includes(asset), `${asset} is not an eager script`);
      assert.ok(!eagerStyles.includes(asset), `${asset} is not an eager stylesheet/preload`);
    }
  }
});

test('app-shell loads each module stylesheet before its scripts and serializes script order', async () => {
  const harness = createShellHarness();
  const module = modules.find(item => item.id === 'test-center');
  const loaded = await harness.api.loadModule('test-center');
  assert.equal(loaded.id, 'test-center');
  assert.deepEqual(harness.records.map(record => record.kind), ['style', 'style', 'style', 'style', 'script', 'script', 'script']);
  assert.deepEqual(harness.records.map(record => record.url), [...module.assets.styles, ...module.assets.scripts]);
  assert.ok(harness.records.every(record => record.element.attributes['data-studyos-module-asset'] === 'test-center'));
  assert.equal(harness.api.isModuleLoaded('test-center'), true);
});

test('app-shell starts all route stylesheet requests together while preserving manifest order and waiting before scripts', async () => {
  const module = modules.find(item => item.id === 'test-center');
  const delayedStyle = module.assets.styles[0];
  const harness = createShellHarness({ delay: [delayedStyle] });
  const loading = harness.api.loadModule('test-center');

  assert.deepEqual(harness.records.map(record => record.kind), Array(module.assets.styles.length).fill('style'));
  assert.deepEqual(harness.records.map(record => record.url), module.assets.styles);
  assert.equal(harness.records.some(record => record.kind === 'script'), false);
  assert.ok(harness.deferred.has(delayedStyle), 'the first stylesheet remains deliberately pending');

  harness.release(delayedStyle);
  const loaded = await loading;
  assert.equal(loaded.id, 'test-center');
  assert.deepEqual(
    harness.records.map(record => record.kind),
    [...Array(module.assets.styles.length).fill('style'), ...Array(module.assets.scripts.length).fill('script')]
  );
  assert.deepEqual(harness.records.map(record => record.url), [...module.assets.styles, ...module.assets.scripts]);
  assert.equal(harness.api.isModuleLoaded('test-center'), true);
});

test('shared route stylesheets are loaded once across multiple modules', async () => {
  const harness = createShellHarness();
  await harness.api.loadModule('library');
  await harness.api.loadModule('timer');
  const sharedStyle = './study-os-learning-workflow-v173.css?v=173';
  assert.equal(harness.records.filter(record => record.kind === 'style' && record.url === sharedStyle).length, 1);
  assert.equal(harness.records.filter(record => record.kind === 'script').length, 2);
});

test('concurrent requests for the same module share one in-flight load operation', async () => {
  const harness = createShellHarness();
  const first = harness.api.loadModule('reports');
  const second = harness.api.loadModule('reports');
  assert.equal(first, second);
  await Promise.all([first, second]);
  assert.equal(harness.records.filter(record => record.kind === 'script').length, 1);
});

test('a failed route asset load emits an error, clears the failed script cache entry and can be retried', async () => {
  const failingAsset = './dashboard-library-v173.js?v=173';
  const harness = createShellHarness({ failOnce: [failingAsset] });
  const errors = [];
  harness.api.on('moduleloaderror', detail => errors.push(detail));
  await assert.rejects(harness.api.loadModule('library'), /Unable to load Study OS module script/);
  assert.equal(harness.api.isModuleLoaded('library'), false);
  assert.equal(errors.length, 1);
  await harness.api.loadModule('library');
  assert.equal(harness.api.isModuleLoaded('library'), true);
  assert.equal(harness.records.filter(record => record.kind === 'script' && record.url === failingAsset).length, 2);
});

test('router resolves canonical paths and legacy IDs while preserving history and active state', () => {
  const harness = createShellHarness();
  const api = harness.api;
  for (const [alias, canonical] of [['dash', 'home'], ['test', 'test-center'], ['planner', 'planning'], ['stopwatch', 'timer'], ['assistant', 'study-assistant'], ['cloud', 'cloud-space'], ['admin', 'management'], ['manual', 'manual-entry']]) {
    assert.equal(api.resolve(alias).id, canonical);
    assert.equal(api.canResolve(alias), true);
  }
  assert.equal(api.navigate('cloud', { source: 'integration-test' }), true);
  assert.equal(harness.window.location.hash, '#/cloud');
  assert.equal(api.getCurrentModule().id, 'cloud-space');
  assert.equal(api.getUrl('management'), '/#/management');
  assert.equal(api.navigate('not-a-module'), false);
});

test('slow navigation completion is ignored after the user moves to another route', async () => {
  const slowScript = './dashboard-library-v173.js?v=173';
  const harness = createShellHarness({ delay: [slowScript] });
  const dispatched = [];
  harness.api.setNavigationAdapter(module => dispatched.push(module.id));
  assert.equal(harness.api.navigate('library', { source: 'test' }), true);
  for (let i = 0; i < 10 && !harness.deferred.has(slowScript); i++) await new Promise(resolve => setImmediate(resolve));
  assert.ok(harness.deferred.has(slowScript), 'Library script remains pending');
  assert.equal(harness.api.navigate('timer', { source: 'test' }), true);
  await harness.api.loadModule('timer');
  harness.release(slowScript);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(dispatched.includes('timer'));
  assert.ok(!dispatched.includes('library'), 'late Library completion is not dispatched after route changed');
});

test('service worker shell has unique URLs and every cached local asset exists', () => {
  assert.equal(new Set(cachedAssets).size, cachedAssets.length);
  assert.ok(cachedAssets.length >= 80);
  for (const asset of cachedAssets) {
    const pathName = localAssetPath(asset);
    if (pathName === '') continue;
    assert.ok(fs.existsSync(path.join(ROOT, pathName)), `cached asset exists: ${asset}`);
  }
});

test('all local startup references in HTML resolve to files in the release package', () => {
  const refs = parseLocalHtmlReferences(html);
  assert.ok(refs.length >= 80, 'HTML local dependency scan covers the entry shell');
  const missing = refs.filter(ref => !fs.existsSync(path.join(ROOT, localAssetPath(ref))));
  assert.deepEqual(missing, []);
});

test('Service Worker activation removes only obsolete Study OS shell caches and claims clients', async () => {
  const handlers = new Map();
  const deleted = [];
  let claimed = false;
  const self = {
    location: { href: 'https://studyos.test/sw.js', origin: 'https://studyos.test' },
    addEventListener(type, handler) { handlers.set(type, handler); },
    clients: { claim: async () => { claimed = true; } }
  };
  const caches = {
    keys: async () => ['study-os-shell-v166', 'study-os-shell-v167', 'unrelated-cache'],
    delete: async key => { deleted.push(key); return true; }
  };
  vm.runInNewContext(swSource, { self, caches, Promise, URL });
  let pending;
  handlers.get('activate')({ waitUntil(promise) { pending = promise; } });
  await pending;
  assert.deepEqual(deleted, ['study-os-shell-v166']);
  assert.equal(claimed, true);
});

test('Service Worker bypasses non-GET and cross-origin requests', () => {
  const handlers = new Map();
  const self = {
    location: { href: 'https://studyos.test/sw.js', origin: 'https://studyos.test' },
    addEventListener(type, handler) { handlers.set(type, handler); }
  };
  vm.runInNewContext(swSource, { self, caches: {}, Promise, URL, fetch: async () => { throw new Error('must not fetch'); } });
  const fetchHandler = handlers.get('fetch');
  for (const request of [
    { method: 'POST', url: 'https://studyos.test/api', mode: 'cors' },
    { method: 'GET', url: 'https://fonts.googleapis.com/css2?family=Inter', mode: 'cors' }
  ]) {
    let intercepted = false;
    fetchHandler({ request, respondWith() { intercepted = true; } });
    assert.equal(intercepted, false);
  }
});

test('Service Worker serves the cached entry document when offline navigation fails', async () => {
  const handlers = new Map();
  const offlinePage = { id: 'offline-index' };
  const self = {
    location: { href: 'https://studyos.test/sw.js', origin: 'https://studyos.test' },
    addEventListener(type, handler) { handlers.set(type, handler); }
  };
  const caches = {
    match: async key => key === './index.html' ? offlinePage : null,
    open: async () => ({ put: async () => {} })
  };
  vm.runInNewContext(swSource, {
    self, caches, Promise, URL,
    fetch: async () => { throw new Error('offline'); }
  });
  let responsePromise;
  handlers.get('fetch')({
    request: { method: 'GET', url: 'https://studyos.test/#/reports', mode: 'navigate' },
    respondWith(promise) { responsePromise = promise; }
  });
  assert.equal(await responsePromise, offlinePage);
});

test('PWA manifest retains the Persian RTL application identity and valid local icons', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.lang, 'fa');
  assert.equal(manifest.dir, 'rtl');
  assert.match(manifest.name, /Study OS|محیط هوشمند مطالعه/);
  for (const icon of manifest.icons || []) {
    assert.ok(fs.existsSync(path.join(ROOT, localAssetPath(icon.src))), `manifest icon exists: ${icon.src}`);
  }
});

test('protected study, answer-sheet, sync and Supabase contracts remain present and server-owned', () => {
  const answerSheet = read('answer-sheet-core-v146.js');
  const cloud = read('cloud-sync.js');
  const space = read('study-space-core-v122.js');
  const admin = read('management-module-v174.js');
  const assistant = read('assistant-module-v174.js');
  assert.match(answerSheet, /pasokhBargDigitalV2/);
  assert.match(cloud, /pasokhBargStudyOS_v2/);
  assert.match(cloud, /pasokhBargDigitalV2/);
  assert.match(space, /StudyOSStudyServicesV167|StudyOSStudyServicesV151/);
  assert.match(admin, /StudyOSCloudV108|StudyOSV93|StudyOSAppShellV148/);
  assert.match(assistant, /StudyOSStudyServicesV161|StudyOSStudyServicesV151/);
  assert.doesNotMatch(admin, /localStorage\.(setItem|removeItem)\([^)]*(?:role|admin|approval)/i);
  assert.ok(fs.existsSync(path.join(ROOT, 'supabase/config.toml')));
  assert.ok(fs.existsSync(path.join(ROOT, 'supabase/functions/study-ai/index.ts')));
});
