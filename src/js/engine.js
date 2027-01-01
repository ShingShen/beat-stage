/* ---------- 音訊引擎：全部即時合成 ---------- */
let ac,mus,cue,sng,nz,sil,vox,fxb,dk=[],seq=null,stale=false,hs='';   // hs：設定頁正在播什麼（曲風代號或 sync）
// iPhone 靜音模式會關掉網頁合成音；同時循環一段無聲音檔，聲音就會走一般媒體喇叭
function speaker(){
 if(!sil){const n=80000,b=new Uint8Array(44+n).fill(128),d=new DataView(b.buffer),w=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
  w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);
  sil=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));sil.loop=true;sil.setAttribute('playsinline','')}
 sil.play().catch(()=>{});
}
function rig(){ // 總輸出：增益 → 壓縮 → 柔性限幅
 const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.knee.value=8;c.ratio.value=10;c.attack.value=.004;c.release.value=.14;const m=ac.createGain(),lim=ac.createWaveShaper(),k=new Float32Array(1025);for(let i=0;i<1025;i++)k[i]=Math.tanh((i/512-1)*1.25)/Math.tanh(1.25)*.96;lim.curve=k;m.gain.value=2.6;m.connect(c);c.connect(lim);lim.connect(ac.destination);
 mus=ac.createGain();cue=ac.createGain();fxb=ac.createGain();fxb.connect(m);   // fxb：自己打的鼓和歡呼
 const a=ac.createGain(),b=ac.createGain(),p=ac.createGain();mus.connect(a);a.connect(m);cue.connect(p);p.connect(m);dk=[[a,.18],[b,.18],[p,.45]];   // dk：講話時要先壓低的三條路
 vox=ac.createGain();const vl=ac.createDynamicsCompressor();vl.threshold.value=-5;vl.knee.value=3;vl.ratio.value=14;vl.attack.value=.002;vl.release.value=.1;vox.connect(vl);vl.connect(ac.destination);
 // 自己的歌走另一條乾淨的路，只在快爆音時壓一下
 sng=ac.createGain();const l=ac.createDynamicsCompressor();l.threshold.value=-3;l.knee.value=0;l.ratio.value=20;l.attack.value=.002;l.release.value=.09;sng.connect(b);b.connect(l);l.connect(ac.destination);
 nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;
}
async function audio(){
 speaker();
 if(ac&&stale){ac.onstatechange=null;ac.close().catch(()=>{});ac=null}
 if(!ac){
  try{navigator.audioSession.type='playback'}catch{}
  ac=new (window.AudioContext||window.webkitAudioContext)();rig();
  ac.onstatechange=()=>{if(mode!=='play'||ac.state==='running')return;ac.resume().catch(()=>{});setTimeout(()=>{if(mode==='play'&&ac.state!=='running')pause()},400)};
 }
 vol();await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
 const ok=ac.state==='running';stale=!ok;if(!ok)toast('聲音被瀏覽器擋住了，再點一次按鈕');return ok;
}
const vol=()=>{if(ac){mus.gain.value=(S.mv/100)**2*.9;cue.gain.value=(S.cv/100)**2*.75;sng.gain.value=(S.mv/100)**2*1.35;fxb.gain.value=(S.mv/100)**2*.95;vox.gain.value=(S.vv/100)**2*1.15}};
const hz=m=>440*2**((m-69)/12);
// 一個音：cut 低通、ct 低通滑到、bp 帶通、to 音高滑到、det 失諧、vib/vr 顫音深度與速度、wob 低通搖擺速度、hold 持續音
function tone(t,f,d,g,w,dst,{cut,ct,bp,to,det,vib,vr=5.6,wob,hold,a=.004}={}){
 const o=ac.createOscillator(),v=ac.createGain(),e=t+d;o.type=w;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+Math.min(d,.12));if(det)o.detune.value=det;
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+a);if(hold)v.gain.setValueAtTime(g,Math.max(t+a+.001,e-.07));v.gain.exponentialRampToValueAtTime(.0001,e);
 const lfo=(rate,depth,to)=>{const l=ac.createOscillator(),k=ac.createGain();l.frequency.value=rate;k.gain.value=depth;l.connect(k);k.connect(to);l.start(t);l.stop(e+.03)};
 if(vib)lfo(vr,vib,o.detune);
 if(cut||bp){const l=ac.createBiquadFilter();l.type=bp?'bandpass':'lowpass';l.frequency.setValueAtTime(bp||cut,t);if(bp)l.Q.value=1.6;if(ct)l.frequency.exponentialRampToValueAtTime(ct,t+Math.min(d*.6,.14));if(wob){l.Q.value=7;lfo(wob,cut*.8,l.frequency)}o.connect(l);l.connect(v)}else o.connect(v);
 v.connect(dst);o.start(t);o.stop(e+.03);
}
function hiss(t,d,g,type,f,dst){
 const s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=nz;b.type=type;b.frequency.value=f;
 v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(v);v.connect(dst);s.start(t,R()*.5,d+.02);
}
/* 樂器：q.b 乾淨聲道、q.d 破音聲道、q.c 節拍提示聲道 */
const KICK={soft:(t,q)=>tone(t,120,.2,.45,'sine',q.b,{to:50}),tight:(t,q)=>{tone(t,130,.09,.36,'sine',q.b,{to:56});hiss(t,.012,.11,'bandpass',2800,q.b)},hard:(t,q)=>{tone(t,210,.26,.5,'sine',q.d,{to:52});hiss(t,.012,.2,'bandpass',2600,q.b)},taiko:(t,q)=>{tone(t,124,.4,.46,'sine',q.b,{to:54});hiss(t,.05,.18,'lowpass',600,q.b)}};
const SNARE={clap:(t,q,g)=>{for(const d of[0,.011,.023])hiss(t+d,d>.02?.13:.02,.34*g,'bandpass',1250,q.b)},brush:(t,q,g)=>hiss(t,.11,.2*g,'bandpass',3200,q.b)};
const kick=(t,q,w)=>w?KICK[w](t,q):(tone(t,150,.26,.75,'sine',q.b,{to:44}),hiss(t,.01,.1,'bandpass',2400,q.b)),
 snare=(t,q,g=1,w)=>w?SNARE[w](t,q,g):(hiss(t,.16,.32*g,'bandpass',1900,q.b),tone(t,210,.09,.2*g,'triangle',q.b)),
 hat=(t,q,o,g=1)=>hiss(t,o?.17:.04,(o?.13:.11)*g,'highpass',7500,q.b),ride=(t,q,g=1)=>{hiss(t,.3,.07*g,'highpass',8800,q.b);tone(t,3150,.12,.012*g,'triangle',q.b)},shak=(t,q,g=1)=>hiss(t,.05,.1*g,'bandpass',6200,q.b),
 rim=(t,q)=>tone(t,860,.05,.2,'triangle',q.b,{to:640}),tom=(t,q,f)=>{tone(t,f,.2,.34,'sine',q.b,{to:f*.7});hiss(t,.02,.08,'bandpass',1500,q.b)},
 bell=(t,q,hi,w)=>{if(w==='gong'){tone(t,hi?820:392,hi?.14:.6,hi?.09:.13,'square',q.b,{bp:hi?1900:900,to:hi?760:372});hiss(t,hi?.1:.35,hi?.09:.07,'bandpass',hi?4600:1700,q.b)}else{tone(t,562,.1,.05,'square',q.b,{cut:3200});tone(t,845,.1,.04,'square',q.b,{cut:3200})}},
 crash=(t,q)=>hiss(t,.9,.14,'highpass',5200,q.b),
 tick=(t,q,hi)=>{tone(t,hi?1500:1080,.075,.42,'triangle',q.c,{to:hi?1100:760});hiss(t,.022,.24,'highpass',2600,q.c)};
