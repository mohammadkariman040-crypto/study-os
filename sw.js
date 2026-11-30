const CACHE = 'study-os-shell-v115';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest?v=115',
  './study-os-logo-round.png',
  './study-os-four-drops.svg?v=115',
  './study-os-wordmark-banner.webp',
  './study-os-symbol-v112.png?v=112',
  './cloud-sync.js?v=115',
  './study-os-recovery-v1.js?v=1',
  './study-os-v93.css?v=95',
  './study-os-v93.js?v=95',
  './spatial-ui-v1.css?v=1',
  './spatial-ui-v2.css?v=99',
  './spatial-ui-v2.js?v=99',
  './study-os-wordmark-banner.svg',
  './dashboard-v106.css?v=115',
  './dashboard-v106.js?v=115',
  './study-os-v115-repair.css?v=115',
  './study-os-v115-repair.css?v=116',
  './study-os-v115-repair.js?v=115',
  './assets-v106/hero-v110.svg',
  './assets-v106/hero.svg',
  './assets-v106/tile-test-center-v108.svg',
  './assets-v106/tile-library-v108.svg',
  './assets-v106/tile-test-center.svg',
  './assets-v106/tile-library.svg',
  './assets-v106/tile-timer.svg',
  './assets-v106/tile-planner.svg',
  './assets-v106/tile-calendar.svg',
  './assets-v106/tile-tasks.svg',
  './assets-v106/plan-plant.svg',
  './assets-v106/daily-motivation.svg',
  './assets-v106/tile-reports.svg',
  './assets-v106/tile-assistant.svg',
  './assets-v106/tile-admin.svg',
  './assets-v106/tile-review.svg',
  './assets-v106/tile-music.svg',
  './assets-v106/tile-cloud.svg'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('study-os-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(cache => cache.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match('./index.html').then(hit => hit || caches.match('./'))));
    return;
  }
  event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(cache => cache.put(req, copy)); }
    return res;
  })));
});
