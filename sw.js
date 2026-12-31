// 影片節奏闖關：把遊戲本體存到裝置，沒網路也能開。內容有改時 VER 會跟著變，下次連網開啟就換新版。
const VER = 'beatstage-60ef46e265';
const HOME = new URL('./', self.registration.scope).href;
const FILES = [HOME, ...['manifest.json', 'icon-180.png', 'icon-512.png'].map(f => new URL(f, HOME).href)];

async function grab(url) {
  const r = await fetch(new Request(url, { cache: 'reload' }));
  if (!r.ok) throw new Error(url + ' ' + r.status);
  // 有些主機會轉址；轉址過的回應不能拿來開頁面，所以重新包一份
  return r.redirected ? new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') || 'text/html; charset=utf-8' } }) : r;
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VER);
  await Promise.all(FILES.map(async u => c.put(u, await grab(u))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('beatstage-') && k !== VER) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || !q.url.startsWith(HOME)) return;
  e.respondWith((async () => {
    const hit = await (await caches.open(VER)).match(q.mode === 'navigate' ? HOME : q, { ignoreSearch: true });
    return hit || fetch(q);
  })());
});