// 音色 (時間,頻率,長度,音量,輸出,是否持續)
const duo=(w,c,det,o)=>(t,f,d,g,q,l)=>{for(const x of det)tone(t,f,d,g/det.length,w,q,{cut:c,det:x,hold:l,...o})};
const VOICE={
 bell:(t,f,d,g,q)=>{const l=Math.max(d,.55);tone(t,f,l,g,'sine',q);tone(t,f*2.76,l*.4,g*.35,'sine',q);tone(t,f*5.4,.1,g*.16,'sine',q)},
 key:(t,f,d,g,q,l)=>{const e=Math.max(d,.4);tone(t,f,e,g,'triangle',q,{cut:2400,hold:l,a:l?.03:.004});tone(t,f*2,e*.5,g*.28,'sine',q);tone(t,f*7,.06,g*.1,'sine',q)},
 pluck:(t,f,d,g,q)=>{tone(t,f,.32,g,'triangle',q,{a:.002});tone(t,f,.08,g*.5,'sawtooth',q,{cut:2800,a:.002})},
 gtr:(t,f,d,g,q)=>{tone(t,f,clamp(d,.16,.34),g*.7,'sawtooth',q,{cut:3000,ct:1100,a:.003});tone(t,f,.26,g*.5,'triangle',q)},
 organ:(t,f,d,g,q)=>{tone(t,f,d,g*.6,'sine',q,{hold:1,a:.008});tone(t,f*2,d,g*.4,'sine',q,{hold:1,a:.008});tone(t,f*3,d,g*.2,'sine',q,{hold:1,a:.008})},
 brass:duo('sawtooth',800,[-6,6],{ct:2800,a:.022,hold:1}),str:duo('sawtooth',2000,[-8,8],{a:.035,hold:1}),super:duo('sawtooth',4400,[-13,0,13]),
 cow:(t,f,d,g,q)=>{tone(t,f,.24,g*.6,'square',q,{cut:4200,a:.002});tone(t,f*1.5,.15,g*.4,'square',q,{cut:4200,a:.002})},
 suona:(t,f,d,g,q)=>{tone(t,f,d,g*.85,'sawtooth',q,{bp:1500,a:.018,vib:16,hold:1});tone(t,f*2,d,g*.2,'square',q,{cut:3800,a:.018,vib:16,hold:1})}};
