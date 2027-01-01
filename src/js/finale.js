/* ---------- 最終舞台 ----------
 全部打完先報分數：平均過線就登上勝利舞台(win)，沒過就掉進地獄舞台(hell)。直接輸不看分數，直接掉下去。
 勝利舞台播自己選的影片，想怎麼打就怎麼打；地獄舞台是最快最密的拍子，一路到底。
 G.end 是這一場的結果，會存起來，中途被關掉也能接著玩；G.fin 是正在進行的舞台。 */
const TITLE={win:'勝利舞台',hell:'地獄舞台'};

// 一整首照順序放，放完從頭再來。it 是空的就只算長度，聲音讓影片自己出
function tape(it,secs){
 const au=[],d=it?it.dur||it.map?.dur||0:0,m=it?.map,v=m?clamp(Math.min(.16/(m.rms||.16),1.3/(m.pk||1)),.2,2.2):1;
 if(d>1)for(let t=0;t<secs;t+=d)for(let s=0;s<d&&t+s<secs;s+=30)au.push({it,t:t+s,s,d:Math.min(30.012,d-s),r:1,v,fi:s?.012:.03,fo:s+30<d?.012:.3});
 return{songs:[{g:{n:it?it.name:'影片原聲'},bpm:0,t:0}],ev:[],hits:[],parts:[],bars:[],counts:[],cuts:[],au,T0:0,end:secs,dur:secs,look:2.4,lo:0,hi:0,own:it||1};
}
// 譜面長度只能是整數小節，還要加上數拍，所以做完量一次，太長就縮短重做，讓它在影片結束前收尾
const fit=(len,f)=>{let s=len,c;for(let i=0;i<6;i++){c=f(s);if(!c||c.end<=len)break;s-=c.end-len+.4}return c};
// 選影片、算長度、準備音樂。影片太短就重複到 20 秒(勝利)或 30 秒(地獄)
function cast(k){
 const win=k==='win',s=win?wslot:hslot,own=good(win?'w':'h'),pin=byId(s.pin),v=s.pin==='demo'?null:pin&&!pin.bad?pin:pick(own.length?own:good())||null,
  d=v?.dur||0,set=win?S.wlen:S.hlen,n=d?Math.max(1,Math.ceil((win?20:30)/d-.05)):0,whole=!set&&n===1,len=Math.min(set||n*d||60,win?1e9:FMAX),song=byId(s.m),
  x={kind:k,fin:1,v,len,whole,loop:!whole,miss:0,t:0,taps:0,run:0,best:0,last:0,ring:[],said:0,jab:0};
 if(win){
  x.loud=!!v&&(!s.m||s.m==='own')&&v.ms!=='mute';
  x.ch=x.loud?tape(null,len):song&&!song.bad?tape(song,len):makeChart({D:DIFF[1],secs:clamp(len,24,180),gen:pick(GEN.filter(g=>g.c===10))});
 }else{
  const make=f=>whole?fit(len-.3,f):f(len),fast=DIFF[3].px;let c=null;
  if(s.m==='own'&&hasBeat(v)){c=songChart({it:v,D:HELL,secs:len,head:true,tag:'影片原聲'});if(c){c.film=true;c.rate=1}}
  else if(playable(song)){c=make(secs=>songChart({it:song,D:HELL,secs,rate:fast,head:true}));if(c)c.rate=fast}
  x.ch=c||make(secs=>makeChart({D:HELL,secs,wild:3}));x.ch.rate=x.ch.rate||1;
 }
 return x;
}

