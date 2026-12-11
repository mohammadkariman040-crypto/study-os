// v185: restore reliable mobile keyboard access for Cloud Space credentials.
// v186: Figma-aligned responsive design, account recovery UX and expanded daily motivation.
// v184: keep the mobile More panel collapsed until the user opens it.
// v181: connect task IDs to timer sessions and show accumulated task study time.
// v180: question-map status colours, foreground Test Center routing and Persian word wrapping.
// v179: quiet Test Center controls; consolidate question notes into one toolbar action.
// v178: dashboard navigation keeps its selected route when reopening the workspace.
const CACHE = 'study-os-shell-v143'; // legacy cache identifier retained for existing compatibility checks
// v187: unified visuals, focused media artwork and accessible daily quote actions.
// v188: Fieldnote visual system and independent desktop/mobile workspace layout.
const ACTIVE_CACHE = 'study-os-shell-v188';
// v176: Defer ordered startup scripts and prune retired route assets from the shared offline cache.
// v175: Responsive, RTL/LTR and accessibility layer; retire duplicate legacy rail while preserving module contracts.
// v174: Route-lazy Assistant, Music, Cloud Space and Management workspaces; preserve service-owned data and permissions.
// v172: Reports topic analytics and evidence-based Review priority presentation; preserve core-owned data.
// v169: persistent main navigation and quick access; cache both shell assets for offline boot.
// v161: Study Assistant UI and CSS are route-loaded; device-local history and authenticated AI service remain separate from cloud sync.
// v160: Calendar UI and its CSS are route-loaded; keep data seeding, reminders and cloud contract in core.
// v158: lazy-load Tasks renderer behind the shared mutation services.
// v156: add transactional Plans/Tasks command APIs; preserve v155 module loading and storage contracts.
// v155: move Review-only CSS into a route-loaded stylesheet while preserving shared global styles.
// v154: move Review presentation into a route-loaded module; keep queue, scheduling and persistence in core.
// v153: move Reports rendering into a route-loaded module; preserve core-owned data and exports.
// v152: move Timer rendering into a route-loaded module; retain core-owned timer behavior and storage.
// v151: expose stable study-service contracts while preserving the v150 lazy modules.
// v150: move Library rendering to its own on-demand script; preserve first-use offline access.
// v149: load Test Center CSS/JS only when visited; retain its offline precache and legacy adapters.
// v148: introduce the shared route registry and navigation contract; retain legacy module adapters.
// v147: remove duplicate CSS/font loading while preserving v146 Test Center and v145 appearance behavior.
// v146: repair Test Center daily tick state and ship the responsive control layer; preserve the v145 appearance system.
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
  './study-os-liquid-glass-v145.css?v=145',
  './study-os-liquid-glass-v145.js?v=145',
  './ui-redesign-v1.js?v=1',
  './ui-quality-v2.js?v=2',
  './ui-quality-v3.js?v=3',
  './ui-quality-v4.js?v=140',
  './ui-quality-v6.js?v=6',
  './answer-sheet-core-v146.js?v=167',
  './study-os-test-center-v146.css?v=167',
  './study-os-test-center-v171.css?v=171',
  './test-center-ux-v171.js?v=180',
  './study-os-test-center-quiet-v179.css?v=179',
  './study-os-test-center-map-v180.css?v=180',
  './test-center-quiet-v179.js?v=179',
  './study-space-core-v122.js?v=181',
  './study-os-ui-controls-v122.js?v=122',
  './study-os-ui-late-v122.js?v=122',
  './study-os-recovery-v1.js?v=1',
  './study-os-v93.js?v=161',
  './spatial-ui-v1.base-v159.css?v=159',
  './study-os-v93.base-v161.css?v=161',
  './ui-redesign-v1.base-v155.css?v=155',
  './ui-quality-v2.base-v155.css?v=155',
  './ui-quality-v3.css?v=3',
  './ui-quality-v4.css?v=4',
  './ui-quality-v5.base-v159.css?v=159',
  './ui-quality-v6.css?v=6',
  './ui-quality-v7.base-v155.css?v=155',
  './ui-quality-v8.base-v159.css?v=159',
  './spatial-ui-v2.css?v=99',
  './dashboard-v106.base-v161.css?v=161',
  './spatial-ui-v2.js?v=147',
  './study-os-inline-shell-v124.base-v155.css?v=155',
  './study-os-inline-theme-v124.base-v159.css?v=159',
  './study-os-inline-atelier-v124.base-v155.css?v=155',
  './study-os-inline-edge-v124.base-v155.css?v=155',
  './study-os-inline-tail-v124.css?v=124',
  './study-os-mobile-v126.base-v155.css?v=155',
  './study-os-refresh-v127.base-v155.css?v=155',
  './study-os-mobile-v129.css?v=129',
  './study-os-polish-v131.css?v=131',
  './study-os-polish-v133.css?v=133',
  './study-os-polish-v134.css?v=134',
  './study-os-polish-v136.css?v=136',
  './study-os-navigation-v138.css?v=138',
  './study-os-navigation-v141.css?v=141',
  './study-os-polish-v137.css?v=137',


  './study-os-navigation-v169.css?v=169',
  './study-os-responsive-v175.css?v=180',
  './study-os-native-shell-v184.css?v=184',
  './study-os-experience-v187.css?v=187',
  './study-os-fieldnote-v188.css?v=188',
  './assets-v187/study-orbit.svg?v=187',
  './assets-v187/focus-soundscape.svg?v=187',
  './study-os-navigation-v182.js?v=182',
  './study-os-app-shell-v161.js?v=183',
  './dashboard-v106.js?v=178',
  './home-dashboard-v170.js?v=187',
  './study-os-home-v170.css?v=170',
  './reports-module-v172.js?v=172',
  './review-module-v172.js?v=172',
  './study-os-analytics-review-v172.css?v=172',
  './tasks-module-v159.css?v=181',
  './calendar-module-v160.css?v=160',
  './dashboard-library-v173.js?v=173',
  './timer-module-v173.js?v=173',
  './planning-module-v173.js?v=173',
  './calendar-module-v173.js?v=173',
  './tasks-module-v173.js?v=181',
  './study-os-learning-workflow-v173.css?v=173',
  './assistant-module-v174.css?v=174',
  './assistant-module-v174.js?v=174',
  './service-modules-v174.css?v=174',
  './music-module-v174.js?v=174',
  './cloud-space-module-v174.js?v=174',
  './management-module-v174.js?v=174',
  './study-os-v115-repair.base-v155.css?v=155',
  './review-module-v155.css?v=155',
  './study-os-navigation-v138.js?v=138',
  './study-os-v115-repair.js?v=115',
  './assets-v106/hero-v110.svg'
];

// Old route renderers are retained in the source tree for compatibility/reference,
// but the current app shell no longer loads them. Remove their cached copies so
// existing installations do not keep unused payload in the shared cache.
const RETIRED_ASSETS = [
  './study-os-liquid-glass-v144.js?v=144',
  './dashboard-library-v150.js?v=167',
  './timer-module-v152.js?v=152',
  './reports-module-v153.js?v=153',
  './review-module-v154.js?v=154',
  './planning-module-v157.js?v=157',
  './tasks-module-v158.js?v=158',
  './calendar-module-v160.js?v=160',
  './assistant-module-v161.css?v=161',
  './assistant-module-v161.js?v=161',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(ACTIVE_CACHE).then(cache => cache.addAll(SHELL).then(() => Promise.all(RETIRED_ASSETS.map(asset => cache.delete(new URL(asset, self.location.href).href))))).then(() => self.skipWaiting()));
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