const VG={sine:.93,triangle:1.1,square:.75,sawtooth:1.22,bell:.82,pluck:1.08,gtr:1.14,organ:.42,brass:.55,str:.57,super:1.53,cow:1.27,suona:.58};   // 各音色的響度校正，讓換樂器時主旋律和和弦維持差不多大聲
const play=(t,m,d,g,w,q,l)=>{const f=hz(m);g*=VG[w]||1;VOICE[w]?VOICE[w](t,f,d,g,q,l):tone(t,f,d,g,w,q,{cut:l?1200:3200,hold:l,a:l?.08:.004})};
function bass(t,m,d,w,q,beat){ // 每個低音都疊一個高八度，手機喇叭才聽得到
 const f=hz(m);
 if(w==='808'){tone(t,f*1.6,Math.max(d,.42),.44,'sine',q.b,{to:f});tone(t,f*2,Math.max(d,.3),.17,'triangle',q.d)}
 else if(w==='log'){tone(t,f*3.2,.3,.36,'sine',q.b,{to:f});tone(t,f*4,.17,.2,'triangle',q.b,{to:f*2})}
 else if(w==='cyb'){tone(t,f*2,d,.085,'sawtooth',q.d,{cut:1700,ct:380,hold:1});tone(t,f,d,.12,'sine',q.b,{hold:1});tone(t,f*4,d*.6,.06,'square',q.b,{cut:1900})}   // 失真低頻
 else if(w==='wob'){tone(t,f*2,d,.1,'sawtooth',q.b,{cut:760,wob:pick([1,2,3])*2/beat,hold:1});tone(t,f,d,.11,'sine',q.b,{hold:1})}
 else{const si=w==='sine';tone(t,f,d,si?.36:.22,w,q.b,{cut:si?0:620});tone(t,f*2,d*.8,.15,'triangle',q.b)}
}
let curve;function drive(){if(!curve){curve=new Float32Array(513);for(let i=0;i<513;i++)curve[i]=Math.tanh((i/256-1)*5)*.5}const w=ac.createWaveShaper();w.curve=curve;return w}