/* 這一場打完了：記戰績，決定去哪裡。why 是直接輸的原因 */
function tally(why=''){
 stop();halt();shut();const D=DIFF[G.diff],T=G.st,d=new Date(),z=n=>String(n).padStart(2,'0'),avg=Math.round(T.reduce((a,s)=>a+(s.pts||0),0)/T.length),win=!why&&avg>=D.line;
 for(const s of T)for(const x of[s,s.p,s.c])if(x?.ch){free(x.ch);delete x.ch}
 S.log=[{t:`${d.getMonth()+1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`,d:why?`${D.n}，倒在第 ${G.i+1} 關`:`${D.n} ${T.length} 關`,a:avg,w:win?1:0,x:why?1:0},...S.log].slice(0,8);save();
 G.end={kind:win?'win':'hell',avg,why,i:G.i};keepRun();gate();
}
const lose=why=>{buzz([200,80,400]);tally(why)};
function trial(k){permit();G={i:0,diff:S.diff,rest:0,rl:S.rl,used:[],st:[],end:{kind:k,trial:1,avg:0,why:'',i:0}};enterPlay();gate()}

/* 過場：正常打完先報分數，直接輸就直接往下掉。時間到自己進場 */
async function gate(){
 mode='gate';stop();halt();shut();noFx();clearInterval(cd);const e=G.end,k=e.kind,win=k==='win',D=DIFF[G.diff],quick=!!(e.why||e.trial),my=++tok,old=()=>my!==tok||mode!=='gate',x=G.fin=cast(k),far=Math.abs(e.avg-D.line),word=e.why?'直接輸':e.trial?TITLE[k]:'最終結算';let at=0;
 $('warn').hidden=true;skin(quick?k:'');
 show(`<h2 class="gx${quick&&!win?' sink':''}" data-t="${word}">${word}</h2>${quick?`<p>${e.why?`第 ${e.i+1} 關，${esc(e.why)}。整場到此為止。`:'試玩，不計分。'}</p>`
  :`<div class="tal"><b class="num" id="tn">0</b><span>平均分數<br>過關線 ${D.line}</span></div><div class="tb" style="--l:${D.line/11}%" aria-hidden="true">${G.st.map((s,i)=>`<i class="${s.pts>=D.line?'':'no'}" style="--h:${clamp(s.pts/11,1,100)}%;--t:${(i/G.st.length*.9).toFixed(2)}s"></i>`).join('')}<u></u></div><p id="tv" class="tv" role="status"></p>`}
<div class="card cut vs" id="gc"${quick?'':' style="visibility:hidden"'}>${thumb(x.v,win?'':'r')}<span><b class="pl">${TITLE[k]}</b>${x.v?esc(x.v.name):'全息畫面'}<small class="way"></small></span></div>
<p class="cap"></p><div class="acts"><button class="go" id="bs">${!quick?'直接進場':win?'馬上登場':'馬上掉下去'}</button></div>`,'gate');
 loadVid(x.v);if(x.v)way();on('bs',()=>{if(!old())takeStage()});
 cd=setInterval(()=>{if(old())return;const b=$('bs'),n=Math.ceil((at-performance.now())/1000);if(!b||!at)return;if(e.hold)b.textContent=win?'登上舞台':'掉下去';else if(n<1)takeStage();else b.textContent=`${win?'馬上登場':'馬上掉下去'}（${n}）`},120);
 const ok=await audio();if(old())return;if(ok)preload(k[0]);
 if(!quick){ // 分數從 0 跑上來
  if(ok)start(SCENE.count());const T=performance.now(),run=()=>{if(old())return;const p=calm?1:clamp((performance.now()-T)/1450,0,1);$('tn').textContent=Math.round(e.avg*(1-(1-p)**3));if(p<1)requestAnimationFrame(run)};run();await nap(calm?500:1600);if(old())return;
  $('tn').textContent=e.avg;$('tv').textContent=win?far?`超過過關線 ${far} 分，上勝利舞台。`:'剛好踩在過關線上，上勝利舞台。':`差 ${far} 分，掉進地獄舞台。`;$('tv').classList.add('on');$('gc').style.visibility='';skin(k);
 }
 at=performance.now()+3900;if(win){confetti(70);setSky('win')}else setSky('fall');if(ok)start(SCENE[win?'crown':'drop'](e.why));
 await nap(win?750:e.why?1300:900);if(old())return;const d=await say(win?'w_in':e.why?'h_dead':'h_in',1);if(!old()&&d)at=Math.max(at,performance.now()+d*1000+500);
}
const takeStage=()=>{shut();setSky('');G.fin.kind==='win'?party():run()};
const after=x=>x.kind==='cg'?askCg:x.fin?finish:enter;

