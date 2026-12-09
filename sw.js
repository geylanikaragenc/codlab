/* Çevrimdışı çalışma: tüm dosyalar önbelleğe alınır. Sürüm değişince eski önbellek silinir. */
const V = 'CodLab-v-1.0.0-bb3eb5dd75'; // derlemede (npm run build) sürüm + içerik özetiyle değiştirilir
const FILES = ['./', 'index.html', 'gizlilik.html', 'kosullar.html', 'lisanslar.html', 'css/app.css', 'manifest.webmanifest',
  'vendor/sql-wasm.js', 'vendor/sql-wasm.wasm', 'vendor/supabase.js', 'vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'vendor/quatro3d.js',
  'js/CodLab.min.js', 'js/codeworker.js', 'js/csharp.js', 'js/pyworker.js', 'js/worker.js', 'js/hrdb.js', 'js/oracle.js', 'js/engine.js', 'js/worlds.js', 'js/labs.js', 'js/labs_more.js', 'js/mssql.js',
  'fonts/space-grotesk-latin-500-normal.woff2', 'fonts/space-grotesk-latin-700-normal.woff2', 'fonts/space-grotesk-latin-ext-500-normal.woff2', 'fonts/space-grotesk-latin-ext-700-normal.woff2',
  'fonts/inter-latin-400-normal.woff2', 'fonts/inter-latin-600-normal.woff2', 'fonts/inter-latin-700-normal.woff2', 'fonts/inter-latin-ext-400-normal.woff2', 'fonts/inter-latin-ext-600-normal.woff2', 'fonts/inter-latin-ext-700-normal.woff2',
  'fonts/jetbrains-mono-latin-400-normal.woff2', 'fonts/jetbrains-mono-latin-600-normal.woff2', 'fonts/jetbrains-mono-latin-ext-400-normal.woff2', 'fonts/jetbrains-mono-latin-ext-600-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png'];
// Yeni sürüm hemen devreye girmez: ilk kurulumda doğrudan, güncellemede kullanıcı "Yenile" deyince geçer.
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => caches.keys()).then((ks) => (!self.registration.active || ks.some((k) => /^CodLab-(1\.|2\.[01]\.)/.test(k))) ? self.skipWaiting() : null)); });
// 2.1 ve öncesi 'skip' mesajını bilmez; onlardan gelen güncelleme beklemeden etkinleşir
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((res) => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const cp = res.clone(); caches.open(V).then((c) => c.put(e.request, cp)); }
    return res;
  })));
});

// Günlük hatırlatma bildirimi
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'QuaTro CodLab', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'CodLab-remind', renotify: false, data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { for (const c of cs) { if ('focus' in c) return c.focus(); } return self.clients.openWindow((e.notification.data && e.notification.data.url) || './'); }));
});
