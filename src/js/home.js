/* ---------- 設定與儲存 ---------- */
const KEY='beatstage1',RUN='beatstage-run',S={v:2,diff:1,n:5,secs:45,mv:75,cv:85,lag:0,snd:false,rnd:true,rate:false,auto:false,keep:true,log:[],off:[],
 turn:true,fp:false,fw:false,      // 橫式影片自動轉橫；直式、橫式影片要不要放大裁切
 sv:true,ss:true,sg:true,        // 音樂來源：影片原聲、我的歌、遊戲曲風
 pun:'ask',lim:300,              // 懲罰關卡：off 關閉、ask 先問我、auto 直接進
 rp:3,re:2,rl:10,                // 休息：開局點數、過幾關加 1 點(0 不加)、每次幾秒
 cg:true,cf:1,cd:1,cl:15,        // 突襲挑戰：開關、出現機會、難度加幾級、秒數
 pins:[],mus:[],ppin:'',
 wpin:'',hpin:'',wmus:'',hmus:'',wlen:0,hlen:0,   // 最終舞台：勝利(w)和地獄(h)的影片、聲音、長度(0 是整支影片)
 vv:90,                          // 語音音量
 // 2.1 以前抽籤用的清單，現在用不到了，留著不刪
 reward:'買一杯想喝的飲料\n看一集想看的影集\n明天多睡一小時\n今天不用洗碗\n買一樣 200 元內的小東西',
 punish:'深蹲 20 下\n棒式 45 秒\n今晚負責洗碗\n一天不喝含糖飲料\n整理書桌 10 分鐘'};
const OPT={rp:[0,1,2,3,4,5,6,7,8,9],re:[0,1,2,3,4,5],rl:[5,8,10,15,20,30],cl:[10,15,20,30,45,60]},CHANCE=[.15,.3,.55];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
let tt;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,4600)};
// items：放進來的東西。k＝v 關卡影片、c 突襲影片、w 勝利舞台、h 地獄舞台、s 歌；map 是抓到的節拍，ms 是分析狀態
let items=[],slots=[],pslot={pin:null},wslot={pin:null,m:''},hslot={pin:null,m:''},G=null,mode='home',ready=false;
const of=k=>items.filter(x=>x.k===k),byId=id=>items.find(x=>x.id===id),good=(k='v')=>of(k).filter(v=>!v.bad),slotVid=s=>s.pin==='demo'?null:byId(s.pin||s.deal)||null;
const playable=x=>!!(x&&!x.bad&&x.map&&(x.map.beats.length>=12)),hasBeat=x=>playable(x)&&(x.map.conf>=.45||!!x.map.tap||!!x.map.mine),songsOn=()=>of('s').filter(x=>playable(x)&&!x.mute),bpmOf=x=>Math.round(x.map.bpm*(x.map.mul||1));
const unpin=id=>{[...slots,pslot,wslot,hslot].forEach(s=>{if(s.pin===id)s.pin=null;if(s.m===id)s.m=''})};

function deal(){
 const ok=good().map(v=>v.id),used=slots.map(s=>s.pin),fresh=ok.filter(i=>!used.includes(i));let bag=shuffle(fresh);
 for(const s of slots){if(s.pin)continue;if(!bag.length)bag=shuffle(ok);s.deal=bag.pop()||null}
 drawSlots();
}
function resize(){while(slots.length<S.n)slots.push({pin:null,deal:null,m:''});slots.length=S.n}

