/* ---------- 遊戲流程 ---------- */
const V=$('vid'),sheet=$('sheet');let wl,cd=0;
function show(html){clearInterval(cd);cd=0;sheet.innerHTML='<div>'+html+'</div>';sheet.hidden=false;sheet.scrollTop=0;const h=sheet.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
const on=(id,f)=>$(id).addEventListener('click',f),big=(t,c='')=>`<h2 class="gx ${c}" data-t="${esc(t)}">${esc(t)}</h2>`;
const wake=async()=>{try{if(!wl||wl.released)wl=await navigator.wakeLock.request('screen')}catch{}},skin=c=>{$('play').classList.remove('pun','cgx');if(c)$('play').classList.add(c)};
const buzz=p=>{try{navigator.vibrate?.(p)}catch{}};
// 一場的進度存在裝置裡，App 被系統關掉也能接著玩
const keepRun=()=>{try{const{i,rr,diff,secs,lim,pun,used,rest,re,rl,cg,cf,cd,cl,sv,ss,sg}=G;localStorage.setItem(RUN,JSON.stringify({at:Date.now(),i,rr,diff,secs,lim,pun,used,rest,re,rl,cg,cf,cd,cl,sv,ss,sg,st:G.st.map(s=>({v:s.v?s.v.id:'',m:s.m||'',pts:s.pts,base:s.base,tot:s.tot,n:s.n,back:s.back,plan:s.plan,no:s.no,p:s.p?{kind:'pun',done:true,ok:s.p.ok}:0,c:s.c?{kind:'cg',done:true,ok:s.c.ok}:0}))}))}catch{}};
const dropRun=()=>{try{localStorage.removeItem(RUN)}catch{}};
function lastRun(){try{const r=JSON.parse(localStorage.getItem(RUN));return r&&r.rl&&Date.now()-r.at<3*864e5&&r.i>0&&r.i<r.st.length&&DIFF[r.diff]?r:null}catch{return null}}

function begin(run){
 if(run)G={...run,st:run.st.map(s=>({...s,v:s.v?byId(s.v)||pick(good())||null:null}))};
 else{if(S.auto)deal();G={i:0,diff:S.diff,secs:S.secs,pun:S.pun,lim:S.lim,rr:DIFF[S.diff].rr,rest:S.rp,re:S.re,rl:S.rl,cg:S.cg,cf:S.cf,cd:S.cd,cl:S.cl,sv:S.sv,ss:S.ss,sg:S.sg,used:[],st:slots.map(s=>{const v=slotVid(s);return{v:v?.bad?null:v,m:s.m||''}})};dropRun()}
 enterPlay();intro(true);
}
function enterPlay(){$('play').hidden=false;$('home').inert=true;document.body.style.overflow='hidden';wake()}
function home(){clearInterval(cd);cd=0;stop();sil?.pause();stopVid();for(const s of G?.st||[])for(const x of[s,s.p,s.c])free(x?.ch);whole={};mode='home';G=null;try{wl?.release()}catch{}$('play').hidden=true;$('warn').hidden=true;skin('');$('home').inert=false;document.body.style.overflow='';texts();drawAll()}
const stopVid=()=>{V.pause();V.removeAttribute('src');V.load()};
// 目前正在玩的東西：一般關卡、它後面的懲罰關卡(kind pun)、或中途插進來的突襲挑戰(kind cg)
const cur=()=>{const s=G.st[G.i];return s.c&&s.c.live?s.c:s.p&&!s.p.done?s.p:s};
const nameOf=x=>x.kind==='cg'?'突襲挑戰':x.kind==='pun'?`懲罰關卡（第 ${G.i+1} 關）`:`第 ${G.i+1} / ${G.st.length} 關`;

/* 這一關用哪種音樂：指定的優先，不然從打開的來源裡抽 */
const nextSong=()=>{const L=songsOn(),n=x=>G.used.filter(u=>u===x.id).length,m=Math.min(...L.map(n)),x=pick(L.filter(x=>n(x)===m));G.used.push(x.id);return x};
function compose(v,m,{D,p,secs,rate=1,pun=0,wild}){
 const P=[];if(G.sv&&hasBeat(v))P.push('own');if(G.ss&&songsOn().length)P.push('song');if(G.sg||!P.length)P.push('gen');
 const x=byId(m),k=m==='own'&&hasBeat(v)?'own':m==='gen'?'gen':x&&playable(x)?x:pick(P);let c=null;
 if(k==='own'){c=songChart({it:v,D,secs,rate,head:!S.rnd,tag:'影片原聲'});if(c)c.film=true}
 else if(k!=='gen'){ // 歌不夠長就接下一首
  const cs=[],seen=new Set;let left=secs,s=k==='song'?nextSong():k;
  while(s&&left>8){seen.add(s.id);const rest=songsOn().filter(y=>!seen.has(y.id)),q=songChart({it:s,D,secs:left,rate,loop:!rest.length});if(!q)break;cs.push(q);left-=q.end-q.T0;s=rest.length?pick(rest):null}
  if(cs.length)c=chain(cs);
 }
 c=c||makeChart({D,p,secs,used:G.used,pun,wild});c.rate=rate;return c;
}

const loadVid=v=>{if(v&&(V.dataset.id!==v.id||!V.getAttribute('src'))){V.dataset.id=v.id;V.src=v.url;V.load()}};
const demoOn=()=>{$('demo').hidden=false;V.hidden=true};
function film(x,at){ // 把影片放上來；at 是從哪一秒接續
 const c=x.ch;$('scr').classList.toggle('fx',S.fx);if(!x.v)return demoOn();
 $('demo').hidden=true;V.hidden=false;loadVid(x.v);V.loop=!c.film;V.muted=!!c.film||!S.snd;
 const need=c.dur+6,seek=()=>{const d=isFinite(V.duration)?V.duration:x.v.dur,to=at!=null?at:c.film?filmAt(c,0):S.rnd&&d>need?R()*(d-need):0;try{if(Math.abs(V.currentTime-to)>.05)V.currentTime=to}catch{}};if(V.readyState)seek();else V.addEventListener('loadedmetadata',seek,{once:true});
 V.playbackRate=c.film?c.rate:S.rate&&!c.own?clamp(c.songs[0].bpm/110,.7,1.6):1;
 V.play().catch(()=>{V.muted=true;return V.play()}).catch(e=>{if(e.name!=='AbortError'&&G){toast('這支影片播不了，改放全息畫面');demoOn()}});
}
// 影片原聲：聲音由節拍引擎播，畫面隨時對齊聲音
let seekAt=0;function follow(c,t){
 const a=c.au[0],want=filmAt(c,t);if(t<a.t-.05){if(!V.paused)V.pause();return}if(V.paused&&want<(V.duration||9e9)-.1)V.play().catch(()=>{});
 const e=V.currentTime-want,n=performance.now();if(Math.abs(e)>.4){if(n-seekAt>900){seekAt=n;try{V.currentTime=want+.06}catch{}}return}
 const r=Math.abs(e)<.05?c.rate:clamp(c.rate*(1-e*.7),c.rate*.9,c.rate*1.1);if(Math.abs(V.playbackRate-r)>.012)V.playbackRate=r;
}

const patRows=c=>[...new Set(c.parts.map(p=>p.pat))].slice(0,8).map(p=>p.own?'<p>照你自己打的節奏走。</p>':`<div class="pat"><span>${p.n}</span><div>${Array.from({length:p.len||16},(_,i)=>`<i${p.s.includes(i)?' class="on"':''}></i>`).join('')}</div></div>`).join('');
const bpms=c=>c.lo===c.hi?c.lo:c.lo+'–'+c.hi,pips=(got='')=>`<div class="pips"><span>休息點數</span>${Array.from({length:Math.min(12,Math.max(G.rest,3))},(_,i)=>`<i class="${i<G.rest?'':'o'}"></i>`).join('')}<b class="num">${G.rest}</b>${got?`<em>${got}</em>`:''}</div>`;

function intro(fresh){
 mode='intro';skin('');const s=G.st[G.i],D=DIFF[G.diff];
 if(fresh){free(s.ch);s.ch=compose(s.v,s.m,{D,p:G.st.length>1?G.i/(G.st.length-1):.5,secs:G.secs});s.n=s.ch.hits.length;s.r0=G.rest;
  if(s.plan==null)s.plan=!!G.cg&&R()<CHANCE[G.cf];
  const c=s.ch,B=c.bars.filter(t=>t>c.T0+(c.end-c.T0)*.18&&t<c.end-(c.end-c.T0)*.16);s.cgAt=s.plan&&!s.c&&B.length?pick(B):0;keepRun()}
 const c=s.ch,many=c.songs.length>1,got=G.got;G.got='';loadVid(s.v);
 show(`${big(`第 ${G.i+1} 關`)}
<div class="card cut vs">${thumb(s.v)}<span>${s.v?esc(s.v.name):'全息畫面'}</span></div>
<div class="card cut"><div class="facts"><div><span>音樂</span><b id="gn">${esc(c.songs[0].g.n)}</b></div><div><span>BPM</span><b class="num" id="gb">${bpms(c)}</b></div><div><span>要跟的拍</span><b class="num">${c.hits.length}</b></div></div>
${many?`<p>接著換：${c.songs.slice(1).map(x=>esc(x.g.n)).join('、')}</p>`:''}${patRows(c)}
<p class="small">亮色格是要跟的拍，一列是一小節。${many?'換歌前會重新數四拍。':''}</p></div>
<div class="card cut">${pips(got)}</div>
<div class="acts"><button class="go" id="bs">開始這一關</button><button id="bt">停止音樂</button><button id="br"${G.rr?'':' disabled'}>重抽節拍和音樂（剩 ${G.rr} 次）</button><button id="bq">回到設定</button></div>`);
 on('bs',run);on('bq',home);on('br',()=>{if(G.rr>0){G.rr--;stop();intro(true)}});
 const lab=()=>{const b=$('bt');if(b&&mode==='intro')b.textContent=seq?'停止音樂':'播放音樂'},hear=async w=>{const ok=await audio();if(w)await nap(w);const same=()=>ok&&mode==='intro'&&G?.st[G.i]===s&&s.ch===c&&!document.hidden;if(same()){await warm(c,c.T0).catch(()=>{});if(same())start(c,lab,{from:c.T0})}lab()};
 on('bt',()=>{if(seq){stop();lab()}else hear(0)});if(fresh)hear(calm?0:720);
 if(fresh&&!calm){const gn=$('gn'),gb=$('gb'),L=[...open().map(g=>g.n),...songsOn().map(x=>x.name)];let k=0;const z=setInterval(()=>{if(!gn.isConnected)return clearInterval(z);if(++k>11){clearInterval(z);gn.textContent=c.songs[0].g.n;gb.textContent=bpms(c)}else{gn.textContent=pick(L).slice(0,12);gb.textContent=60+Math.floor(R()*110)}},60)}
}

/* 懲罰關卡：單關失分超過門檻才會觸發，可以設成先問、直接進或關閉 */
function offer(){
 mode='offer';const s=G.st[G.i],D=DIFF[G.diff],lost=1000-s.base;skin('pun');
 show(`${big('懲罰關卡？')}<p>第 ${G.i+1} 關失分 ${lost}，超過 ${G.lim} 分的門檻。要不要進去，由你決定。</p>
<div class="card cut fate"><p><b>進去過關</b><span>${D.line} 分以上，拿回 ${Math.round(lost/2)} 分</span></p><p><b>進去沒過</b><span>最後多抽 1 個懲罰</span></p><p><b>不進去</b><span>失分照扣，沒有別的懲罰</span></p></div>
<div class="acts"><button class="go" id="by">進懲罰關卡</button><button id="bn">不進去，下一關</button></div>`);
 on('by',()=>punish(true));on('bn',()=>{s.no=1;next()});
}
function punish(fresh){
 mode='pun';const s=G.st[G.i],D=DIFF[G.diff],lost=1000-s.base,back=Math.round(lost/2);skin('pun');
 if(fresh){const pin=pslot.pin==='demo'?null:byId(pslot.pin),rest=good().filter(v=>v!==s.v),v=pslot.pin==='demo'?null:pin&&!pin.bad?pin:pick(rest.length?rest:good())||null,secs=clamp(G.secs/2,20,60);
  s.p={kind:'pun',v,miss:0,r0:G.rest,ch:G.sg?makeChart({D,secs,used:G.used,pun:Math.round(clamp((s.top||D.hi)*D.px,D.lo*1.1,190))}):compose(v,'',{D:DIFF[Math.min(3,G.diff+1)],secs,rate:D.px})};s.p.ch.rate=s.p.ch.rate||1}
 const c=s.p.ch;loadVid(s.p.v);
 show(`${big('懲罰關卡')}<p>第 ${G.i+1} 關失分 ${lost}，超過 ${G.lim} 分的門檻。</p>
<div class="card cut"><div class="facts"><div><span>音樂</span><b>${esc(c.songs[0].g.n)}</b></div><div><span>BPM</span><b class="num">${bpms(c)}</b></div><div><span>要跟的拍</span><b class="num">${c.hits.length}</b></div></div>${patRows(c)}</div>
<div class="card cut fate"><p><b>過關</b><span>${D.line} 分以上，拿回 ${back} 分</span></p><p><b>沒過</b><span>最後多抽 1 個懲罰</span></p></div>
<div class="card cut">${pips()}</div>
<div class="acts"><button class="go" id="bs">開始懲罰關卡</button><button id="bw">先等一下</button></div>`);
 on('bs',run);on('bw',()=>{if(cd){clearInterval(cd);cd=0;stop();$('bs').textContent='開始懲罰關卡';$('bw').textContent='回到設定'}else home()});
 if(!fresh||G.pun==='ask'){$('bw').textContent='回到設定';if(fresh)siren(5);return}
 let k=8;const say=()=>$('bs').textContent=`馬上開始（${k} 秒後自動開始）`;say();
 cd=setInterval(()=>{if(mode!=='pun')return clearInterval(cd);if(--k>0)say();else run()},1000);siren(8.6);
}
const siren=async(d,hot)=>{const m=mode;if(!await audio()||mode!==m)return;const ev=[];for(let i=0;i*.6<d;i++)ev.push({t:i*.6,f:(t,q)=>{if(hot){tone(t,i%2?988:740,.5,.12,'sawtooth',q.b,{bp:1700,hold:1});hiss(t,.12,.1,'bandpass',3200,q.b)}else tone(t,i%2?660:880,.5,.1,'square',q.b,{bp:1400,hold:1});if(i%2===0)KICK.taiko(t,q)}});start({ev,dur:d})};

/* 突襲挑戰：關卡進行中突然插進來，掉一拍或按到休息就直接輸 */
function ambush(pos){
 const s=G.st[G.i],k=G.diff+G.cd,H=DIFF[Math.min(3,k)],L=good('c'),M=good().filter(v=>v!==s.v),v=pick(L.length?L:M.length?M:good())||null;
 s.hold={pos,vt:V.hidden?null:V.currentTime};s.cgAt=0;stop();V.pause();
 s.c={kind:'cg',live:true,v,miss:0,ch:compose(v,'',{D:k>3?{...H,lo:H.lo*1.06,hi:H.hi*1.06}:H,p:.6,secs:G.cl,wild:true})};warnCg();
}
function warnCg(){
 mode='warn';const s=G.st[G.i],c=s.c.ch;skin('cgx');buzz([80,60,80,60,200]);$('brest').className='no';$('brest').innerHTML='休息失效<small>按了就輸</small>';$('bmiss').innerHTML='掉拍<small>按了就輸</small>';$('pst').textContent='突襲挑戰';$('pinfo').textContent=`${c.songs[0].g.n}・${bpms(c)} BPM`;$('cnt').textContent=$('cue').textContent='';
 const w=$('warn');let k=5;w.innerHTML=`<i></i><div>${big('突襲挑戰')}<p>撐過 ${Math.round(c.end-c.T0)} 秒，一共 ${c.hits.length} 拍。<br>掉一拍就直接輸，休息鍵也別碰。</p><div class="n num">${k}</div></div><i></i>`;w.hidden=false;loadVid(s.c.v);siren(4.6,1);
 clearInterval(cd);cd=setInterval(()=>{if(mode!=='warn')return clearInterval(cd);if(--k>0)w.querySelector('.n').textContent=k;else{clearInterval(cd);cd=0;run()}},900);
}
function askCg(){
 mode='ask';V.pause();const s=G.st[G.i],n=s.c.ch.hits.length;
 show(`${big('全跟上了？')}<p>突襲挑戰一共 ${n} 拍，只要掉過一拍就算輸。誠實回答。</p><div class="acts"><button class="go" id="by">全部跟上</button><button class="red" id="bn">有掉拍，認輸</button></div>`);
 on('by',()=>{s.c.live=false;s.c.ok=true;free(s.c.ch);delete s.c.ch;G.rest++;s.r0++;toast('突襲挑戰成功，加 100 分，休息點數 +1');again(s.hold.pos,s.hold.vt)});on('bn',()=>lose('突襲挑戰有掉拍'));
}
// 回到原本的關卡，先數四拍再接著打
async function again(pos,vt){
 const s=cur(),c=s.ch;if(pos<c.T0)pos=0;skin(s.kind==='pun'?'pun':s.kind==='cg'?'cgx':'');if(!await audio()){return}await warm(c,pos).catch(()=>{});if(!G)return;
 $('warn').hidden=true;sheet.hidden=true;mode='play';wake();if(vt!==undefined)film(s,c.film?filmAt(c,pos):vt);else if(!V.hidden)V.play().catch(()=>{});
 hp=c.hits.findIndex(h=>h.t>=pos-.01);if(hp<0)hp=c.hits.length;pp=0;$('pst').textContent=nameOf(s);start(c,s.kind==='cg'?askCg:enter,pos<c.T0?{}:{from:pos,lead:4});if(s.rz&&pos<s.rz.to)restCue(s);hud(1);size();spin();
}

async function run(){
 clearInterval(cd);cd=0;const x=cur(),c=x.ch,cg=x.kind==='cg',b=$('bs');stop();wake();
 if(x.r0!=null)G.rest=x.r0;x.miss=0;x.rm=0;x.rz=null;for(const h of c.hits)h.r=0;   // 重來時把這次用掉的休息點數還回來
 $('pst').textContent=nameOf(x);$('cnt').textContent=$('cue').textContent='';film(x);
 const wait=mode==='warn'?'warn':'load';mode=wait;if(b&&c.au)b.textContent='載入音樂…';
 const ok=await audio();if(ok)await warm(c).catch(()=>{});if(!G||mode!==wait)return;
 if(!ok){V.pause();cg?askPause():x.kind?punish(false):intro(false);return}
 if(c.film)try{V.currentTime=filmAt(c,0)}catch{}
 $('warn').hidden=true;sheet.hidden=true;mode='play';hp=pp=0;start(c,cg?askCg:enter);hud(1);size();spin();
}

/* 休息：這段時間的拍子自動算掉拍。沒點數或突襲挑戰時按到，直接輸 */
function rest(){
 if(mode!=='play'||!seq)return;const x=cur(),t=clock();if(x.kind==='cg')return lose('突襲挑戰時按了休息鍵');
 if(x.rz&&t<x.rz.to||t<seq.from)return;if(G.rest<1)return lose('休息點數用完了還按休息鍵');
 G.rest--;const a=Math.max(t,x.ch.T0-.2);x.rz={a,to:a+G.rl};for(const h of x.ch.hits)if(h.t>a&&h.t<=x.rz.to)h.r=1;buzz(30);restCue(x);hud(1);
}
function restCue(x){const s=seq,n=ac.currentTime,to=s.t0+x.rz.to;for(const q of s.q){q.c.gain.setTargetAtTime(.12,n,.02);q.c.gain.setTargetAtTime(1,Math.max(n,to-.05),.008)}
 const q={b:s.q[0].b,c:s.q[0].b};for(let i=3;i>=0;i--)if(to-i*.5>n)tone(to-i*.5,i?620:1240,i?.09:.3,.16,'square',q.b,{cut:3000})}
const miss=d=>{if(mode!=='play'||!seq)return;const x=cur();if(x.kind==='cg'){if(d>0)lose('突襲挑戰掉拍');return}if(d>0&&x.rz&&clock()<x.rz.to)return;x.miss=clamp(x.miss+d,0,x.ch.hits.filter(h=>!h.r).length);if(d>0){buzz(20);const m=$('mnum');m.classList.remove('hit');void m.offsetWidth;m.classList.add('hit')}hud(1)};
let hk='';function hud(force){
 const x=cur(),cg=x.kind==='cg',t=seq?clock():0,z=!!(x.rz&&t<x.rz.to),left=z?Math.ceil(x.rz.to-Math.max(t,x.rz.a)):0,none=cg||!z&&G.rest<1,k=[cg,z,left,G.rest,x.miss,x.rm].join();if(k===hk&&!force)return;hk=k;
 $('brest').className=none?'no':z?'on':'';$('brest').innerHTML=cg?'休息失效<small>按了就輸</small>':z?`休息中 ${left}<small>漏拍自動算</small>`:none?'沒點數了<small>按了就輸</small>':`休息 ${G.rl} 秒<small>剩 ${G.rest} 點</small>`;
 $('bmiss').innerHTML=cg?'掉拍<small>按了就輸</small>':'掉拍 +1<small>漏一拍按一下</small>';$('bmiss').disabled=z;$('mnum').textContent=x.miss+(x.rm||0);$('bundo').hidden=cg;$('bundo').disabled=!x.miss;
}
function lose(why){stop();V.pause();buzz([200,80,400]);G.dead={why,i:G.i};const m=ac&&ac.state==='running';if(m)start({ev:[{t:0,f:(t,q)=>{tone(t,420,1.1,.3,'sawtooth',q.b,{to:60,cut:2400,ct:200});hiss(t,.7,.22,'bandpass',900,q.b);KICK.hard(t,q)}}],dur:1.6});result()}

function pause(){
 if(mode!=='play')return;const x=cur(),pos=seq?Math.max(seq.from,ac.currentTime-seq.t0):0;mode='pause';stop();ac.suspend();sil?.pause();V.pause();askPause(pos);
}
function askPause(pos=0){
 mode='pause';const x=cur(),cg=x.kind==='cg',pen=x.kind==='pun';$('warn').hidden=true;
 show(`${big('暫停中')}<p>${cg?'突襲挑戰進行到一半。':`${pen?'懲罰關卡':`第 ${G.i+1} 關`}，目前掉 ${x.miss+(x.rm||0)} 拍，休息點數剩 ${G.rest}。`}</p><div class="acts"><button class="go" id="bc">繼續</button>${cg?'<button class="red" id="bl">認輸</button>':`<button id="bre">重來這一關</button><button id="bsk">${pen?'放棄（算沒過）':'放棄這一關（0 分）'}</button><button id="bq">先離開，回到設定</button>`}</div>${cg?'<p class="small">這裡離開就算輸。</p>':G.i?`<p class="small">離開後可以從第 ${G.i+1} 關接著玩。</p>`:''}`);
 on('bc',()=>{if(cg&&!pos)warnCg();else again(pos)});
 if(cg)return on('bl',()=>lose('突襲挑戰認輸'));
 on('bre',run);on('bq',()=>{ac?.resume();home()});on('bsk',()=>{ac?.resume();stop();for(const h of x.ch.hits)h.r=0;x.rm=0;x.miss=x.ch.hits.length;settle()});
}

const rateOf=(m,n)=>Math.round(1000*(1-m/n));
// 結算目前這一段，決定下一步是懲罰關卡、下一關還是結果
function settle(){
 const s=G.st[G.i],x=cur(),m=x.miss+(x.rm||0),b=rateOf(m,x.ch.hits.length);
 if(x===s){s.base=b;s.tot=m;s.pts=b+(m?0:100)+(s.c?.ok?100:0);s.top=s.ch.hi;if(G.pun!=='off'&&1000-b>=G.lim)return G.pun==='ask'?offer():punish(true)}
 else{x.done=true;x.ok=b>=DIFF[G.diff].line;if(x.ok){s.back=Math.round((1000-s.base)/2);s.pts+=s.back}free(x.ch);delete x.ch}
 next();
}
function enter(){
 mode='enter';V.pause();const s=G.st[G.i],x=cur(),pen=x.kind==='pun',n=x.ch.hits.length,rm=x.rm=x.ch.hits.filter(h=>h.r).length,mx=n-rm,line=DIFF[G.diff].line,back=pen?Math.round((1000-s.base)/2):0,far=mx>250,plus=!pen&&s.c?.ok?100:0,nx=G.i+1<G.st.length?'記分，下一關':'記分，看結果';x.miss=Math.min(x.miss,mx);
 show(`${big('掉了幾拍？')}<p>${pen?'懲罰關卡':'這關'}一共 ${n} 拍，每掉一拍扣 ${(1000/n).toFixed(1)} 分。${rm?`休息時漏掉的 ${rm} 拍已經算進去，這裡只填你自己掉的。`:''}${x.miss?'已帶入你剛才按的次數，可以修改。':''}</p>
<div class="miss"><button id="im" aria-label="減一">−</button><input id="iv" class="num" type="number" inputmode="numeric" min="0" max="${mx}" value="${x.miss}" aria-label="自己掉拍的次數"><button id="ip" aria-label="加一">+</button></div>
<div class="quick"><button data-q="0">${rm?'沒再掉':'全中'}</button><button data-q="+${far?10:5}">+${far?10:5}</button><button data-q="+${far?50:10}">+${far?50:10}</button><button data-q="all">全掉</button></div>
<div class="card cut"><div class="facts" style="grid-template-columns:1.4fr 1fr 1fr"><div><span>${pen?'懲罰關卡得分':'本關得分'}</span><b class="num big" id="o1"></b></div><div><span>命中率</span><b class="num" id="o2"></b></div><div><span>過關線</span><b class="num">${line}</b></div></div>${rm?`<p>休息掉拍 ${rm}，加上自己掉的，一共 <b id="o4"></b> 拍。</p>`:''}${plus?'<p>突襲挑戰成功，已加 100 分。</p>':''}<p id="o3" role="status"></p></div>
<div class="acts"><button class="go" id="bn"></button><button id="bre">這關重來</button></div>`);
 const I=$('iv'),get=()=>clamp(Math.round(+I.value)||0,0,mx),upd=v=>{if(v!=null)I.value=clamp(v,0,mx);const m=get(),a=m+rm,b=rateOf(a,n),p=b+(a||pen?0:100)+plus,in_=!pen&&G.pun!=='off'&&1000-b>=G.lim;x.miss=m;$('o1').textContent=p;$('o2').textContent=Math.round(100*(1-a/n))+'%';if(rm)$('o4').textContent=a;
  $('o3').textContent=pen?(b>=line?`過關，拿回 ${back} 分，第 ${G.i+1} 關變成 ${s.pts+back} 分。`:'沒過，最後會多抽 1 個懲罰。'):in_?`失分 ${1000-b}，達到 ${G.lim} 分的門檻，${G.pun==='ask'?'可以選要不要進懲罰關卡。':'會直接進懲罰關卡。'}`:a===0?'零掉拍，加 100 分。':p>=line?'這關在過關線以上。':`這關低於過關線 ${line-p} 分，靠其他關補回來。`;
  $('bn').textContent=in_?(G.pun==='ask'?'記分':'記分，進懲罰關卡'):nx};
 I.addEventListener('input',()=>upd());I.addEventListener('focus',()=>I.select());I.addEventListener('blur',()=>upd(get()));
 on('im',()=>upd(get()-1));on('ip',()=>upd(get()+1));sheet.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const q=b.dataset.q;upd(q==='all'?mx:q[0]==='+'?get()+ +q:0)});
 on('bn',()=>{upd(get());settle()});on('bre',run);upd();
}
function next(){const s=G.st[G.i];free(s.ch);delete s.ch;G.i++;if(G.i<G.st.length){if(G.re&&G.i%G.re===0){G.rest++;G.got=`過 ${G.i} 關，+1`}intro(true)}else result()}
function result(){
 mode='result';stopVid();dropRun();skin('');$('warn').hidden=true;const D=DIFF[G.diff],T=G.st,dead=G.dead,sum=f=>T.reduce((a,s)=>a+(f(s)||0),0),avg=Math.round(sum(s=>s.pts)/T.length),win=!dead&&avg>=D.line,debt=T.filter(s=>s.p&&s.p.done&&!s.p.ok).length;
 const todo=[['reward',win?(avg>=Math.max(970,D.line)?2:1):0],['punish',(dead?2:win?0:avg<=D.line-150?2:1)+debt]].filter(x=>x[1]);
 const d=new Date();S.log=[{t:`${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`,d:dead?`${D.n}，倒在第 ${dead.i+1} 關`:`${D.n} ${T.length} 關`,a:avg,w:win?1:0,x:dead?1:0},...S.log].slice(0,8);save();
 const items_=k=>{const L=S[k].split('\n').map(x=>x.trim()).filter(Boolean);return L.length?L:[k==='reward'?'清單是空的，自己挑一個獎勵':'清單是空的，請旁邊的人出一個懲罰']};
 const word=dead?'直接輸':win?'過關':'失敗',row=(s,i)=>{const hit=dead&&dead.i===i,done=s.pts!=null&&!hit;if(!done&&!hit)return'';const x=[s.c?.ok&&'突襲挑戰成功 +100',hit&&dead.why,s.p?.done&&(s.p.ok?`懲罰關卡過關，拿回 ${s.back} 分`:'懲罰關卡沒過'),s.no&&'沒進懲罰關卡'].filter(Boolean);
  return `<div class="rs${hit?' dead':''}"><span>第 ${i+1} 關</span><div><i style="width:${hit?0:Math.min(100,s.pts/11)}%"></i><u style="left:${D.line/11}%"></u></div><span class="num">${hit?'✕':s.pts}</span>${x.length?`<small>${x.join('，')}</small>`:''}</div>`};
 show(`<h2 class="gx fin ${win?'w':'l'}" data-t="${word}">${word}</h2><p>${dead?`第 ${dead.i+1} 關，${dead.why}。整場到此為止。`:win?debt?'分數過了，但還有懲罰要抽。':'分數過線，領獎。':'平均沒到過關線，受罰。'}</p>
<div class="card cut${win?' y':' m'}"><div class="facts" style="grid-template-columns:1fr 1fr auto"><div><span>平均積分</span><b class="num big">${avg}</b></div><div><span>過關線</span><b class="num">${D.line}</b></div><div><span>總掉拍</span><b class="num">${sum(s=>s.tot)} / ${sum(s=>s.pts!=null?s.n:0)}</b></div></div>${debt?`<p>有 ${debt} 個懲罰關卡沒過，懲罰多 ${debt} 個。</p>`:''}</div>
${todo.map(([k,n])=>{const m=Math.min(n,items_(k).length);return `<div class="acts" id="sl-${k}"><button class="${k==='reward'?'go':'go red'}" style="${k==='reward'?'':'color:#fff'}" data-draw="${k}" data-n="${m}">抽 ${m} 個${k==='reward'?'獎勵':'懲罰'}</button></div>`}).join('')}
<div class="card cut">${T.map(row).join('')}<p class="small">黃線是過關線。</p></div>
<div class="acts"><button id="bag">再玩一場，重新洗牌</button><button id="bq">回到設定</button></div>`);
 on('bq',home);on('bag',()=>{stop();deal();begin()});
 sheet.querySelectorAll('[data-draw]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.draw,L=items_(k),got=shuffle(L).slice(0,+b.dataset.n),box=$('sl-'+k);box.innerHTML=got.map(()=>`<div class="slip cut${k==='punish'?' bad':''}" role="status"></div>`).join('');
  [...box.children].forEach((e,i)=>{let c=calm?99:0;const lim=14+i*8,z=setInterval(()=>{if(!e.isConnected)return clearInterval(z);e.textContent=c++<lim?pick(L):got[i];if(c>lim)clearInterval(z)},80)});
 });
}