/* 一關的譜：節拍型態決定主旋律落點，所以音樂會跟著要踩的拍走；長關卡由好幾首歌接起來 */
function pickGen(bpm,used,pun){
 const on=open(),pool=GEN.filter(g=>pun===3?g.c===11:pun===2?g.c===9||g.c===4||g.c===3:pun?g.c===9:on.length?on.includes(g):g.c<9),far=g=>Math.max(0,g.lo-bpm,bpm-g.hi),near=Math.min(...pool.map(far)),fit=pool.filter(g=>far(g)<=near),
  times=g=>used.filter(u=>u===g.id).length,least=Math.min(...fit.map(times)),g=pick(fit.filter(g=>times(g)===least));used.push(g.id);return g;
}
function makeChart({D,p=.5,secs,used=[],pun=0,gen,wild}){ // pun：懲罰關卡的 BPM
 const M=pun||secs<100?1:Math.round(secs/75),len=secs/M,lv=pun?D.pl:D.lv,min=pun?D.pm:D.min,ev=[],hits=[],parts=[],bars=[],counts=[],songs=[];let t=0,T0=0,lo=999,hi=0,prev=null;
 for(let si=0;si<M;si++){
  let bpm=pun||D.ramp&&Math.round(D.lo+(D.hi-D.lo)*(si/M+R()*.08))||Math.round(D.lo+(D.hi-D.lo)*clamp(p*.55+si/M*.12+R()*.45,0,1));const g=gen||pickGen(bpm,used,wild||pun);bpm=gen?Math.round(clamp((g.lo+g.hi)/2,g.lo,g.hi)):clamp(bpm,g.lo,g.hi);
  const mi=g.m??(R()<.5?1:0),key=40+Math.floor(R()*10),P=PR[g.pr||(mi?'min':'maj')],pa=pick(P),pb=P.length>1?pick(P.filter(x=>x!==pa)):pa,
   walk=()=>{let v=Math.floor(R()*8);return Array.from({length:8},()=>v=clamp(v+Math.floor(R()*9)-4,-4,13))},ca=walk(),cb=walk(),
   at=(T,f)=>ev.push({t:T,f,k:si}),f=i=>{const b=Math.floor(i/4)*4,r=i-b;return b+(g.s8?(r<=2?r*g.s8*2:4*g.s8+(r-2)*(1-g.s8)*2):r+(r%2?g.sw||0:0))},
   gap=s=>Math.min(...s.map((x,i)=>(i+1<s.length?f(s[i+1]):16+f(s[0]))-f(x))),beat=60/bpm;
  if(si)at(t,crash);counts.push({t,beat});for(let i=0;i<4;i++)at(t+i*beat,(t,q)=>{tick(t,q,i===0);hat(t,q)});
  t+=4*beat;if(!si)T0=t;const ts=t;songs.push({g,bpm,t});let cur=bpm,bar=0,pn=99;
  for(let s=0;t-ts<len-1;s++){
   if(s&&D.ramp)cur=Math.round(D.lo+(D.hi-D.lo)*clamp((t-T0)/secs,0,1)+R()*4);else if(s&&D.sw)cur=clamp(Math.round(bpm*(1+D.sw*(R()*1.5-.5))),g.lo-4,g.hi+8);lo=Math.min(lo,cur);hi=Math.max(hi,cur);
   const st=15/cur,fits=PAT.filter(x=>(x.l<5||lv.includes(5))&&gap(x.s)*st>=min),all=fits.filter(x=>lv.includes(x.l)),low=all.length?all:fits.filter(x=>x.l===Math.max(...fits.map(y=>y.l))),pool=low.filter(x=>x!==prev),pat=prev=pick(pool.length?pool:low.length?low:[PAT[0]]);
   // 段落起伏：1 輕、2 滿、0 抽掉鼓的橋段（最後會滾奏接回來）
   const lay=pun||gen||D.ramp||len-(t-ts)<100*st?2:[1,2,2,0][s%4],two=s%4===2,pr=two?pb:pa,co=two?cb:ca;
   parts.push({t,pat,bpm:cur,g,si});
   for(let b=0;b<4&&t-ts<len-1;b++,bar++){
    const x=i=>t+f(i)*st,[root,ql]=pr[bar%pr.length],nx=pr[(bar+1)%pr.length][0],base=key+root-(root>6?12:0),ch=CH[ql],each=(a,fn)=>{for(const e of a||[]){const i=e.length?e[0]:e;at(x(i),(T,q)=>fn(T,q,i,e.length?e[1]:0))}};
    bars.push(t);if(!b)at(t,crash);
    if(lay){each(g.k,(T,q)=>kick(T,q,g.kk));each(g.s,(T,q)=>snare(T,q,1,g.sk));each(g.r,rim);each(g.z,(T,q,i)=>shak(T,q,i%4?.6:1));each(g.y,(T,q,i,n)=>bell(T,q,n,g.yk));each(g.R,(T,q,i)=>ride(T,q,i%4?.7:1));each(g.tm,(T,q,i,n)=>tom(T,q,n));if(lay===2||!g.h)each(g.o,(T,q)=>hat(T,q,1));if(b===3&&g.s&&!g.nf)each([13,14,15],(T,q,i)=>snare(T,q,.35+(i-13)*.2,g.sk))}
    else{if(!b)at(t,(T,q)=>kick(T,q,g.kk));if(b===3)each(E.concat(9,11,13,15),(T,q,i)=>snare(T,q,.12+i*.045,g.sk||(g.nf?'brush':'')))}
    each((g.h||(lay?0:E))||0,(T,q,i)=>{if(lay||i%4===0)hat(T,q,0,i%4?.65:1)});
    /*bass*/
    if(!lay)at(t,(T,q)=>bass(T,base-12,st*14,g.w[0]==='808'||g.w[0]==='log'?'sine':g.w[0],q,60/cur));
    else if(g.b==='walk'){const up=((nx-root+18)%12)-6;[0,ch[1],7,up-1].forEach((n,i)=>at(x(i*4),(T,q)=>bass(T,base-12+n,st*3.4,g.w[0],q)))}
    else each(g.b,(T,q,i,n)=>bass(T,base-12+n,st*(g.w[0]==='wob'?7.8:g.b.length<5?3.2:1.7),g.w[0],q,60/cur));
    /*chord*/
    const vo=ch.map(n=>key+12+(root+n)%12).sort((a,b)=>a-b),kx=lay?g.x:g.x==='siren'?'siren':'pad',gc=lay===1?.75:1;
    if(kx==='pad')vo.forEach(m=>at(t,(T,q)=>play(T,m,st*15.6,(g.w[1]==='key'&&!g.dist?.015:.042)*gc,g.dist?'str':g.w[1],q.b,1)));
    else if(kx==='siren')at(t,(T,q)=>tone(T,740,st*15.8,.022,'square',q.b,{cut:2600,hold:1,vib:260,vr:1/(st*8)}));
    else if(kx==='arp')A.forEach(i=>at(x(i),(T,q)=>play(T,[...vo,vo[0]+12][i%4],st*.95,.085*gc*(i%4?.8:1),g.w[1],q.b)));
    else each(kx,(T,q)=>g.dist?[0,7,12].forEach(n=>tone(T,hz(base+n),st*(g.x.length>6?1.1:3),.11*gc,'sawtooth',q.d)):vo.forEach(m=>play(T,m,st*1.6,.062*gc,g.w[1],q.b)));
    /*lead*/
    const ct=ch.filter(n=>ql!==3||n).map(n=>(root+n)%12),ps=(mi?[0,3,5,7,10]:[0,2,4,7,9]).filter(n=>!ct.some(c=>(n-c+12)%12===1||(n-c+12)%12===11)),mix=[...new Set([...ct,...ps])];
    pat.s.forEach((i,j)=>{ // 強拍落在和弦內音，弱拍避開會打架的音，段落最後回到根音
     const last=b===3&&j===pat.s.length-1,set=i%4?mix:ct,want=last?root%12:co[(j+(b===1?2:0))%8];let n=0,bd=99;
     for(let c=-7;c<=17;c++){if(!set.includes((c+12)%12))continue;const e=Math.abs(c-want)+(c===pn&&i%4?1.6:0);if(e<bd){bd=e;n=c}}pn=n;
     const T=x(i),d=Math.min(((j+1<pat.s.length?f(pat.s[j+1]):16+f(pat.s[0]))-f(i))*st*.95,.5),m=key+24+n;hits.push({t:T,a:!b&&!j});at(T,(T,q)=>{tick(T,q,!j);play(T,m,d,.16,g.w[2],q.b)})});
    t+=16*st;
   }
  }
  if(si===M-1)at(t,(T,q)=>{crash(T,q);kick(T,q,g.kk);CH[mi].forEach(n=>play(T,key+12+n,.9,.06,g.dist?'str':g.w[1],q.b,1));bass(T,key-12,.9,'sine',q)});
 }
 ev.sort((a,b)=>a.t-b.t);
 return{songs,lo,hi,ev,hits,parts,bars,counts,T0,end:t,dur:t+1,look:D.look*(pun?.85:1),pun};
}

