/* Study OS v190 — one clean app shell; previous caches are retired on activation. */
const CACHE = 'study-os-shell-v191';
const ACTIVE_CACHE = 'study-os-shell-v191';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest?v=120',
  './study-os-design-v191.css?v=191',
  './study-os-four-drops.svg?v=120',
  './favicon-v106.svg?v=120',
  './apple-touch-icon.png?v=120',
  './cloud-sync.js?v=191',
  './study-space-core-v122.js?v=181',
  './study-os-ui-late-v122.js?v=122',
  './study-os-recovery-v1.js?v=1',
  './study-os-v93.js?v=161',
  './spatial-ui-v2.js?v=147',
  './study-os-app-shell-v161.js?v=183',
  './dashboard-v106.js?v=178',
  './study-os-redesign-v191.js?v=191',
  './home-dashboard-v170.js?v=187',
  './study-os-navigation-v138.js?v=138',
  './study-os-navigation-v182.js?v=182',
  './study-os-v115-repair.js?v=115',
  './answer-sheet-core-v146.js?v=167',
  './test-center-ux-v171.js?v=180',
  './test-center-quiet-v179.js?v=179',
  './dashboard-library-v173.js?v=173',
  './timer-module-v173.js?v=173',
  './planning-module-v173.js?v=173',
  './calendar-module-v173.js?v=173',
  './tasks-module-v173.js?v=181',
  './review-module-v172.js?v=172',
  './assistant-module-v174.js?v=174',
  './reports-module-v172.js?v=172',
  './music-module-v174.js?v=174',
  './cloud-space-module-v174.js?v=174',
  './management-module-v174.js?v=174'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(ACTIVE_CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('study-os-shell-') && key !== ACTIVE_CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(ACTIVE_CACHE).then(cache => cache.put('./index.html', copy));
      }
      return response;
    }).catch(() => caches.match('./index.html').then(hit => hit || caches.match('./'))));
    return;
  }
  event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(response => {
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(ACTIVE_CACHE).then(cache => cache.put(req, copy));
    }
    return response;
  })));
});