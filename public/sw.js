/* LEON web: keep the app's own code and sounds on this device after the first
 * visit, so every screen opens in airplane mode. Only files of this site are
 * cached (scripts, fonts, sounds, icons). No child data is ever stored here:
 * that lives in the encrypted store. Requests to other sites (the gateway,
 * book pictures) are never touched. */
const PREFIX = 'leon-app-';

async function listFiles() {
  const html = await (await fetch('/', { cache: 'no-store' })).text();
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  const files = new Set(['/', '/favicon.ico', ...scripts]);
  for (const s of scripts) {
    const js = await (await fetch(s)).text();
    for (const m of js.matchAll(/"(\/(?:_expo\/static|assets)\/[^"?#]+)"/g)) files.add(m[1]);
  }
  return { key: PREFIX + scripts.join('|').replace(/[^a-f0-9]/g, '').slice(-48), files: [...files] };
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const { key, files } = await listFiles();
    const cache = await caches.open(key);
    // One missing file must not block the rest.
    await Promise.all(files.map((f) => cache.add(f).catch(() => undefined)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = (await caches.keys()).filter((k) => k.startsWith(PREFIX));
    const latest = keys[keys.length - 1];
    await Promise.all(keys.filter((k) => k !== latest).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/v1/')) return;
  if (req.mode === 'navigate') {
    // Fresh page when online; the saved app shell when not (every route is the same page).
    event.respondWith(fetch(req).catch(async () => (await caches.match('/')) || Response.error()));
    return;
  }
  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && (url.pathname.startsWith('/_expo/') || url.pathname.startsWith('/assets/'))) {
      const keys = (await caches.keys()).filter((k) => k.startsWith(PREFIX));
      if (keys.length) (await caches.open(keys[keys.length - 1])).put(req, res.clone());
    }
    return res;
  })());
});