/* ---------- 勝利舞台：自己打節奏 ---------- */
// 每一種鼓：名稱、顏色、聲音。最後一個是直接點影片，點得越高，鼓聲越高。每種都疊一層清脆的敲擊，手機喇叭才聽得清楚
const DRUM=[['大鼓','#ffb700',(t,q)=>{KICK.tight(t,q);tone(t,104,.34,.4,'sine',q.b,{to:48});tone(t,620,.13,.5,'square',q.b,{cut:2200,to:170});hiss(t,.045,.8,'bandpass',1300,q.b)}],
 ['小鼓','#19f0e0',(t,q)=>{hiss(t,.2,.66,'bandpass',1900,q.b);hiss(t,.09,.34,'highpass',4200,q.b);tone(t,250,.11,.42,'triangle',q.b,{to:175});SNARE.clap(t,q,.9)}],
 ['鈸','#ffffff',(t,q)=>{hiss(t,1.1,.24,'highpass',5200,q.b);hiss(t,.4,.22,'bandpass',6800,q.b);ride(t,q,1.8)}],
 ['歡呼','#ff5c9d',(t,q,f,x)=>{if(t-(x.woo||-9)>.4){x.woo=t;cheer(t,q,.9,1.7)}claps(t,q,1.1,.3)}],
 ['','#ffe27a',(t,q,f)=>{tone(t,f,.2,.24,'sine',q.b,{to:f*.7});tone(t,f*3.2,.14,.42,'triangle',q.b,{to:f*2.2});hiss(t,.03,.6,'bandpass',1700,q.b)}]];
