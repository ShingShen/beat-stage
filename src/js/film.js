/* ---------- 影片畫面 ----------
 V 是正在看的影片，U 躲在後面準備接手。
 影片原聲關卡的聲音由節拍引擎播，畫面要跟它對上。iPhone 只要在播放中改速度或跳轉，畫面就會頓一下，
 所以做法是先讓影片跑起來，量出它實際走到哪，再讓聲音和譜面去對它，之後就不再動它。
 需要換位置時(重複播放的接縫、落後太多)，讓 U 先在後面跑到對的地方，再整支換上來。 */
let V=$('vid'),U=$('vid2'),late=0,job=null,gap=[],chk=0,fixes=0,fresh=0,solo=0,hopAt=0,MID=0,held=false;   // late：按下播放到畫面真的動，要幾秒
const loadVid=(v,e=V)=>{if(v&&(e.dataset.id!==v.id||!e.getAttribute('src'))){e.dataset.id=v.id;e.dataset.n=0;e.src=v.url;e.load()}};
const halt=()=>{job=null;V.pause();U.pause()};
const stopVid=()=>{halt();U.hidden=true;for(const e of[V,U]){e.removeAttribute('src');e.load()}};
const demoOn=()=>{halt();$('demo').hidden=false;V.hidden=U.hidden=true;layout()};
// 趁手指剛按下，讓兩個影片元件都拿到播放許可，之後自動開始的關卡才播得動
const permit=()=>{for(const e of[V,U]){e.play().catch(()=>{});e.pause()}};
const shift=()=>S.lag/1000+(ac.outputLatency||0);

function film(x,at){ // 把影片放上來；at 是從哪一秒接續。影片原聲的起跑交給 roll
 const c=x.ch;halt();U.hidden=true;if(!x.v)return demoOn();
 $('demo').hidden=true;V.hidden=false;loadVid(x.v);V.loop=x.loop??!c.film;if(c.film)V.loop=false;V.muted=!!c.film||!(S.snd||x.loud);layout();if(c.film)return;
 const need=c.dur+6,seek=()=>{const d=isFinite(V.duration)?V.duration:x.v.dur,to=at??(S.rnd&&d>need?R()*(d-need):0);try{if(Math.abs(V.currentTime-to)>.05)V.currentTime=to}catch{}};if(V.readyState)seek();else V.addEventListener('loadedmetadata',seek,{once:true});
 V.defaultPlaybackRate=V.playbackRate=S.rate&&!c.own&&!x.fin?clamp(c.songs[0].bpm/110,.7,1.6):1;
 V.play().catch(()=>{V.muted=true;if(V.error)V.load();return V.play()}).catch(sorry);
}
const sorry=e=>{if(e?.name!=='AbortError'&&G){toast('這支影片播不了，改放全息畫面');demoOn()}};

// 停在第 s 秒，等到隨時可以播；讀太久就重讀一次
async function park(e,s,r){
 e.pause();for(let i=1;i<200&&e.readyState<1;i++){await nap(25);if(i===100)e.load()}if(e.readyState<1)throw Error('load');
 e.defaultPlaybackRate=r;if(e.playbackRate!==r)e.playbackRate=r;try{e.currentTime=Math.max(0,s)}catch{}
 for(let i=0;i<60&&(e.seeking||e.readyState<3);i++){await nap(25);if(i>24&&!e.seeking)break}
}
const launch=e=>Promise.race([e.play(),nap(1500)]);
// 影片動起來之後，量它和聲音時鐘的關係：影片秒數 = 回傳值 + r × 聲音時鐘
async function gauge(e,r,s){
 const a=[],T=performance.now();
 while(performance.now()-T<2000){
  await Promise.race([new Promise(requestAnimationFrame),nap(40)]);const m=e.currentTime;if(e.seeking||m<s+.03)continue;
  a.push(m-r*ac.currentTime);if(a.length<10)continue;const b=a.slice(-10).sort((x,y)=>x-y);if(b[9]-b[0]<.045||a.length>60)return b[5];
 }
 return null;
}
/* 影片原聲開場。from 是從譜面第幾秒開始，pre 是開始前先數幾秒。
 回傳譜面起點在聲音時鐘上的位置；回傳 0 代表譜面自己開始，影片時間到再接上 */
