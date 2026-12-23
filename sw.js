// アプリの部品(同じ場所のファイルだけ)を端末に残す。すぐ開いて、裏で新しい版があれば次回のために入れ替える。
// 記録やGoogleとの通信には関わらない。
const BOX = 'meal-log-app';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX), had = await box.match(r, { ignoreSearch: true });
    const fresh = fetch(r, { cache: 'no-cache' }).then(async x => { if (x.ok) await box.put(r, x.clone()); return x; });
    if (!had) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return had;
  })());
});
