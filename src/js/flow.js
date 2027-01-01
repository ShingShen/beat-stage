/* ---------- 遊戲流程 ---------- */
const sheet=$('sheet');let wl,cd=0,tok=0;   // tok：等載入時如果又按了別的，舊的就作廢
// 面板要直的還是橫的，看你現在怎麼拿手機：玩到一半跳出來的，就照影片的方向。k 是最終舞台各種過場的樣式
function show(html,k=''){clearInterval(cd);cd=0;sheet.innerHTML='<div>'+html+'</div>';sheet.dataset.k=k;held=(['pause','ask','end'].includes(mode)||mode==='gate'&&!!G.end.why)&&$('stage').classList.contains('turn');sheet.hidden=false;sheet.scrollTop=0;layout();const h=sheet.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
const on=(id,f)=>$(id).addEventListener('click',f),big=(t,c='')=>`<h2 class="gx ${c}" data-t="${esc(t)}">${esc(t)}</h2>`;
const wake=async()=>{try{if(!wl||wl.released)wl=await navigator.wakeLock.request('screen')}catch{}},skin=c=>{const L=$('play').classList;L.remove('pun','cgx','win','hell');if(c)L.add(c);$('stage').classList.toggle('party',c==='win');$('pads').hidden=c!=='win';$('stage').classList.remove('idle','over')},SK={pun:'pun',cg:'cgx',win:'win',hell:'hell'};
const buzz=p=>{try{navigator.vibrate?.(p)}catch{}};
// 一場的進度存在裝置裡，App 被系統關掉也能接著玩
const keepRun=()=>{try{const{i,rr,diff,secs,lim,pun,used,rest,re,rl,cg,cf,cd,cl,sv,ss,sg}=G;localStorage.setItem(RUN,JSON.stringify({at:Date.now(),i,rr,diff,secs,lim,pun,used,rest,re,rl,cg,cf,cd,cl,sv,ss,sg,end:G.end||0,st:G.st.map(s=>({v:s.v?s.v.id:'',m:s.m||'',pts:s.pts,base:s.base,tot:s.tot,n:s.n,back:s.back,plan:s.plan,no:s.no,p:s.p?{kind:'pun',done:true,ok:s.p.ok}:0,c:s.c?{kind:'cg',done:true,ok:s.c.ok}:0}))}))}catch{}};
const dropRun=()=>{try{localStorage.removeItem(RUN)}catch{}};
function lastRun(){try{const r=JSON.parse(localStorage.getItem(RUN));return r&&r.rl&&Date.now()-r.at<3*864e5&&DIFF[r.diff]&&(r.end||r.i>0&&r.i<r.st.length)?r:null}catch{return null}}

function begin(run){
 permit();
 if(run)G={...run,st:run.st.map(s=>({...s,v:s.v?byId(s.v)||pick(good())||null:null}))};
 else{if(S.auto)deal();G={i:0,diff:S.diff,secs:S.secs,pun:S.pun,lim:S.lim,rr:DIFF[S.diff].rr,rest:S.rp,re:S.re,rl:S.rl,cg:S.cg,cf:S.cf,cd:S.cd,cl:S.cl,sv:S.sv,ss:S.ss,sg:S.sg,used:[],st:slots.map(s=>{const v=slotVid(s);return{v:v?.bad?null:v,m:s.m||''}})};dropRun()}
 enterPlay();G.end?gate():intro(true);
}
function enterPlay(){$('play').hidden=false;$('home').inert=true;document.body.style.overflow='hidden';layout();wake()}
function home(){clearInterval(cd);cd=0;stop();sil?.pause();stopVid();shut();noFx();free(G?.fin?.ch);for(const s of G?.st||[])for(const x of[s,s.p,s.c])free(x?.ch);whole={};mode='home';G=null;try{wl?.release()}catch{}tok++;$('play').hidden=true;$('warn').hidden=true;skin('');held=false;layout();$('home').inert=false;document.body.style.overflow='';texts();drawAll()}
// 目前正在玩的東西：一般關卡、它後面的懲罰關卡(kind pun)、或中途插進來的突襲挑戰(kind cg)
const cur=()=>{if(G.fin)return G.fin;const s=G.st[G.i];return s.c&&s.c.live?s.c:s.p&&!s.p.done?s.p:s};
const nameOf=x=>TITLE[x.kind]||(x.kind==='cg'?'突襲挑戰':x.kind==='pun'?`懲罰關卡（第 ${G.i+1} 關）`:`第 ${G.i+1} / ${G.st.length} 關`);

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

const patRows=c=>[...new Set(c.parts.map(p=>p.pat))].slice(0,8).map(p=>p.own?'<p>照你自己打的節奏走。</p>':`<div class="pat"><span>${p.n}</span><div>${Array.from({length:p.len||16},(_,i)=>`<i${p.s.includes(i)?' class="on"':''}></i>`).join('')}</div></div>`).join('');
const bpms=c=>c.lo===c.hi?c.lo:c.lo+'–'+c.hi,pips=(got='')=>`<div class="pips"><span>休息點數</span>${Array.from({length:Math.min(12,Math.max(G.rest,3))},(_,i)=>`<i class="${i<G.rest?'':'o'}"></i>`).join('')}<b class="num">${G.rest}</b>${got?`<em>${got}</em>`:''}</div>`;

function intro(fresh){
 mode='intro';skin('');const s=G.st[G.i],D=DIFF[G.diff];
 if(fresh){free(s.ch);s.ch=compose(s.v,s.m,{D,p:G.st.length>1?G.i/(G.st.length-1):.5,secs:G.secs});s.n=s.ch.hits.length;s.r0=G.rest;
  if(s.plan==null)s.plan=!!G.cg&&R()<CHANCE[G.cf];
  const c=s.ch,B=c.bars.filter(t=>t>c.T0+(c.end-c.T0)*.18&&t<c.end-(c.end-c.T0)*.16);s.cgAt=s.plan&&!s.c&&B.length?pick(B):0;keepRun()}
 const c=s.ch,many=c.songs.length>1,got=G.got;G.got='';loadVid(s.v);
 show(`${big(`第 ${G.i+1} 關`)}
<div class="card cut vs">${thumb(s.v)}<span>${s.v?esc(s.v.name)+'<small class="way"></small>':'全息畫面'}</span></div>
<div class="card cut"><div class="facts"><div><span>音樂</span><b id="gn">${esc(c.songs[0].g.n)}</b></div><div><span>BPM</span><b class="num" id="gb">${bpms(c)}</b></div><div><span>要跟的拍</span><b class="num">${c.hits.length}</b></div></div>
${many?`<p>接著換：${c.songs.slice(1).map(x=>esc(x.g.n)).join('、')}</p>`:''}${patRows(c)}
<p class="small">亮色格是要跟的拍，一列是一小節。${many?'換歌前會重新數四拍。':''}</p></div>
<div class="card cut">${pips(got)}</div>
<div class="acts"><button class="go" id="bs">開始這一關</button><button id="bt">停止音樂</button><button id="br"${G.rr?'':' disabled'}>重抽節拍和音樂（剩 ${G.rr} 次）</button><button id="bq">回到設定</button></div>`);
 if(s.v)way();on('bs',run);on('bq',home);on('br',()=>{if(G.rr>0){G.rr--;stop();intro(true)}});
 const lab=()=>{const b=$('bt');if(b&&mode==='intro')b.textContent=seq?'停止音樂':'播放音樂'},hear=async w=>{const ok=await audio();if(w)await nap(w);const same=()=>ok&&mode==='intro'&&G?.st[G.i]===s&&s.ch===c&&!document.hidden;if(same()){await warm(c,c.T0).catch(()=>{});if(same())start(c,lab,{from:c.T0})}lab()};
 on('bt',()=>{if(seq){stop();lab()}else hear(0)});if(fresh)hear(calm?0:720);
 if(fresh&&!calm){const gn=$('gn'),gb=$('gb'),L=[...open().map(g=>g.n),...songsOn().map(x=>x.name)];let k=0;const z=setInterval(()=>{if(!gn.isConnected)return clearInterval(z);if(++k>11){clearInterval(z);gn.textContent=c.songs[0].g.n;gb.textContent=bpms(c)}else{gn.textContent=pick(L).slice(0,12);gb.textContent=60+Math.floor(R()*110)}},60)}
}

/* 懲罰關卡：單關失分超過門檻才會觸發，可以設成先問、直接進或關閉 */
function offer(){
 mode='offer';const s=G.st[G.i],D=DIFF[G.diff],lost=1000-s.base;skin('pun');
 show(`${big('懲罰關卡？')}<p>第 ${G.i+1} 關失分 ${lost}，超過 ${G.lim} 分的門檻。要不要進去，由你決定。</p>
<div class="card cut fate"><p><b>進去過關</b><span>${D.line} 分以上，拿回 ${Math.round(lost/2)} 分</span></p><p><b>進去沒過</b><span>再扣 100 分</span></p><p><b>不進去</b><span>失分照扣，沒有別的懲罰</span></p></div>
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
<div class="card cut fate"><p><b>過關</b><span>${D.line} 分以上，拿回 ${back} 分</span></p><p><b>沒過</b><span>再扣 100 分</span></p></div>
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
 s.hold={pos,vt:V.hidden?null:V.currentTime};s.cgAt=0;stop();halt();
 s.c={kind:'cg',live:true,v,miss:0,ch:compose(v,'',{D:k>3?{...H,lo:H.lo*1.06,hi:H.hi*1.06}:H,p:.6,secs:G.cl,wild:2})};warnCg();
}
function warnCg(){
 mode='warn';const s=G.st[G.i],c=s.c.ch;skin('cgx');buzz([80,60,80,60,200]);$('brest').className='no';$('brest').innerHTML='休息失效<small>按了就輸</small>';$('bmiss').innerHTML='掉拍<small>按了就輸</small>';$('pst').textContent='突襲挑戰';$('pinfo').textContent=`${c.songs[0].g.n}・${bpms(c)} BPM`;$('cnt').textContent=$('cue').textContent='';
 const w=$('warn');let k=5;w.innerHTML=`<i></i><div>${big('突襲挑戰')}<p>撐過 ${Math.round(c.end-c.T0)} 秒，一共 ${c.hits.length} 拍。<br>掉一拍就直接輸，休息鍵也別碰。</p><p class="way"></p><div class="n num">${k}</div></div><i></i>`;held=$('stage').classList.contains('turn');w.hidden=false;loadVid(s.c.v);layout();if(s.c.v)way();siren(4.6,1);
 clearInterval(cd);cd=setInterval(()=>{if(mode!=='warn')return clearInterval(cd);if(--k>0)w.querySelector('.n').textContent=k;else{clearInterval(cd);cd=0;run()}},900);
}
function askCg(){
 mode='ask';halt();const s=G.st[G.i],n=s.c.ch.hits.length;
 show(`${big('全跟上了？')}<p>突襲挑戰一共 ${n} 拍，只要掉過一拍就算輸。誠實回答。</p><div class="acts"><button class="go" id="by">全部跟上</button><button class="red" id="bn">有掉拍，認輸</button></div>`);
 on('by',()=>{s.c.live=false;s.c.ok=true;free(s.c.ch);delete s.c.ch;G.rest++;s.r0++;toast('突襲挑戰成功，加 100 分，休息點數 +1');again(s.hold.pos,s.hold.vt)});on('bn',()=>lose('突襲挑戰有掉拍'));
}
// 回到原本的關卡，先數四拍再接著打
async function again(pos,vt){
 const s=cur(),c=s.ch,my=++tok,b=$('bc')||$('by');if(pos<c.T0)pos=0;const o=pos?{from:pos,lead:4}:{};skin(SK[s.kind]);if(b)b.textContent='準備中…';
 if(!await audio()||my!==tok)return;await warm(c,pos).catch(()=>{});if(!G||my!==tok)return;
 if(vt!==undefined||c.film)film(s,vt);else if(!V.hidden&&!V.ended)V.play().catch(()=>{});
 if(c.film&&!V.hidden)o.t0=await roll(c,pos,pos?4*leadBeat(c,pos):0);if(!G||my!==tok)return;if(document.hidden){halt();return askPause(pos)}
 $('warn').hidden=true;sheet.hidden=true;mode='play';wake();layout();hp=c.hits.findIndex(h=>h.t>=pos-.01);if(hp<0)hp=c.hits.length;pp=0;$('pst').textContent=nameOf(s);
 start(c,after(s),o);if(s.rz&&pos<s.rz.to)restCue(s);hud(1);spin();
}

async function run(){
 clearInterval(cd);cd=0;const my=++tok,x=cur(),c=x.ch,cg=x.kind==='cg',b=$('bs');stop();wake();
 if(x.r0!=null)G.rest=x.r0;x.miss=0;x.rm=0;x.rz=null;for(const h of c.hits)h.r=0;   // 重來時把這次用掉的休息點數還回來
 $('pst').textContent=nameOf(x);$('cnt').textContent=$('cue').textContent='';film(x,x.fin?0:undefined);skin(SK[x.kind]);
 const wait=mode==='warn'?'warn':'load',back=()=>{halt();if(x.fin){G.end.hold=1;return gate()}cg?askPause():x.kind?punish(false):intro(false)};mode=wait;if(b&&c.au)b.textContent='準備中…';
 const ok=await audio();if(ok)await warm(c).catch(()=>{});if(!G||my!==tok)return;if(!ok)return back();
 const t0=c.film&&!V.hidden?await roll(c,0):0;if(!G||my!==tok)return;if(document.hidden)return back();
 $('warn').hidden=true;sheet.hidden=true;mode='play';layout();hp=pp=0;if(x.fin)setSky('ember');start(c,after(x),{t0});hud(1);spin();
}

/* 休息：這段時間的拍子自動算掉拍。沒點數或突襲挑戰時按到，直接輸 */
function rest(){
 if(mode!=='play'||!seq)return;const x=cur(),t=clock();if(x.fin)return x.kind==='hell'&&beg(x);if(x.kind==='cg')return lose('突襲挑戰時按了休息鍵');
 if(x.rz&&t<x.rz.to||t<seq.from)return;if(G.rest<1)return lose('休息點數用完了還按休息鍵');
 G.rest--;const a=Math.max(t,x.ch.T0-.2);x.rz={a,to:a+G.rl};for(const h of x.ch.hits)if(h.t>a&&h.t<=x.rz.to)h.r=1;buzz(30);restCue(x);hud(1);
}
function restCue(x){const s=seq,n=ac.currentTime,to=s.t0+x.rz.to;for(const q of s.q){q.c.gain.setTargetAtTime(.12,n,.02);q.c.gain.setTargetAtTime(1,Math.max(n,to-.05),.008)}
 const q={b:s.q[0].b,c:s.q[0].b};for(let i=3;i>=0;i--)if(to-i*.5>n)tone(to-i*.5,i?620:1240,i?.09:.3,.16,'square',q.b,{cut:3000})}
const miss=d=>{if(mode!=='play'||!seq)return;const x=cur();if(x.kind==='cg'){if(d>0)lose('突襲挑戰掉拍');return}if(d>0&&x.rz&&clock()<x.rz.to)return;x.miss=clamp(x.miss+d,0,x.ch.hits.filter(h=>!h.r).length);if(d>0){buzz(20);const m=$('mnum');m.classList.remove('hit');void m.offsetWidth;m.classList.add('hit');if(x.kind==='hell')jab(x)}hud(1)};
let hk='';function hud(force){
 const x=cur(),cg=x.kind==='cg',hl=x.kind==='hell',t=seq?clock():0,z=!!(x.rz&&t<x.rz.to),left=z?Math.ceil(x.rz.to-Math.max(t,x.rz.a)):0,none=cg||hl||!z&&G.rest<1,k=[cg,z,left,G.rest,x.miss,x.rm,x.kind,x.beg].join();if(k===hk&&!force)return;hk=k;
 $('brest').className=none?'no':z?'on':'';$('brest').innerHTML=hl?`求饒<small>${PLEA[(x.beg||0)%PLEA.length]}</small>`:cg?'休息失效<small>按了就輸</small>':z?`休息中 ${left}<small>漏拍自動算</small>`:none?'沒點數了<small>按了就輸</small>':`休息 ${G.rl} 秒<small>剩 ${G.rest} 點</small>`;
 $('bmiss').innerHTML=cg?'掉拍<small>按了就輸</small>':'掉拍 +1<small>漏一拍按一下</small>';$('bmiss').disabled=z;$('mnum').textContent=x.miss+(x.rm||0);$('bundo').hidden=cg;$('bundo').disabled=!x.miss;
}

function pause(){
 if(mode!=='play')return;const x=cur(),pos=seq?Math.max(seq.from,ac.currentTime-seq.t0):0;mode='pause';stop();ac.suspend();sil?.pause();halt();shut();setSky('');askPause(pos);
}
function askPause(pos=0){
 mode='pause';const x=cur(),cg=x.kind==='cg',pen=x.kind==='pun';$('warn').hidden=true;
 if(x.fin){const win=x.kind==='win';show(`${big(win?'暫停中':'想逃？')}<p>${win?`${TITLE.win}，已經打了 ${x.taps} 下。`:`${TITLE.hell}，目前又掉了 ${x.miss} 拍。`}</p><div class="acts"><button class="go" id="bc">${win?'繼續':'回去受罰'}</button><button id="bsk">${win?'直接收場':'投降，直接看結局'}</button><button id="bq">先離開，回到設定</button></div>`);
  x.at=pos;on('bc',()=>win?party(1):pos?again(pos):run());on('bsk',finish);return on('bq',()=>{ac?.resume();home()})}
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
 else{x.done=true;x.ok=b>=DIFF[G.diff].line;if(x.ok){s.back=Math.round((1000-s.base)/2);s.pts+=s.back}else s.pts=Math.max(0,s.pts-100);free(x.ch);delete x.ch}
 next();
}
function enter(){
 mode='enter';halt();const s=G.st[G.i],x=cur(),pen=x.kind==='pun',n=x.ch.hits.length,rm=x.rm=x.ch.hits.filter(h=>h.r).length,mx=n-rm,line=DIFF[G.diff].line,back=pen?Math.round((1000-s.base)/2):0,far=mx>250,plus=!pen&&s.c?.ok?100:0,nx=G.i+1<G.st.length?'記分，下一關':'記分，看總分';x.miss=Math.min(x.miss,mx);
 show(`${big('掉了幾拍？')}<p>${pen?'懲罰關卡':'這關'}一共 ${n} 拍，每掉一拍扣 ${(1000/n).toFixed(1)} 分。${rm?`休息時漏掉的 ${rm} 拍已經算進去，這裡只填你自己掉的。`:''}${x.miss?'已帶入你剛才按的次數，可以修改。':''}</p>
<div class="miss"><button id="im" aria-label="減一">−</button><input id="iv" class="num" type="number" inputmode="numeric" min="0" max="${mx}" value="${x.miss}" aria-label="自己掉拍的次數"><button id="ip" aria-label="加一">+</button></div>
<div class="quick"><button data-q="0">${rm?'沒再掉':'全中'}</button><button data-q="+${far?10:5}">+${far?10:5}</button><button data-q="+${far?50:10}">+${far?50:10}</button><button data-q="all">全掉</button></div>
<div class="card cut"><div class="facts" style="grid-template-columns:1.4fr 1fr 1fr"><div><span>${pen?'懲罰關卡得分':'本關得分'}</span><b class="num big" id="o1"></b></div><div><span>命中率</span><b class="num" id="o2"></b></div><div><span>過關線</span><b class="num">${line}</b></div></div>${rm?`<p>休息掉拍 ${rm}，加上自己掉的，一共 <b id="o4"></b> 拍。</p>`:''}${plus?'<p>突襲挑戰成功，已加 100 分。</p>':''}<p id="o3" role="status"></p></div>
<div class="acts"><button class="go" id="bn"></button><button id="bre">這關重來</button></div>`);
 const I=$('iv'),get=()=>clamp(Math.round(+I.value)||0,0,mx),upd=v=>{if(v!=null)I.value=clamp(v,0,mx);const m=get(),a=m+rm,b=rateOf(a,n),p=b+(a||pen?0:100)+plus,in_=!pen&&G.pun!=='off'&&1000-b>=G.lim;x.miss=m;$('o1').textContent=p;$('o2').textContent=Math.round(100*(1-a/n))+'%';if(rm)$('o4').textContent=a;
  $('o3').textContent=pen?(b>=line?`過關，拿回 ${back} 分，第 ${G.i+1} 關變成 ${s.pts+back} 分。`:`沒過，第 ${G.i+1} 關再扣 100 分，變成 ${Math.max(0,s.pts-100)} 分。`):in_?`失分 ${1000-b}，達到 ${G.lim} 分的門檻，${G.pun==='ask'?'可以選要不要進懲罰關卡。':'會直接進懲罰關卡。'}`:a===0?'零掉拍，加 100 分。':p>=line?'這關在過關線以上。':`這關低於過關線 ${line-p} 分，靠其他關補回來。`;
  $('bn').textContent=in_?(G.pun==='ask'?'記分':'記分，進懲罰關卡'):nx};
 I.addEventListener('input',()=>upd());I.addEventListener('focus',()=>I.select());I.addEventListener('blur',()=>upd(get()));
 on('im',()=>upd(get()-1));on('ip',()=>upd(get()+1));sheet.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const q=b.dataset.q;upd(q==='all'?mx:q[0]==='+'?get()+ +q:0)});
 on('bn',()=>{upd(get());settle()});on('bre',run);upd();
}
function next(){tok++;const s=G.st[G.i];free(s.ch);delete s.ch;G.i++;if(G.i<G.st.length){if(G.re&&G.i%G.re===0){G.rest++;G.got=`過 ${G.i} 關，+1`}intro(true)}else tally()}
