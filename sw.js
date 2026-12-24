// کش آفلاین. اگر فایلی حذف یا تغییر نام داد، شماره نسخه را بالا ببر.
const VERSION = 'hesabyar-v10';
const FILES = ['./', 'index.html', 'css/app.css', 'js/core.js', 'js/extra.js', 'js/sync.js', 'js/dong.js', 'js/accounts.js', 'js/insight.js', 'js/expense.js', 'js/app.js', 'manifest.webmanifest', 'fonts/yb-0300.woff', 'fonts/yb-0400.woff', 'fonts/yb-0500.woff', 'fonts/yb-0600.woff', 'fonts/yb-0700.woff', 'fonts/yb-0800.woff', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('hesabyar-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// پاسخ فوری از کش و به‌روزرسانی در پس‌زمینه؛ تغییرات در باز شدن بعدی دیده می‌شود
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const cache = caches.open(VERSION);
  const fresh = cache.then(async c => {
    const res = await fetch(e.request, { cache: 'no-cache' });
    if (res.ok) await c.put(e.request, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(cache.then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fresh));
});
