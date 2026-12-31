"""把離線版轉成可加到 iPhone 主畫面的網頁 App：安全區、圖示、離線快取、安裝引導。"""
import hashlib, json, os, sys

SRC, OUT = sys.argv[1:3]
s = open(SRC, encoding='utf-8').read()
os.makedirs(OUT, exist_ok=True)


def r(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80])
    s = s.replace(a, b)


r('<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#07060e">',
  '''<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#07060e"><meta name="beat-stage" content="2">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="節奏闖關"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="format-detection" content="telephone=no">
<meta name="description" content="放進自己的影片和歌，跟著拍子闖關，最後抽獎勵或懲罰。檔案只留在你的手機。">
<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" type="image/png" href="icon-180.png">''')

r('</style></head><body>', '''
/* iPhone：狀態列墊深色底，內容避開瀏海和底部橫條，連點不會放大或選到字 */
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;overscroll-behavior-y:none}
body::before{content:"";position:fixed;left:0;right:0;top:0;height:env(safe-area-inset-top,0px);background:#07060e;z-index:30}
#home{padding-top:env(safe-area-inset-top,0px)}
main>section:not(#hero),html #hero>div,html #start{padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}
html #play header,html #play footer{padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:max(12px,env(safe-area-inset-right,0px))}
html #sheet{padding-top:calc(22px + env(safe-area-inset-top,0px));padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
html #cue{left:max(18px,env(safe-area-inset-left,0px))}
button,.btn,.seg label,.ck,#play header,#play footer,#scr,#lane{touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
</style></head><body>''')

r('最後看積分是領獎還是受罰。</p></div></section>\n<!--INST-->', '''最後看積分是領獎還是受罰。</p><p id="off" role="status" hidden></p></div></section>
<style>
#off{color:var(--ye);font-weight:700}
#inst ol{list-style:none;padding:0;margin:18px auto 0;display:grid;gap:14px;counter-reset:n}
#inst li{display:grid;grid-template-columns:40px 1fr;gap:14px;counter-increment:n}
#inst li::before{content:counter(n);height:40px;background:var(--ye);color:#07060e;font:400 26px/1 var(--d);display:grid;place-items:center;clip-path:polygon(0 0,calc(100% - 9px) 0,100% 9px,100% 100%,9px 100%,0 calc(100% - 9px))}
#inst li span{padding-top:7px}#inst svg{width:20px;height:24px;vertical-align:-5px;margin:0 2px}#inst p{margin-top:14px}
</style>
<section id="inst" hidden><h2>先裝到主畫面</h2>
<p id="nosaf" hidden><b>這裡不是 Safari。</b>請複製網址，改用 Safari 打開再繼續。</p>
<ol><li><span>按 Safari 的「分享」<svg viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 15V2M6 5.500 10 1.800l4 3.700M6.500 9H3v13h14V9h-3.500"/></svg>。沒看到的話，先按 <b>⋯</b> 就會出現。</span></li>
<li><span>往下找「加入主畫面」。如果有「打開為網頁 App」，保持開啟，再按「加入」。</span></li>
<li><span>有網路時，從主畫面的圖示打開一次。看到「可以離線玩了」就完成。</span></li></ol>
<p>影片和歌等裝好再放，這裡放的不會帶過去。</p></section>''')
r('<!--UPD-->', '''<details id="upd"><summary class="btn">用檔案更新遊戲</summary><p class="small" style="margin-top:12px">拿到新版的遊戲檔（.html）後，先存到手機的「檔案」，再從這裡選它。不用連網，影片、歌和設定都會留著。目前是 2.0 版。</p><div class="bar"><label class="btn go">選新版檔案<input class="vh" type="file" id="updf" accept=".html,text/html"></label></div></details>''')
s = s.replace('accept="video/mp4,video/*"', 'accept="video/*"')

r('window.__back=()=>', '''/* ---------- 主畫面版：離線快取、安裝引導、用檔案更新 ---------- */
{
 const ua=navigator.userAgent,sw=navigator.serviceWorker,app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches,
  ios=/iP(hone|od|ad)/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),first=app&&!sw?.controller,say=t=>{$('off').hidden=false;$('off').textContent=t};
 $('inst').hidden=app||!ios;$('nosaf').hidden=/Safari\\//.test(ua)&&!/CriOS|FxiOS|EdgiOS|OPT\\/|Line\\/|FBA[NV]|Instagram/.test(ua);
 if(app)$('bfs').hidden=true;
 if(first)say('正在存到手機，先別關網路…');
 (sw?sw.register('sw.js').then(r=>{if(sw.controller)r.update().catch(()=>{});return sw.ready}):Promise.reject()).then(()=>{if(first)say('已存到手機，可以離線玩了。')},()=>{if(first)say('還沒存到手機，請連上網路再打開一次。')});
 // 直接把新版寫進離線快取，下次打開就是新的，不需要網站
 $('updf').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;let t='';try{t=await f.text()}catch{}
  if(!/<meta name="beat-stage" content="\\d+">/.test(t)||!t.trimEnd().endsWith('</html>'))return toast('這不是影片節奏闖關的檔案，沒有更新');
  try{const n=(await caches.keys()).filter(k=>k.startsWith('beatstage-'));if(!n.length)throw 0;for(const k of n)await(await caches.open(k)).put(new URL('./',location.href).href,new Response(t,{headers:{'content-type':'text/html; charset=utf-8'}}));toast('更新好了，重新打開中…');setTimeout(()=>location.reload(),900)}
  catch{toast('這裡還不能更新，請先連網打開一次')}
 });
}
window.__back=()=>''')

open(OUT + '/index.html', 'w', encoding='utf-8').write(s)
json.dump({'name': '影片節奏闖關', 'short_name': '節奏闖關', 'lang': 'zh-Hant', 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone',
           'background_color': '#07060e', 'theme_color': '#07060e',
           'icons': [{'src': 'icon-180.png', 'sizes': '180x180', 'type': 'image/png'},
                     {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
                     {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]},
          open(OUT + '/manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ver = hashlib.sha256(s.encode()).hexdigest()[:10]
open(OUT + '/sw.js', 'w', encoding='utf-8').write('''// 影片節奏闖關：把遊戲本體存到裝置，沒網路也能開。內容有改時 VER 會跟著變，下次連網開啟就換新版。
const VER = 'beatstage-%s';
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
''' % ver)
print('ver', ver, os.listdir(OUT))