let pb=null;const padBus=()=>{if(pb?.ac!==ac){const b=ac.createGain(),d=drive(),l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=2600;d.connect(l);l.connect(b);b.connect(fxb);pb={ac,b,d,c:b}}return pb};
async function party(back){ // back：從暫停回來
 clearInterval(cd);cd=0;const x=G.fin,my=++tok,old=()=>!G||my!==tok,b=$('bs')||$('bc');stop();wake();mode='load';if(b)b.textContent='準備中…';
 const ok=await audio();if(old())return;if(ok)await warm(x.ch,x.at||0).catch(()=>{});if(old())return;if(!ok||document.hidden){G.end.hold=1;return back?askPause(x.at||0):gate()}
 if(!back)film(x,0);else if(!V.hidden&&!V.ended)V.play().catch(()=>{});
 $('pst').textContent=TITLE.win;$('cnt').textContent=$('cue').textContent='';skin('win');$('warn').hidden=true;sheet.hidden=true;mode='play';layout();
 const song=at=>start(x.ch,()=>{if(mode==='play'&&G?.fin===x)song(0)},{quiet:1,from:at});if(x.ch.ev.length||x.ch.au.length)song(x.at||0);
 x.pn=0;x.last=performance.now()/1000;spin();if(back)return;
 const t=ac.currentTime,q=padBus();cheer(t,q,.9,2.6);claps(t+.2,q,.8,1.6);confetti(80);await nap(600);if(!old())say('w_go');
}
function hit(p,px,py){
 const x=G?.fin;if(mode!=='play'||x?.kind!=='win')return;if(x.loud&&V.muted){V.muted=false;if(V.paused)V.play().catch(()=>{})}   // 手機沒讓影片自動出聲的話，碰一下就打開
 if(ac.state!=='running')ac.resume().catch(()=>{});const n=performance.now()/1000,q=padBus(),f=110+190*(1-clamp(py/(FH||1),0,1));DRUM[p][2](ac.currentTime,q,f,x);buzz(12);
 x.run=n-x.last<1.1&&x.taps?x.run+1:1;x.taps++;x.best=Math.max(x.best,x.run);x.last=n;x.ring.push({t:n,p});if(x.ring.length>70)x.ring.shift();$('stage').classList.remove('idle');spark(px,py,9,[DRUM[p][1],'#fff']);
 if([16,40,80].includes(x.run)||x.run>80&&x.run%60===0){cheer(ac.currentTime,q,1,2.4);claps(ac.currentTime,q,.9,1.6);confetti(50);say('w_'+(x.said++%4+1))}
}
// 手指的位置換成畫布上的位置；畫面轉橫時，座標也要跟著轉
const spot=e=>$('fx').classList.contains('turn')?[e.clientY,$('view').offsetWidth-e.clientX]:[e.clientX,e.clientY];
$('stage').addEventListener('pointerdown',e=>{if(mode!=='play'||G?.fin?.kind!=='win')return;const b=e.target.closest('button');if(b&&!b.dataset.p)return;const[x,y]=spot(e);hit(b?+b.dataset.p:4,x,y);if(b){b.classList.add('on');setTimeout(()=>b.classList.remove('on'),110)}});
$('pads').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&!e.detail)hit(+b.dataset.p,FW/2,FH*.8)});   // 用鍵盤按
function revel(){ // 每一格畫面。音軌反過來跑：自己打的拍子從右邊出發，一路往左留下來
 const x=G.fin,n=performance.now()/1000,K=SKIN.win,vid=!V.hidden;x.t+=vid&&(V.paused||V.readyState<3)?0:Math.min(.25,n-(x.pn||n));x.pn=n;
 if(vid&&V.paused&&!V.ended&&n-(x.kick||0)>1){x.kick=n;V.play().catch(()=>{})}
 if(x.whole&&vid?V.ended||x.t>x.len+5:x.t>=x.len)return finish();
 const p=x.taps?Math.exp(-(n-x.last)/.13):0,y=H/2+4,hx=W-clamp(W*.13,42,110),sp=hx/3.4,rad=Math.min(H*.25,20),left=Math.max(0,x.len-(x.whole&&vid?V.currentTime:x.t));
 X.clearRect(0,0,W,H);X.fillStyle=K.bg+(vid?'a0':'c8');X.fillRect(0,0,W,H);X.fillStyle=K.bar;X.fillRect(0,y-1.5,W,3);for(let q=hx-(n*2%1)*sp/2;q>0;q-=sp/2)X.fillRect(q-1,10,1.5,H-16);
 for(const h of x.ring){const d=n-h.t,q=hx-d*sp;if(q<-rad)continue;const c=DRUM[h.p][1],r=rad*[1,.8,.72,.92,.7][h.p]*(1+Math.exp(-d/.09)*.5);X.globalAlpha=clamp(q/90,.15,1);X.fillStyle=c+'30';dia(X,q,y,r+6);X.fill();X.fillStyle=c;dia(X,q,y,r);X.fill();X.fillStyle=K.bg;dia(X,q,y,r*.34);X.fill()}
 X.globalAlpha=1;X.fillStyle=K.glow;dia(X,hx,y,rad+12+p*14);X.fill();brackets(hx,y,rad+9+p*6,p>.35?'#fff':K.ring);
 txt('cue',x.run>7&&n-x.last<1.1?`連打 ${x.run}`:x.taps?'想怎麼打就怎麼打':'點下面的鼓，或直接點影片');txt('pinfo',`自己打了 ${x.taps} 下・剩 ${mmss(Math.ceil(left))}`);$('prog').firstChild.style.transform=`scaleX(${clamp(1-left/x.len,0,1).toFixed(4)})`;
 $('glow').style.opacity=(.5+p*.5).toFixed(2);$('stage').classList.toggle('idle',n-x.last>5);if(!DM.hidden)tunnel(n,p,K);   // 五秒沒打，按鈕就變淡，專心看影片
}