async function roll(c,from,pre=0){
 const r=c.rate,a=[...c.au].reverse().find(x=>x.t<=from)||c.au[0],src=t=>a.s+(t-a.t)*r,t1=from-pre,my=tok,old=()=>my!==tok;job=null;gap=[];chk=fixes=fresh=0;hopAt=-9;solo=solo>1?2:0;   // old：等待時又按了別的，這次就作廢
 try{
  for(let k=0,room=.6;k<2&&src(t1)>=room*r;k++){ // 前面還有畫面，就提早跑
   const s=src(t1)-room*r;await park(V,s,r);if(old())return 0;const t=ac.currentTime;try{await launch(V)}catch(x){if(old())return 0;if(k||x.name!=='AbortError')throw x;continue}   // 讀檔重來會打斷播放，再試一次
   const d=await gauge(V,r,s);if(old())return 0;if(d==null)break;
   late=clamp((s-d)/r-t,.01,.6);const t0=(a.s-d)/r-a.t-shift(),spare=t0+t1-ac.currentTime;if(spare>.06)return t0;room+=.4-spare;
  }
  // 影片的最開頭，前面沒東西可以先跑：停在第一格，時間到了再由 U 接手
  if(!late){ // 還不知道起播要多久，先在後面偷偷試一次
   try{loadVid(cur().v,U);U.muted=true;await park(U,0,r);if(old())return 0;const t=ac.currentTime;await launch(U);const d=await gauge(U,r,0);if(!old()&&d!=null)late=clamp(-d/r-t,.01,.6)}catch{}
   if(old())return 0;U.pause();late=late||.12;
  }
  const t=Math.max(a.t-a.s/r,t1+late+.5)+.04,p=Math.min(.6,src(t)/r,t-t1-late-.3);await park(V,src(t)-p*r,r);if(!old())plan(c,t,src(t),p);
 }catch(e){sorry(e)}
 return 0;
}
// 排一次換手：譜面第 t 秒時，畫面要在影片的第 s 秒；p 是提早幾秒在後面跑
function plan(c,t,s,p=Math.min(.6,s/c.rate)){
 const j=job={t,s,p,n:0,k:0};loadVid(cur().v,U);U.hidden=false;U.muted=true;U.loop=false;park(U,s-p*c.rate,c.rate).then(()=>1,()=>-1).then(n=>{if(job===j)j.n=n});
}
// 退路：第二支影片起不來(記憶體不夠之類)，就讓 V 自己跳過去，會頓一下但不會停住
function hop(c,now){job=null;hopAt=now;U.pause();try{V.currentTime=filmAt(c,now)+c.rate*.12}catch{}if(V.paused)V.play().catch(()=>{})}
// 每一格畫面檢查一次：該讓 U 起跑、該換上來，還是影片偏掉了
function reel(c,now){
 const j=job,r=c.rate;
 if(j){
  if(j.n===1&&now>=j.t-j.p-late){j.n=2;U.play().catch(()=>{if(job===j)j.n=-1})}
  else if(j.n===2&&now>=j.t-.01&&U.currentTime>j.s-j.p*r+.015){[V,U]=[U,V];V.style.zIndex=1;U.style.zIndex=0;U.pause();job=null;gap=[];chk=now+.25;fresh=j.fix?2:1;return}
  if(j.n<0||now>j.t+.5){ // 沒趕上：重排一次，再不行就不靠 U 了
   if(j.n<0||j.k||V.paused){solo++;hop(c,now)}else{const t=now+late+1.1;plan(c,t,filmAt(c,t));job.k=1}
  }
  return;
 }
 if(now<seq.from)return;   // 還在數拍
 if(now>c.end-1)return;if((solo||V.ended)&&Math.abs(V.currentTime-filmAt(c,now))>.35&&now-hopAt>1)hop(c,now);if(solo)return;
 const n=c.cuts.find(k=>k.t>now+.2);if(n&&n.t-now<5)return plan(c,n.t,n.s);
 if(now<chk||V.ended)return;chk=now+.2;if(V.paused)V.play().catch(()=>{});
 gap.push(V.currentTime-filmAt(c,now));if(gap.length<5)return;const m=gap.sort((x,y)=>x-y)[2];gap=[];
 if(fresh)late=clamp(late-m/r,.01,.6);                          // 換手時差多少，下次就提早或延後多少
 if(Math.abs(m)>(fresh===1?.055:.16)&&fixes<6){fixes++;const t=now+late+.9;plan(c,t,filmAt(c,t));job.fix=1}
 fresh=0;
}

