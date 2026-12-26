/* ChocoChat Pro – Service Worker (Offline-first App Shell) */
const CACHE_NAME = 'chocochat-pwa-v2';
const RUNTIME_CACHE = 'chocochat-runtime-v1';

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/fixes.css",
  "./css/pwa.css",
  "./css/styles-body.css",
  "./css/styles-head.css",
  "./css/vrm-games.css",
  "./js/01-choco-core.js",
  "./js/02-choco-nav-polish.js",
  "./js/03-choco-chat-customizer.js",
  "./js/04-choco-drawer.js",
  "./js/05-choco-menu-backup.js",
  "./js/06-choco-extras-restore.js",
  "./js/07-choco-iframe-flag.js",
  "./js/08-choco-extra-features.js",
  "./js/09-choco-themes-fx-js.js",
  "./js/10-choco-requests-js.js",
  "./js/11-choco-idb-js.js",
  "./js/12-choco-data-idb-js.js",
  "./js/13-choco-phone-vn-js.js",
  "./js/14-choco-text-anim-js.js",
  "./js/15-choco-quick-sheet-js.js",
  "./js/16-choco-jump-down-js.js",
  "./js/17-choco-aff-branch-js.js",
  "./js/18-choco-journal-js.js",
  "./js/19-choco-relweb-js.js",
  "./js/20-choco-status-board-js.js",
  "./js/21-choco-codex-js.js",
  "./js/22-choco-ai-assistant-js.js",
  "./js/23-choco-rp-cmds-js.js",
  "./js/24-choco-char-card-js.js",
  "./js/25-choco-v2-extras-js.js",
  "./js/26-choco-v3-intel-js.js",
  "./js/27-choco-whisper-js.js",
  "./js/28-choco-vrm3d-js.js",
  "./js/29-vrm-games.js",
  "./js/pwa-register.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg"
];

const API_HOST_PATTERNS = [
  'generativelanguage.googleapis.com',
  'api.groq.com',
  'openrouter.ai',
  'api.openai.com',
  'api.deepseek.com',
  'api.mistral.ai',
  'api.together.xyz',
  'api.anthropic.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache AI API calls or chrome-extension requests
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (API_HOST_PATTERNS.some((host) => url.hostname === host || url.hostname.endsWith('.' + host))) {
    return;
  }

  // Same-origin app shell: Cache-First with network fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        }).catch(() => {
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      })
    );
    return;
  }

  // Cross-origin static assets (fonts, esm.sh): Stale-While-Revalidate
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'esm.sh'
  ) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          const fetched = fetch(req).then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(req, res.clone());
            }
            return res;
          }).catch(() => cached);
          return cached || fetched;
        })
      )
    );
  }
});
