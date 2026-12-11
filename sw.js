// Offline cache: app shell (cache-first, refreshed in background) + MediaPipe model/runtime once downloaded.
const V = 'lighta-v1.4';
const SHELL = ['./', './index.html', './css/app.css', './js/app.js', './js/engine.js', './js/ai.js', './js/store.js', './js/presets.js', './js/prompts.js', './js/icons.js', './js/layers.js', './js/inpaint.js', './data/stickers.json', './fonts/cairo.ttf', './fonts/montserrat.ttf', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './vendor/mediapipe/vision_bundle.mjs'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V && k !== 'lighta-ext').map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const ext = /cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models|raw\.githubusercontent\.com\/microsoft\/fluentui-emoji/.test(u.href);
  if (u.origin !== location.origin && !ext) return; // never cache API calls
  e.respondWith(caches.open(ext ? 'lighta-ext' : V).then(async (c) => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