/* ---------- 地獄舞台：譜面和判定跟一般關卡一樣，多了她的嘲笑 ---------- */
let mock=[];
function abyss(x,now,pulse){
 $('glow').style.opacity=(.7+pulse*.3).toFixed(2);const c=x.ch;if(x.next==null)x.next=c.T0+1;if(now<x.next||now>c.end-4.5)return;
 if(!mock.length)mock=shuffle([1,2,3,4,5,6,7,8]);say(x.said++?'h_'+mock.pop():'h_go');x.next=now+8+R()*4;
}
function jab(x){const t=clock();if(t<x.jab)return;x.jab=t+6;x.next=Math.max(x.next||0,t+6);say(pick(['h_m1','h_m2']))}
const PLEA=['沒有用','大聲一點','還是沒用','再求也一樣'];
function beg(x){x.beg=(x.beg||0)+1;buzz(30);say('h_lol');x.next=Math.max(x.next||0,clock()+5);hud(1)}

/* ---------- 結局 ---------- */
const CROWN=`<svg class="crown" viewBox="0 0 120 74" aria-hidden="true"><g><path d="M8 62 2 16l28 20L60 4v58z"/><path d="M8 66h52v8H12z"/></g><g><path d="M60 4l30 32 28-20-6 46H60z"/><path d="M60 66h52l-4 8H60z"/></g></svg>`;
function rows(D){ // 每一關的分數，想看再展開
 const e=G.end,T=G.st.map((s,i)=>{const hit=e.why&&e.i===i;if(s.pts==null&&!hit)return'';const x=[s.c?.ok&&'突襲挑戰成功 +100',hit&&e.why,s.p?.done&&(s.p.ok?`懲罰關卡過關，拿回 ${s.back} 分`:'懲罰關卡沒過 −100'),s.no&&'沒進懲罰關卡'].filter(Boolean);
  return `<div class="rs${hit?' dead':''}"><span>第 ${i+1} 關</span><div><i style="width:${hit?0:Math.min(100,s.pts/11)}%"></i><u style="left:${D.line/11}%"></u></div><span class="num">${hit?'✕':s.pts}</span>${x.length?`<small>${esc(x.join('，'))}</small>`:''}</div>`}).join('');
 return T?`<details><summary class="btn">每一關的分數</summary><div class="card cut">${T}<p class="small">亮線是過關線。</p></div></details>`:'';
}
async function finish(){
 const x=G.fin,e=G.end,win=x.kind==='win',D=DIFF[G.diff],my=++tok,old=()=>my!==tok||mode!=='end';stop();halt();shut();noFx();mode='end';if(!e.trial)dropRun();free(x.ch);skin(x.kind);$('stage').classList.add('over');let k=0;
 const info=[e.trial?'':e.why?`直接輸：${e.why}`:`平均 ${e.avg} 分，過關線 ${D.line}`,win?x.taps?`自己打了 ${x.taps} 下，最長連打 ${x.best}`:'':x.miss?`在地獄又掉了 ${x.miss} 拍`:''].filter(Boolean);
 show(`${CROWN}<h2 class="end" aria-label="${win?'YOU WIN':'GAME OVER'}">${(win?['YOU','WIN']:['GAME','OVER']).map((w,j)=>`<span style="--w:${j}">${[...w].map(c=>`<b style="--i:${k++}">${c}</b>`).join('')}</span>`).join('')}</h2><p class="cap"></p>
${info.length?`<p class="res">${info.map(esc).join('<br>')}</p>`:''}<div class="acts"><button class="go" id="bag">${e.trial?'再試一次':'再玩一場'}</button><button id="bq">回到設定</button></div>${rows(D)}`,win?'win':'hell');
 on('bq',home);on('bag',()=>{if(e.trial)return trial(x.kind);stop();shut();deal();begin()});
 const ok=await audio();if(old())return;if(ok)start(SCENE[win?'win':'over']());if(win){confetti(90);setSky('win')}else setSky('ember');
 await nap(win?1700:1900);if(old())return;const d=await say(win?'w_yw':'h_go2',1);await nap(d*1000+(win?250:450));if(!old())say(win?'w_end':'h_end',1);
}