/* ---------- 影片放多大、放哪裡 ----------
 影片鋪在最底層，按鈕和音軌疊在上面。橫式影片在直的手機上可以整個轉 90 度，畫面大三倍 */
const wide=()=>V.videoWidth>V.videoHeight*1.1;
const canTurn=()=>{const v=$('view'),w=v.offsetWidth,h=v.offsetHeight;return wide()&&h>w&&w<600&&matchMedia('(pointer:coarse)').matches};
/* 遊戲畫面(stage)和蓋在上面的面板(sheet、warn)各轉各的。遊戲畫面照影片的方向，趁面板還蓋著就先轉好；
 面板照你當時拿手機的方向(held)，打開之後就不變 */
function layout(){
 const v=$('view'),w0=v.offsetWidth,h0=v.offsetHeight,P=$('stage'),on_=!$('play').hidden,vid=on_&&!V.hidden,can=vid&&canTurn(),turn=can&&S.turn,flat=held&&h0>w0;
 const put=(e,t)=>{const W=t?h0:w0,H=t?w0:h0;e.classList.toggle('turn',t);e.classList.toggle('low',W>H&&H<500);e.style.cssText=t?`width:${W}px;height:${H}px;transform:translateX(${w0}px) rotate(90deg)`:''};
 document.body.classList.toggle('turned',on_&&(sheet.hidden&&$('warn').hidden?turn:flat));if(!on_)return;put(P,turn);put(sheet,flat);put($('warn'),flat);put(FX,sheet.hidden&&$('warn').hidden?turn:flat);
 const W=turn?h0:w0,H=turn?w0:h0,q=getComputedStyle(v),[t,r,b,l]=['Top','Right','Bottom','Left'].map(k=>parseFloat(q['padding'+k])||0),[st,sr,,sl]=turn?[r,b,l,t]:[t,r,b,l];
 const top=$('hd').offsetHeight-12,bot=$('lane').offsetTop;MID=(top+bot)/2;$('cnt').style.inset=`${top}px 0 ${Math.max(0,H-bot)}px`;
 const a=V.videoWidth,z=V.videoHeight;let more=false;
 if(vid&&a&&z){
  const land=W>H,fit=Math.min((land?W-sl-sr:W)/a,H/z),fill=Math.min(Math.max(W/a,H/z),fit*2),k=S[wide()?'fw':'fp']?fill:fit,w=a*k,h=z*k;more=fill>fit*1.04;
  const x=land&&w<=W-sl-sr?clamp((W-w)/2,sl,W-sr-w):(W-w)/2,y=land||h>H-st?(H-h)/2:h<=bot-top?MID-h/2:clamp(MID-h/2,st,H-h);
  for(const e of[V,U])Object.assign(e.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
 }
 $('bturn').hidden=!can;$('bturn').textContent=turn?'轉直':'轉橫';$('bzoom').hidden=!more;$('bzoom').textContent=S[wide()?'fw':'fp']?'完整':'放大';size();
}
// 影片的方向和現在拿手機的方向不同時，先提醒一聲
function way(){const to=canTurn()&&S.turn;for(const e of document.querySelectorAll('.way'))e.textContent=to===held?'':to?'這是橫式影片，開始後把手機轉橫':'這是直式影片，把手機轉回直的'}
for(const e of[V,U]){
 for(const k of['loadedmetadata','resize'])e.addEventListener(k,()=>{if(e===V){way();layout()}});
 e.addEventListener('error',()=>{const n=+e.dataset.n;if(e.getAttribute('src')&&n<2){e.dataset.n=n+1;setTimeout(()=>{if(e.error)e.load()},250)}});   // 讀取出錯先重讀，最多兩次
}
