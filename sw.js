/* Çevrimdışı çalışma: tüm dosyalar önbelleğe alınır. Sürüm değişince eski önbellek silinir. */
const V = 'codlab-2.1.0';
const FILES = ['./', 'index.html', 'gizlilik.html', 'kosullar.html', 'lisanslar.html', 'css/app.css', 'manifest.webmanifest',
  'vendor/sql-wasm.js', 'vendor/sql-wasm.wasm', 'vendor/supabase.js', 'vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'vendor/quatro3d.js',
  'js/config.js', 'js/hrdb.js', 'js/oracle.js', 'js/engine.js', 'js/worlds.js', 'js/lessons.js', 'js/labs.js', 'js/content_en.js', 'js/content_de.js',
  'js/course_web.js', 'js/course_py.js', 'js/course_ext.js', 'js/course_js.js', 'js/course_cs.js', 'js/codeworker.js', 'js/csharp.js', 'js/coderun.js', 'js/pyworker.js', 'js/runner.js', 'js/worker.js', 'js/ui.js', 'js/i18n.js', 'js/i18n_en.js', 'js/i18n_de.js', 'js/cloud.js', 'js/app.js',
  'fonts/space-grotesk-latin-500-normal.woff2', 'fonts/space-grotesk-latin-700-normal.woff2', 'fonts/space-grotesk-latin-ext-500-normal.woff2', 'fonts/space-grotesk-latin-ext-700-normal.woff2',
  'fonts/inter-latin-400-normal.woff2', 'fonts/inter-latin-600-normal.woff2', 'fonts/inter-latin-700-normal.woff2', 'fonts/inter-latin-ext-400-normal.woff2', 'fonts/inter-latin-ext-600-normal.woff2', 'fonts/inter-latin-ext-700-normal.woff2',
  'fonts/jetbrains-mono-latin-400-normal.woff2', 'fonts/jetbrains-mono-latin-600-normal.woff2', 'fonts/jetbrains-mono-latin-ext-400-normal.woff2', 'fonts/jetbrains-mono-latin-ext-600-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((res) => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const cp = res.clone(); caches.open(V).then((c) => c.put(e.request, cp)); }
    return res;
  })));
});