/* ---------- 自己的音樂 ---------- */
// 依你的調整取出節拍：加倍、減半、整體平移、第一拍挪位置
function beatsOf(m){
 let{beats:b,st,en,ph,bpm,sw}=m;const bar=m.bar,mul=m.mul||1,sh=(m.sh||0)/1000;
 if(mul===2){const B=[],S=[],E=[];b.forEach((t,i)=>{const n=b[i+1]??t*2-b[i-1];B.push(t,(t+n)/2);S.push([st[i][0],0,st[i][1],0],[st[i][2],0,st[i][3],0]);E.push(en[i],en[i])});b=B;st=S;en=E;ph*=2;bpm*=2;sw=.5}
 else if(mul===.5){const p=ph%2,B=[],S=[],E=[];for(let i=p;i+1<b.length;i+=2){B.push(b[i]);S.push([st[i][0],st[i][2],st[i+1][0],st[i+1][2]]);E.push((en[i]+en[i+1])/2)}b=B;st=S;en=E;ph=(ph-p)/2;bpm/=2;sw=.5}
 return{b:sh?b.map(t=>t+sh):b,st,en,bpm,bar,sw,ph:((ph+(m.dp||0))%bar+bar)%bar};
}
const cellAt=(sw,p)=>(sw>.5?[0,sw/2,sw,(1+sw)/2]:[0,.25,.5,.75])[p];
// 從這一段音樂實際敲得最重的位置，挑出要跟的格子；sec 是一小節幾秒
function groove(P,D,sec,sw,calm){
 const n=P.length,w=i=>i%4===0?(i?i%16===8?.95:.9:1.05):i%2===0?[0,0,.72,.85,.92][D.sp]:[0,0,0,.5,.82][D.sp],tm=i=>(Math.floor(i/4)+cellAt(sw,i%4))*sec/(n/4),c=[];
 for(let i=0;i<n;i++)if(w(i))c.push([i,(.22+Math.min(1.1,P[i]))*w(i)*(.92+R()*.16)]);c.sort((a,b)=>b[1]-a[1]);
 let K=clamp(Math.round(D.sr*sec*(.92+R()*.18)),2,c.length);if(calm)K=Math.max(2,Math.round(K*.6));
 const s=[];for(const[i]of c){if(s.length>=K)break;if(s.every(j=>{const d=Math.abs(tm(i)-tm(j));return Math.min(d,sec-d)>=D.sg*.98}))s.push(i)}
 return s.sort((a,b)=>a-b);
}
// 可以拿來玩的範圍：去掉頭尾沒什麼聲音的小節
function barsOf(it){
 const B=beatsOf(it.map),{b,st,en,bar,ph}=B,L=[];for(let i=ph;i+bar<b.length;i+=bar){if(b[i]<0)continue;let e=0;for(let k=0;k<bar;k++)e+=en[i+k]/200*.5+Math.max(...st[i+k])/200*.5;L.push({i,e:e/bar})}
 let lo=L.findIndex((x,k)=>x.e>.2&&(!L[k+1]||L[k+1].e>.2)),hi=L.length;while(hi>lo+1&&L[hi-1].e<.2)hi--;if(lo<0)lo=0;
 const T=it.map.tap;if(T&&T.length){const a=L.findIndex(x=>b[x.i+bar]>T[0]);let z=L.length;while(z>a+1&&b[L[z-1].i]>T[T.length-1])z--;if(a>=0){lo=a;hi=z}}
 return{...B,L:L.slice(lo,hi)};
}
const usable=it=>{const B=barsOf(it),l=B.L;return l.length?B.b[l[l.length-1].i+B.bar]-B.b[l[0].i]:0};
/* 用一首歌(或影片原聲)做一關；D 決定拍子多密，rate 是加速倍率，loop 不夠長時要不要重複 */
function songChart({it,D,secs,rate=1,loop=true,head=false,tag}){
 const{b,st,bar,sw,L}=barsOf(it),m=it.map;if(!L.length)return null;
 const sec=(b[L[L.length-1].i+bar]-b[L[0].i])/L.length/rate,N=L.length,want=Math.max(2,Math.round(secs/sec)),runs=[];
 if(N>=want){let j=0;if(!head&&N>want){const c=[];for(let k=0;k+want<=N;k+=N>want+8?4:1){let e=0;for(let q=0;q<want;q++)e+=L[k+q].e;c.push([k,e])}c.sort((a,b)=>b[1]-a[1]);j=pick(c.slice(0,Math.ceil(c.length*.6)))[0]}runs.push([j,want])}
 else for(let left=loop?want:N;left>0;left-=N)runs.push([0,Math.min(left,N)]);
 const g={id:it.id,n:tag||it.name.replace(/\.[^.]{1,5}$/,'')},v=clamp(Math.min(.16/(m.rms||.16),1.3/(m.pk||1)),.2,2.2),i0=L[runs[0][0]].i,cb=(b[i0+1]-b[i0])/rate,T0=4*cb,ev=[],hits=[],parts=[],bars=[],au=[],cuts=[],names=new Map,mine={n:'你打的節奏',s:[],own:1};
 const beep=(t,hi)=>ev.push({t,k:0,f:(T,q)=>tick(T,q,hi)});for(let k=0;k<4;k++)beep(k*cb,!k);
 let t=T0,prev=null,run=0,lo=999,hi=0;const live=L.reduce((s,x)=>s+x.e,0)/N;
 runs.forEach(([j,n],ri)=>{
  const a=L[j].i,z=L[j+n-1].i+bar,last=ri===runs.length-1,pre=ri?.012:Math.min(T0,Math.max(0,b[a]/rate)),tail=last?Math.min(1.1,Math.max(0,(m.dur-b[z])/rate)):.012;
  if(ri)cuts.push({t,s:b[a]});let s=b[a]-pre*rate,at=t-pre,d=pre+(b[z]-b[a])/rate+tail,fi=ri?.024:Math.max(.01,pre*.85);
  while(d>45){au.push({it,t:at,s,d:30.012,r:rate,v,fi,fo:.012});at+=30;s+=30*rate;d-=30;fi=.012}
  au.push({it,t:at,s,d,r:rate,v,fi,fo:last?Math.max(.05,tail*.9):.024});
  const T=k=>t+(b[k]-b[a])/rate;
  if(m.tap&&m.tap.length&&!D.ramp){let f=1;   // 自己打的節奏；地獄舞台不管這個，一律用最密的
   for(const x of m.tap)if(x>=b[a]-.03&&x<b[z]-.05){hits.push({t:t+(x-b[a])/rate,a:f});beep(t+(x-b[a])/rate,f);f=0}
   const q=Math.round(60/cb);lo=Math.min(lo,q);hi=Math.max(hi,q);parts.push({t,pat:mine,bpm:q,g,si:0});for(let q=0;q<n;q++)bars.push(T(L[j+q].i))}
  else for(let q=0;q<n;q+=4){
   const sect=L.slice(j+q,Math.min(j+q+4,j+n)),P=new Float64Array(bar*4);let e=0;for(const x of sect){e+=x.e/sect.length;for(let k=0;k<bar;k++)for(let p=0;p<4;p++)P[k*4+p]+=st[x.i+k][p]/200/sect.length}
   const bs=(b[sect[sect.length-1].i+bar]-b[sect[0].i])/sect.length/rate,calm=e<live*.6,val=s=>s.reduce((a,i)=>a+P[i],0)/s.length;
   let s=groove(P,D,bs,sw,calm);if(prev&&!calm&&run<3&&prev.length===s.length&&val(prev)>=val(s)*.88){s=prev;run++}else run=0;prev=s;   // 差不多合適就沿用，比較好記
   const key=s.join(),std=PAT.find(p=>bar===4&&p.s.join()===key);if(!names.has(key))names.set(key,{n:std?std.n:'節奏 '+String.fromCharCode(65+[...names.values()].filter(x=>!x.std).length%26),s,len:bar*4,std:!!std});
   const bpm=Math.round(60*bar/bs);lo=Math.min(lo,bpm);hi=Math.max(hi,bpm);parts.push({t:T(sect[0].i),pat:names.get(key),bpm,g,si:0});
   sect.forEach((x,xi)=>{bars.push(T(x.i));s.forEach((c,ci)=>{const k=x.i+(c>>2),h=T(k)+(T(k+1)-T(k))*cellAt(sw,c&3);hits.push({t:h,a:!xi&&!ci});beep(h,!ci)})});
  }
  t+=(b[z]-b[a])/rate;
 });
 if(hits.length<2)return null;if(m.fix&&hi-lo<3)lo=hi=Math.round((60*bar/sec));
 ev.sort((a,b)=>a.t-b.t);
 return{songs:[{g,bpm:Math.round(60/cb),t:T0}],lo,hi,ev,hits,parts,bars,counts:[{t:0,beat:cb}],T0,end:t,dur:t+1.1,look:D.look,au,cuts,own:it};
}
// 好幾段接成一關
function chain(cs){
 if(cs.length<2)return cs[0];const o={...cs[0],songs:[],ev:[],hits:[],parts:[],bars:[],counts:[],au:[],lo:999,hi:0};let t=0,k=0;
 for(const c of cs){const add=(a,x={})=>a.map(e=>({...e,...x,t:e.t+t}));for(const e of c.ev)o.ev.push({...e,t:e.t+t,k:(e.k||0)+k});o.songs.push(...add(c.songs));o.hits.push(...add(c.hits));for(const p of c.parts)o.parts.push({...p,t:p.t+t,si:p.si+k});o.bars.push(...c.bars.map(x=>x+t));o.counts.push(...add(c.counts));o.au.push(...add(c.au||[]));o.lo=Math.min(o.lo,c.lo);o.hi=Math.max(o.hi,c.hi);k+=c.songs.length;o.end=t+c.end;t+=c.end+.25}
 o.dur=o.end+1.1;return o;
}

