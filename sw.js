const CACHE = 'study-os-shell-v143'; // legacy cache identifier retained for existing compatibility checks
const ACTIVE_CACHE = 'study-os-shell-v145';
// v145: refine Liquid Glass across the Study OS shell and test workspace; enabled by default with a Settings opt-out.
// Keep installation/update light while shipping the complete, matching app identity.
// Module illustrations are cached automatically as they are requested.
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest?v=120',
  './study-os-four-drops.svg?v=120',
  './study-os-symbol-v120.png?v=120',
  './apple-touch-icon.png?v=120',
  './favicon-v106.svg?v=120',
  './app-icon-v106.svg?v=120',
  './study-os-mark.svg?v=120',
  './study-os-wordmark-banner.svg?v=120',
  './cloud-sync.js?v=142',
  './study-os-liquid-glass-v143.css?v=143',
  './study-os-liquid-glass-v144.css?v=144',
  './study-os-liquid-glass-v144.js?v=144',
  './study-os-liquid-glass-v143.css?v=143',
  './study-os-liquid-glass-v144.css?v=144',
  './study-os-liquid-glass-v144.js?v=144',
  './study-os-liquid-glass-v145.css?v=145',
  './study-os-liquid-glass-v145.js?v=145',
  './ui-redesign-v1.js?v=1',
  './ui-quality-v2.js?v=2',
  './ui-quality-v3.js?v=3',
  './ui-quality-v4.js?v=140',
  './ui-quality-v6.js?v=6',
  './answer-sheet-core-v122.js?v=122',
  './study-space-core-v122.js?v=122',
  './study-os-ui-controls-v122.js?v=122',
  './study-os-ui-late-v122.js?v=122',
  './study-os-recovery-v1.js?v=1',
  './study-os-v93.js?v=139',
  './spatial-ui-v1.css?v=1',
  './study-os-v93.css?v=95',
  './ui-redesign-v1.css?v=1',
  './ui-quality-v2.css?v=2',
  './ui-quality-v3.css?v=3',
  './ui-quality-v4.css?v=4',
  './ui-quality-v5.css?v=5',
  './ui-quality-v6.css?v=6',
  './ui-quality-v7.css?v=7',
  './ui-quality-v8.css?v=8',
  './spatial-ui-v2.css?v=99',
  './dashboard-v106.css?v=120',
  './spatial-ui-v2.js?v=123',
  './study-os-layer-v121.css?v=121',
  './study-os-inline-shell-v124.css?v=124',
  './study-os-inline-theme-v124.css?v=124',
  './study-os-inline-atelier-v124.css?v=124',
  './study-os-inline-edge-v124.css?v=124',
  './study-os-inline-tail-v124.css?v=124',
  './study-os-mobile-v126.css?v=126',
  './study-os-refresh-v127.css?v=127',
  './study-os-mobile-v129.css?v=129',
  './study-os-polish-v131.css?v=131',
  './study-os-polish-v133.css?v=133',
  './study-os-polish-v134.css?v=134',
  './study-os-polish-v136.css?v=136',
  './study-os-navigation-v138.css?v=138',
  './study-os-navigation-v141.css?v=141',
  './study-os-polish-v137.css?v=137',


  './dashboard-v106.js?v=141',
  './study-os-navigation-v138.js?v=138',
  './study-os-v115-repair.css?v=116',
  './study-os-v115-repair.js?v=115',
  './assets-v106/hero-v110.svg'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(ACTIVE_CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('study-os-shell-') && key !== ACTIVE_CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(ACTIVE_CACHE).then(cache => cache.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match('./index.html').then(hit => hit || caches.match('./'))));
    return;
  }
  event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(ACTIVE_CACHE).then(cache => cache.put(req, copy)); }
    return res;
  })));
});
