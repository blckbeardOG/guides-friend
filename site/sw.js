// Service worker: makes the site installable and usable offline.
// - Page, scripts and water data: network first, cached copy when offline.
// - conditions.json: network first, so the app shows the last data it saw when offline
//   (the page already says how old that data is).
// - Map layers (geojson), fonts and Leaflet: cached, refreshed in the background.
// Map tiles are not cached. Bump VERSION when the list of shell files changes.
const VERSION = 'ff-v4';
const SHELL = ['./', 'index.html', 'gate.js', 'waters.js', 'data/waters.json', 'manifest.webmanifest',
  'trip.html', 'vendor/leaflet/leaflet.css', 'vendor/leaflet/leaflet.js', 'icons/icon-192.png',
  'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2',
  'fonts/source-sans-3-latin-400-normal.woff2', 'fonts/source-sans-3-latin-600-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Cache key without the query string, so conditions.json?t=123 and gate.js?v=5 share one entry.
const key = req => { const u = new URL(req.url); u.search = ''; return u.href; };

async function networkFirst(req) {
  const c = await caches.open(VERSION);
  try {
    const r = await fetch(req);
    if (r.ok) c.put(key(req), r.clone());
    // An error response (e.g. a GitHub Pages 404 or 5xx while the domain or certificate is changing) falls back
    // to the last good copy instead of showing the error. Live data then shows its age, as it does offline.
    else {
      const hit = await c.match(key(req)) || (req.mode === 'navigate' && await c.match(new URL('index.html', self.registration.scope).href));
      if (hit) return hit;
    }
    return r;
  } catch (e) {
    const hit = await c.match(key(req)) || (req.mode === 'navigate' && await c.match(new URL('index.html', self.registration.scope).href));
    if (hit) return hit;
    throw e;
  }
}
async function staleWhileRevalidate(e) {
  const c = await caches.open(VERSION);
  const hit = await c.match(key(e.request));
  const net = fetch(e.request).then(r => { if (r.ok) c.put(key(e.request), r.clone()); return r; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\.geojson$|\/vendor\/|\/icons\/|\/fonts\//.test(u.pathname)) e.respondWith(staleWhileRevalidate(e));
  else e.respondWith(networkFirst(e.request));
});
