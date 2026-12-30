// کاریز: ذخیرهٔ بازی روی دستگاه تا بدون اینترنت هم اجرا شود.
// با هر تغییر در فایل‌های بازی، شمارهٔ زیر را یکی بالا ببر.
const CACHE = 'kariz-v16';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png',
  'lalezar-arabic.woff2', 'lalezar-latin.woff2'];

// هنگام نصب، فایل‌ها را مستقیم از سرور می‌گیریم، نه از حافظهٔ موقت مرورگر.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('kariz-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const fresh = (req, c) => fetch(req.url, { cache: 'no-cache' })
  .then(r => { if (r && r.ok) c.put(req, r.clone()); return r; });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    // خود صفحهٔ بازی: اول نسخهٔ تازه از شبکه (تا ۳ ثانیه)، اگر نشد همان که روی دستگاه است.
    if (req.mode === 'navigate') {
      const net = fresh(req, c).catch(() => null);
      const first = await Promise.race([net, new Promise(r => setTimeout(() => r(null), hit ? 3000 : 20000))]);
      if (first && first.ok) return first;
      e.waitUntil(net);
      return hit || (await c.match('index.html')) || (await net) || Response.error();
    }
    // بقیهٔ فایل‌ها: فوری از دستگاه، و هم‌زمان تازه‌سازی برای دفعهٔ بعد.
    const net = fresh(req, c).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  }));
});