/* ---------- 播放 ---------- */
const buses=(ch,quiet)=>(ch.songs||[{g:{}}]).map(({g})=>{const b=ac.createGain(),d=drive(),l=ac.createBiquadFilter(),c=ac.createGain();b.gain.value=g.v||1;l.type='lowpass';l.frequency.value=2600;d.connect(l);l.connect(b);b.connect(mus);c.gain.value=quiet?0:1;c.connect(cue);return{b,d,c}});
const partAt=(ch,t)=>{let p=ch.parts?.[0];for(const x of ch.parts||[])if(x.t<=t+.01)p=x;return p};
const load=a=>a.p||(a.p=pull(a.it,a.s,a.s+a.d*a.r+.05,ac).then(b=>{a.b=b}));
const warm=(ch,from=0)=>Promise.all((ch.au||[]).filter(a=>a.t+a.d>from&&a.t<from+8).map(load));   // 開始前先把頭幾秒解碼好
const free=ch=>{for(const a of ch?.au||[])a.p=a.b=null};
// from 從第幾秒開始，lead 先數幾拍再開始；t0 是指定好的起點，影片原聲用來對齊畫面
const leadBeat=(ch,from)=>60/(partAt(ch,from)?.bpm||120);
function start(ch,onend,{max=1e9,from=0,quiet,lead=0,t0}={}){
 stop();const lb=lead?leadBeat(ch,from):0,m=ac.createGain();m.connect(sng);
 seq={ch,q:buses(ch,quiet),m,src:new Set,ns:[],from,lead,lb,i:Math.max(0,ch.ev.findIndex(e=>e.t>=from-.001)),t0:t0||ac.currentTime+.15+lead*lb-from,end:Math.min(max,ch.dur),onend};
 for(let k=0;k<lead;k++)tick(seq.t0+from-(lead-k)*lb,seq.q[0],!k);
 seq.k=setInterval(pump,25);pump();
}
function sound(s,a){ // 晚到的片段會自動從該播的位置接上，所以永遠跟拍子對齊
 if(!a.b)return;const when=Math.max(s.t0+Math.max(a.t,s.from),ac.currentTime+.01),skip=when-s.t0-a.t,len=Math.min(a.d,s.end-a.t)-skip;if(len<.03)return;
 const n=ac.createBufferSource(),g=ac.createGain(),fi=Math.max(.008,skip>.02?Math.max(.02,a.fi-skip):a.fi),e=when+len;n.buffer=a.b.buf;n.playbackRate.value=a.r;n.connect(g);g.connect(s.m);
 g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(a.v,Math.min(when+fi,e-.004));if(e-a.fo>when+fi){g.gain.setValueAtTime(a.v,e-a.fo);g.gain.linearRampToValueAtTime(0,e)}
 n.start(when,Math.max(0,a.b.off+skip*a.r),len*a.r);s.ns.push(n);n.onended=()=>{g.disconnect();if(seq===s&&a.t+a.d<ac.currentTime-s.t0)a.p=a.b=null};
}
function pump(){
 const s=seq;if(!s)return;const now=ac.currentTime-s.t0;
 for(const a of s.ch.au||[]){if(s.src.has(a)||a.t>now+10||a.t>=s.end||a.t+a.d<Math.max(now,s.from)+.04)continue;s.src.add(a);load(a).then(()=>{if(seq===s)sound(s,a)},()=>{if(seq===s&&!s.bad){s.bad=1;toast('這段音樂讀不到，先用提示音打拍')}})}
 for(;s.i<s.ch.ev.length&&s.ch.ev[s.i].t<now+.25;s.i++){const e=s.ch.ev[s.i];if(e.t<s.end-.001&&e.t>now-.05)e.f(Math.max(s.t0+e.t,ac.currentTime),s.q[e.k||0])}
 if(now>s.end+.2){const f=s.onend;stop();f&&f()}
}
function stop(){if(!seq)return;clearInterval(seq.k);const s=seq;seq=null;s.m.gain.value=0;s.m.disconnect();for(const n of s.ns){n.onended=null;try{n.stop()}catch{}}for(const q of s.q)for(const n of[q.b,q.c]){n.gain.value=0;n.disconnect()}}
const clock=()=>ac.currentTime-seq.t0-S.lag/1000-(ac.outputLatency||0);
// 影片原聲：第 t 秒該播到影片的哪裡
const filmAt=(ch,t)=>{let a=null;for(const x of ch.au||[])if(x.t<=t)a=x;return a?a.s+(t-a.t)*a.r:ch.au?.length?ch.au[0].s:0};