/* ---------- 保存在裝置裡：檔案和節拍分開存 ---------- */
const DB=new Promise((ok,no)=>{const q=indexedDB.open('beatstage',1);q.onupgradeneeded=()=>q.result.createObjectStore('v',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});DB.catch(()=>{});
const store=async(m,f)=>{const db=await DB;return new Promise((ok,no)=>{const t=db.transaction('v',m),q=f(t.objectStore('v'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})};
let warned=0;
const put=async v=>{
 const m={id:v.id,k:v.k,name:v.name,type:v.f.type,dur:v.dur,th:v.th,at:v.at};
 try{await store('readwrite',o=>o.put({...m,f:v.f}))}
 catch{try{if(v.f.size>2e8)throw 0;const b=await v.f.arrayBuffer();await store('readwrite',o=>o.put({...m,b}))}catch{if(!warned++)toast('空間不足或這裡不能保存，「'+v.name+'」下次要重選');return}}
 navigator.storage?.persist?.().catch(()=>{});
};
const note=v=>{if(S.keep&&v.map)store('readwrite',o=>o.put({id:'m-'+v.id,map:v.map,ms:v.ms,mute:!!v.mute})).catch(()=>{})};
const drop=id=>store('readwrite',o=>{if(!id)return o.clear();o.delete('m-'+id);return o.delete(id)}).catch(()=>{});
const pins=()=>{S.pins=slots.map(s=>s.pin);S.mus=slots.map(s=>s.m||'');S.ppin=pslot.pin||'';S.wpin=wslot.pin||'';S.hpin=hslot.pin||'';S.wmus=wslot.m||'';S.hmus=hslot.m||'';save()};
async function restore(){
 let a=[];try{a=await Promise.race([store('readonly',o=>o.getAll()),nap(6000).then(()=>{throw 0})])}catch{}
 const M=new Map(a.filter(x=>/^m-/.test(x.id)).map(x=>[x.id.slice(2),x]));a=a.filter(x=>!/^m-/.test(x.id));
 if(!S.keep||!a.length)return;a.sort((x,y)=>x.at-y.at);for(const x of a)x.f=x.f||new Blob([x.b||''],{type:x.type||'video/mp4'});
 const lost=new Set();await Promise.all(a.map(x=>x.f.slice(0,64).arrayBuffer().then(b=>{if(!b.byteLength)throw 0}).catch(()=>{lost.add(x.id);drop(x.id)})));
 a=a.filter(x=>!lost.has(x.id));if(lost.size)toast('有 '+lost.size+' 個保存的檔案讀不到了，請重新選一次');
 const back=a.map(x=>{const m=M.get(x.id);return{id:x.id,k:x.k||'v',name:x.name,f:x.f,url:URL.createObjectURL(x.f),dur:x.dur,th:x.th,at:x.at,done:true,bad:false,map:m?.map,ms:m?.ms||'',mute:!!m?.mute}});
 items=[...back,...items];slots.forEach((s,i)=>{const p=S.pins[i],m=S.mus[i];if(!s.pin&&byId(p))s.pin=p;if(!s.m&&m&&(byId(m)||m==='own'||m==='gen'))s.m=m});if(!pslot.pin&&byId(S.ppin))pslot.pin=S.ppin;
 for(const[s,p,m]of[[wslot,S.wpin,S.wmus],[hslot,S.hpin,S.hmus]]){if(!s.pin&&byId(p))s.pin=p;if(!s.m&&m&&(byId(m)||m==='own'||m==='gen'))s.m=m}
 deal();drawAll();back.filter(x=>!x.ms).forEach(study);
}

/* ---------- 放進影片和歌 ---------- */
const VID=[/^video\//,/\.(mp4|m4v|mov|webm)$/i,'影片'],AUD=[/^(audio|video)\//,/\.(mp3|m4a|aac|wav|flac|ogg|opus|mp4|m4v|mov|webm)$/i,'音樂檔'];
async function addFiles(list,k='v',slot){
 const[t,x,nm]=k==='s'?AUD:VID,fs=[...list].filter(f=>t.test(f.type)||x.test(f.name));if(fs.length<list.length)toast('已略過不是'+nm+'的檔案');
 const add=fs.map((f,i)=>({id:k+R().toString(36).slice(2,9),k,name:f.name,f,url:URL.createObjectURL(f),dur:0,th:'',at:Date.now()+i,bad:false,ms:'wait'}));
 items.push(...add);if(slot&&add[0])slot.pin=add.length>1?null:add[0].id;if(k==='v')deal();drawAll();
 for(const v of add){
  if(k!=='s'){await probe(v);for(let i=1;v.bad&&i<3;i++){v.bad=false;await nap(i*600);await probe(v)}if(v.bad){   // 偶爾會載入失敗，再試兩次才算播不了
   toast('「'+v.name+'」這個瀏覽器播不了，請轉成 H.264 的 MP4');unpin(v.id);if(k==='v')deal();drawAll();continue}}
  if(!byId(v.id))continue;if(S.keep)put(v);drawAll();study(v);
 }
}
function remove(id){const v=byId(id);if(!v)return;URL.revokeObjectURL(v.url);items=items.filter(x=>x!==v);unpin(id);drop(id);if(v.k==='v')deal();else drawSlots();drawAll()}
const probe=v=>new Promise(res=>{
 const e=document.createElement('video');let done=0;
 const end=()=>{if(done++)return;clearTimeout(k);v.done=true;if(!e.videoWidth&&e.readyState>1)v.bad=true;e.onerror=e.onloadedmetadata=e.onseeked=e.oncanplay=null;e.pause();e.removeAttribute('src');e.load();res()},k=setTimeout(end,7000);
 const grab=()=>{try{const c=document.createElement('canvas'),q=e.videoWidth/e.videoHeight;c.width=240;c.height=Math.round(240/q);c.getContext('2d').drawImage(e,0,0,c.width,c.height);v.th=c.toDataURL('image/jpeg',.7)}catch{}end()};
 e.muted=e.defaultMuted=e.playsInline=true;e.preload='auto';e.onerror=()=>{if(!done)v.bad=true;end()};
 e.onloadedmetadata=()=>{v.dur=isFinite(e.duration)?e.duration:0;e.currentTime=Math.min(1,v.dur/3)};
 e.onseeked=()=>{if(e.readyState>=2)return grab();e.oncanplay=grab;e.play().catch(()=>{})};
 e.src=v.url;e.load();
});
// 一個一個分析，玩遊戲時先停下來，不搶手機的力氣
const queue=[];let busy=false;
async function study(v){
 v.ms='wait';if(!queue.includes(v))queue.push(v);if(busy)return;busy=true;
 while(queue.length){
  const x=queue.shift();if(!items.includes(x))continue;while(mode!=='home'&&mode!=='lab')await nap(700);
  x.ms='run';drawAll();
  try{x.map=await learn(x);x.ms='ok';if(!x.dur)x.dur=x.map.dur}catch(e){x.map=null;x.ms=e?.message==='none'?'mute':e?.message==='big'?'big':'err'}
  if(items.includes(x)){note(x);if(!x.map&&S.keep)store('readwrite',o=>o.put({id:'m-'+x.id,map:null,ms:x.ms})).catch(()=>{});drawSlots();drawAll()}
 }
 busy=false;
}

/* ---------- 畫設定頁 ---------- */
const thumb=(v,cls='')=>v?(v.th?`<span class="th" style="background-image:url(${v.th})"></span>`:`<span class="th">${v.bad?'無法播放':v.done?'影片':'讀取中'}</span>`):`<span class="th holo ${cls}" aria-hidden="true">拍</span>`;
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'),span=s=>s<120?[s,'秒']:[s/60,'分鐘'];
const beatTag=v=>v.bad?['—','']:v.ms==='run'?['分析中…','']:v.ms==='wait'||!v.ms?['等候分析','']:v.ms==='mute'?['沒有聲音','']:v.ms!=='ok'?['聲音讀不到','']:v.map.tap?[`自訂 ${v.map.tap.length} 拍`,'y']:hasBeat(v)?[`${bpmOf(v)} BPM`,'y']:['節拍不明顯',''];
function drawLib(k,box){const L=of(k);$(box).hidden=!L.length;$(box).innerHTML=L.map(v=>{const[t,c]=beatTag(v);return `<figure>${thumb(v)}<figcaption>${esc(v.name)}</figcaption>${k==='w'?'':`<button class="bt ${c}" data-lab="${v.id}"${v.ms==='ok'?'':' disabled'} aria-label="${esc(v.name)} 的節拍：${t}">${t}</button>`}<button class="x" data-del="${v.id}" aria-label="移除 ${esc(v.name)}">×</button></figure>`}).join('')}
function drawSongs(){
 $('songs').innerHTML=of('s').map(v=>{const ok=v.ms==='ok',q=!ok?beatTag(v)[0]:v.map.tap?`自己打的節奏，共 ${v.map.tap.length} 拍`:`${bpmOf(v)} BPM，${v.map.conf>=.7?'節拍清楚':v.map.conf>=.45?'節拍還算清楚':'節拍不明顯，建議自己打'}`;
  return `<li class="cut${v.mute?' off':''}"><b>${esc(v.name)}</b><small class="num">${v.dur?mmss(v.dur)+'・':''}${q}</small><button data-lab="${v.id}"${ok?'':' disabled'}>調整</button><button class="x" data-del="${v.id}" aria-label="移除 ${esc(v.name)}">×</button></li>`}).join('');
}
const FEW=6;let more=false;
const slotRow=(k,name,s,head,any)=>{const v=slotVid(s),beat=hasBeat(v),mus=k!=='p'&&(of('s').length||of('v').some(hasBeat));
 return `<li class="cut">${head}<b>${name}</b><label class="btn">放影片<input class="vh" type="file" accept="video/mp4,video/*" data-up="${k}"></label><div class="pick">
<select id="slot${k}" data-slot="${k}" aria-label="${name}的影片"><option value="">${any}</option>${good().map(v=>`<option value="${v.id}"${s.pin===v.id?' selected':''}>指定：${esc(v.name)}</option>`).join('')}<option value="demo"${s.pin==='demo'?' selected':''}>全息畫面</option></select>
${mus?`<select id="mus${k}" data-mus="${k}" aria-label="${name}的音樂"><option value="">音樂：隨機</option><option value="own"${s.m==='own'?' selected':''}>影片原聲${v?beat?` ${bpmOf(v)} BPM`:'（這支沒有節拍）':''}</option><option value="gen"${s.m==='gen'?' selected':''}>遊戲曲風</option>${of('s').map(x=>`<option value="${x.id}"${s.m===x.id?' selected':''}>歌：${esc(x.name)}</option>`).join('')}</select>`:''}</div></li>`};
function drawSlots(){
 if(ready)pins();
 $('slots').innerHTML=slots.slice(0,more?MAXN:FEW).map((s,i)=>{const v=slotVid(s);return slotRow(i,`第 ${i+1} 關`,s,thumb(v),s.pin?'影片：隨機':v?'隨機：'+esc(v.name):'影片：隨機（還沒放）')}).join('');
 $('more').hidden=slots.length<=FEW;$('more').textContent=more?'收合關卡清單':`展開其餘 ${slots.length-FEW} 關`;
 drawEnds();$('pens').innerHTML=S.pun!=='off'?slotRow('p','懲罰影片',pslot,thumb(pslot.pin&&pslot.pin!=='demo'?byId(pslot.pin):null,'r'),'每次隨機挑一支'):'';
}
/* 最終舞台的兩張卡。從這裡放的影片只給最終舞台用，不會被抽去當一般關卡 */
const opt=(v,t,c)=>`<option value="${v}"${(c||'')===v?' selected':''}>${t}</option>`,finSlot=k=>k==='w'?wslot:hslot;
function drawEnds(){
 for(const k of['w','h']){
  const s=finSlot(k),nm=k==='w'?'勝利舞台':'地獄舞台',own=good(k),all=good(),pin=byId(s.pin),v=s.pin==='demo'?null:pin||(own.length===1?own[0]:null);
  const mus=k==='w'?opt('','聲音：影片原聲',s.m==='own'?'':s.m)+opt('gen','聲音：凱旋音樂',s.m):opt('','音樂：地獄曲風',s.m==='gen'?'':s.m)+opt('own','影片原聲'+(pin?hasBeat(pin)?` ${bpmOf(pin)} BPM`:'（這支沒有節拍）':''),s.m);
  $(k+'box').innerHTML=`<li class="cut">${thumb(v,k==='h'?'r':'')}<b>影片</b><label class="btn">放影片<input class="vh" type="file" accept="video/mp4,video/*" data-up="${k}" multiple></label><div class="pick"><select id="slot${k}" data-slot="${k}" aria-label="${nm}的影片">${opt('',own.length?'隨機：從這裡的影片挑':all.length?'隨機：從關卡影片挑':'還沒放，先用全息畫面',s.pin)}${own.map(v=>opt(v.id,'指定：'+esc(v.name),s.pin)).join('')}${all.map(v=>opt(v.id,'關卡影片：'+esc(v.name),s.pin)).join('')}${opt('demo','全息畫面',s.pin)}</select><select id="mus${k}" data-mus="${k}" aria-label="${nm}的聲音">${mus}${of('s').map(x=>opt(x.id,'歌：'+esc(x.name),s.m)).join('')}</select></div></li>`;
  drawLib(k,k+'lib');
 }
}
const drawAll=()=>{drawLib('v','lib');drawLib('c','clib');drawEnds();drawSongs();gsum()};
const seg=(id,name,list,cur,f)=>{$(id).querySelectorAll('label').forEach(e=>e.remove());$(id).insertAdjacentHTML('beforeend',list.map((x,i)=>{const[v,b,t]=f(x,i);return `<label class="cut"><input class="vh" type="radio" name="${name}" id="${name}${v}" value="${v}"${v===cur?' checked':''}><b class="num">${b}</b><small class="num">${t||''}</small></label>`}).join(''))};
function drawSet(){
 seg('diffs','diff',DIFF,S.diff,(d,i)=>[i,d.n,`${d.lo}–${d.hi}<br>BPM`]);
 seg('lens','secs',LENS,S.secs,x=>[x,...span(x)]);
 seg('puns','pun',[['off','關閉'],['ask','先問我'],['auto','直接進']],S.pun,x=>x);
 seg('lims','lim',LIMS,S.lim,x=>[x,x+' 分',`命中 ${100-x/10}%<br>以下`]);
 seg('cfs','cf',['少','普通','多'],S.cf,(x,i)=>[i,x,`每關 ${Math.round(CHANCE[i]*100)}%`]);
 seg('cds','cd',['同級','難一級','難兩級'],S.cd,(x,i)=>[i,x]);
 for(const k of['wlen','hlen'])seg(k+'s',k,FLEN,S[k],x=>x?[x,...span(x)]:[0,'整支','影片']);
 texts();drawGen();
}
const long=m=>m<60?`約 ${Math.max(1,Math.round(m))} 分鐘`:`約 ${Math.floor(m/60)} 小時${Math.round(m%60)?' '+Math.round(m%60)+' 分':''}`;
function texts(){
 const D=DIFF[S.diff];$('nn').textContent=$('nr').value=S.n;$('dnote').textContent=`${D.d}過關線 ${D.line} 分，每場可重抽節拍 ${D.rr} 次。`;
 $('o-rp').textContent=S.rp+' 點';$('o-re').textContent=S.re?S.re+' 關':'不加';$('o-rl').textContent=S.rl+' 秒';$('o-cl').textContent=S.cl+' 秒';
 $('rules').innerHTML=['每關 1000 分乘上命中率，零掉拍再加 100 分。',`全部打完先報總分，接著自動進場：平均達 ${D.line} 分，上勝利舞台；沒達到，掉進地獄舞台。`,`途中直接輸，整場馬上結束，直接掉進地獄舞台。`].map(x=>`<li>${x}</li>`).join('');
 $('plim').hidden=S.pun==='off';$('pnote').textContent=`更快、拍子更密，長度約 ${Math.round(clamp(S.secs/2,20,60))} 秒。過了拿回那關一半的失分，沒過再扣 100 分。${S.pun==='ask'?'觸發時可以選擇不進去，失分就照扣。':''}`;
 $('cbox').hidden=!S.cg;$('cnote').textContent=`關卡進行到一半突然插進來。掉一拍就直接輸，休息鍵失效，按到也直接輸。撐過去加 100 分和 1 點休息，再接著原本的關卡。沒放突襲影片的話，會從關卡影片隨機挑。`;
 $('sum').innerHTML=`<b>${D.n}・${S.n} 關</b><br>${long((S.n*(S.secs+18)+(S.cg?S.n*CHANCE[S.cf]*(S.cl+14):0))/60)}`;
 $('mvo').textContent=S.mv+'%';$('vvo').textContent=S.vv?S.vv+'%':'關掉';$('cvo').textContent=S.cv+'%';$('lago').textContent=(S.lag>0?'+':'')+S.lag+' 毫秒';
 $('logs').hidden=!S.log.length;$('log').innerHTML=S.log.map(l=>`<li><span class="num">${esc(l.t)}</span><span>${esc(l.d)}</span><span>${l.w?'勝利':'地獄'}</span><b class="num">${l.x?'直接輸':+l.a}</b></li>`).join('');
 const L=lastRun();$('last').hidden=!L;if(L)$('lsum').innerHTML=L.end?`<b>上次的${TITLE[L.end.kind]}還沒打完</b><br>${L.end.why?'直接輸':`平均 ${+L.end.avg} 分`}`:`<b>上次玩到第 ${L.i+1} 關</b><br>${DIFF[L.diff].n}，共 ${L.st.length} 關`;
 gsum();
}
const ico={play:'<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.500v13l11-6.500z"/></svg>',stop:'<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 2h12v12H2z"/></svg>'};
const open=()=>GEN.filter(g=>g.c<9&&!S.off.includes(g.id));
function gsum(){
 const all=GEN.filter(g=>g.c<9).length,on=open(),nv=of('v').filter(hasBeat).length,ns=songsOn().length,wait=items.some(x=>x.ms==='run'||x.ms==='wait');
 $('gsum').textContent=on.length===all?`${all} 種，即時產生不重複`:`${all} 種裡開了 ${on.length} 種`;
 $('sv-n').textContent=wait?'正在分析節拍…':nv?`${nv} 支影片有節拍`:of('v').length?'目前的影片都沒抓到節拍':'放影片後自動抓節拍';
 $('ss-n').textContent=ns?`${ns} 首可以用`:'還沒有匯入';
}
function drawGen(){
 $('gens').innerHTML=ORD.map(i=>{const L=GEN.filter(g=>g.c===i),n=L.filter(g=>!S.off.includes(g.id)).length;
  return `<div class="gh"><h3>${CAT[i]}<small class="num">${n} / ${L.length}</small></h3><button id="all${i}" data-all="${i}">${n===L.length?'全部關掉':'全部打開'}</button></div><div class="gl">${L.map(g=>{const y=!S.off.includes(g.id);return `<div class="cut ${y?'on':''}${hs===g.id?' live':''}"><button class="pv" id="pv-${g.id}" data-pv="${g.id}" aria-label="${hs===g.id?'停止':'試聽'} ${esc(g.n)}">${hs===g.id?ico.stop:ico.play}</button><button class="tg" id="tg-${g.id}" data-tg="${g.id}" aria-pressed="${y}">${esc(g.n)}</button></div>`}).join('')}</div>`}).join('');
}
