// کاریز: ذخیرهٔ بازی روی دستگاه تا بدون اینترنت هم اجرا شود.
// با هر تغییر در فایل‌های بازی، شمارهٔ زیر را یکی بالا ببر.
const CACHE = 'kariz-v4';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png',
  'lalezar-arabic.woff2', 'lalezar-latin.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('kariz-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// اول از حافظهٔ دستگاه جواب بده، هم‌زمان نسخهٔ تازه را از شبکه بگیر برای دفعهٔ بعد.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (req.mode === 'navigate' ? c.match('index.html') : Response.error());
  }));
});
