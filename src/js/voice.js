/* ---------- 語音 ----------
 兩組女聲事先錄好放在 voice/，組頁面時塞進 VO。講話時音樂會先壓低，畫面上也會出現同一句字幕 */
const VO={/*VOICE*/},SAY={
 w_in:'王者，歡迎歸來。',w_go:'這個舞台是你的，盡情打吧。',w_1:'太強了。',w_2:'全場都在為你歡呼。',w_3:'就是這個氣勢。',w_4:'今晚，你就是傳說。',w_yw:'Yes! You win!',w_end:'王座，非你莫屬。',
 h_in:'哎呀，就這點本事啊。',h_dead:'哈哈，自己掉下來的，可別怪我喔。',h_go:'歡迎來到地獄，慢慢享受喔。',h_1:'跟不上了吧？',h_2:'這麼慢，是在散步嗎？',h_3:'手痠了嗎？這才剛開始呢。',h_4:'別停啊，我還沒看夠呢。',h_5:'加油喔，反正也不會贏。',h_6:'喔，還在撐啊？真努力。',h_7:'求我啊，說不定我會放慢一點。',h_8:'才這樣，就喘成這樣啊？',
 h_m1:'又漏了，真可愛。',h_m2:'哎呀，又掉了一拍呢。',h_lol:'哈哈哈哈哈！',h_go2:'Game over，寶貝。',h_end:'下次，記得帶點實力來喔。'};
const clips={};let vn=null,vend=0,capT=0;
const clip=id=>clips[id]||(clips[id]=decode(ac,Uint8Array.from(atob(VO[id]),c=>c.charCodeAt(0)).buffer).catch(()=>{delete clips[id];return null}));
const caption=(t,d)=>{clearTimeout(capT);for(const e of document.querySelectorAll('.cap')){if(t)e.textContent=t;e.classList.toggle('on',!!t)}if(t)capT=setTimeout(()=>caption(''),d*1000)};
const duck=d=>{const t=ac.currentTime;for(const[{gain:g},k]of dk){g.cancelScheduledValues(t);g.setTargetAtTime(k,t,.05);g.setTargetAtTime(1,t+d,.2)}};
function shut(){if(vn){try{vn.stop()}catch{}vn=null}vend=0;caption('');if(ac)for(const[{gain:g}]of dk){g.cancelScheduledValues(0);g.setValueAtTime(1,ac.currentTime)}}
// 講一句，回傳有幾秒；沒講成就是 0。還在講上一句時不插嘴，cut 是直接打斷
async function say(id,cut){
 if(!ac||!VO[id]||!cut&&ac.currentTime<vend)return 0;const m=mode,g=G,k=tok,b=await clip(id);if(!b||mode!==m||G!==g||tok!==k||ac.state!=='running'||!cut&&ac.currentTime<vend)return 0;
 if(vn)try{vn.stop()}catch{}const t=ac.currentTime+.02;vn=ac.createBufferSource();vn.buffer=b;vn.connect(vox);vn.start(t);vend=t+b.duration;if(S.vv)duck(b.duration-.25);caption(SAY[id],Math.max(1.8,b.duration+.2));return b.duration;
}
const preload=k=>{for(const id in VO)if(id[0]===k)clip(id)};   // 進場前先把那一組解碼好

/* 過場和舞台用的音效 */
const slide=(t,a,b,d,g,w,dst,cut=2400)=>{const o=ac.createOscillator(),v=ac.createGain(),l=ac.createBiquadFilter();o.type=w;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);l.type='lowpass';l.frequency.value=cut;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.05);v.gain.setValueAtTime(g,t+d*.7);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(l);l.connect(v);v.connect(dst);o.start(t);o.stop(t+d+.03)};
const swell=(t,d,g,f,Q,dst,up=.3,to)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=nz;s.loop=true;b.type='bandpass';b.Q.value=Q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+d*up);v.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(v);v.connect(dst);s.start(t,R());s.stop(t+d+.05)};
// 全場歡呼：一大片人聲的雜訊，加上幾個拉長的「喔」和口哨
const cheer=(t,q,g=1,d=2)=>{for(const[f,a]of[[620,.3],[1150,.34],[2100,.2],[3500,.1]])swell(t,d,a*g,f*(.92+R()*.16),1.1,q.b,.2);
 for(let i=0;i<7;i++){const f=170+R()*260;tone(t+R()*.22,f,d*(.5+R()*.4),.035*g,'sawtooth',q.b,{bp:640+R()*260,a:.16,hold:1,vib:28,vr:4+R()*2})}for(let i=0;i<2;i++)slide(t+.15+R()*d*.45,1500+R()*400,2500+R()*600,.3,.03*g,'sine',q.b,6000)};
const claps=(t,q,g=1,d=1.4)=>{for(let i=0;i<d*26;i++)hiss(t+R()*d,.02+R()*.02,.1*g*R(),'bandpass',1100+R()*1400,q.b)};
const boom=(t,q,g=1)=>{KICK.hard(t,q);slide(t,120,34,.9,.5*g,'sine',q.b);hiss(t,.5,.3*g,'lowpass',420,q.b);hiss(t,.06,.24*g,'bandpass',1800,q.b)};
const toll=(t,q,f=92,g=1)=>{for(const[r,a,d]of[[1,.2,3.6],[1.19,.12,2.9],[2,.13,2.6],[2.52,.08,2],[3.01,.09,1.8],[4.1,.05,1.1],[5.43,.035,.7]])tone(t,f*r,d,a*g,'sine',q.b,{a:.003});hiss(t,.05,.16*g,'bandpass',2400,q.b)};
const horn=(t,q,m,d,g=.15)=>{play(t,m,d,g,'brass',q.b);play(t,m-12,d,g*.55,'brass',q.b)};
const scene=(dur,f)=>{const ev=[];f((t,g)=>ev.push({t,f:g}));ev.sort((a,b)=>a.t-b.t);return{ev,dur}};
const SCENE={
 count:()=>scene(1.5,at=>{for(let i=0;i<15;i++){const t=.1+1.3*(i/14)**.8;at(t,(T,q)=>{tone(T,520+i*46,.05,.14,'square',q.b,{cut:3600});hiss(T,.02,.07,'highpass',5200,q.b)})}}),
 crown:()=>scene(4.2,at=>{[[0,67],[.13,72],[.26,76],[.39,79]].forEach(([t,m],i)=>at(t,(T,q)=>{horn(T,q,m,i>2?1.5:.14);if(i>2)[60,64,67,72].forEach(n=>play(T,n,1.6,.05,'str',q.b));KICK.taiko(T,q)}));at(.39,(T,q)=>{crash(T,q);cheer(T,q,.9,2.6);claps(T+.3,q,.9,2)})}),
 drop:hard=>scene(4.6,at=>{const z=hard?1.15:.75;at(0,(T,q)=>{slide(T,hard?1100:620,46,z,.26,'sawtooth',q.b,2200);slide(T+.02,hard?740:415,31,z,.2,'sawtooth',q.b,1500);swell(T,z+.5,.5,2200,.8,q.b,.55,260)});at(z,(T,q)=>{boom(T,q);toll(T,q,78,.9);[34,40].forEach(m=>play(T,m+12,3,.1,'sawtooth',q.b,1))})}),
 win:()=>scene(6.6,at=>{const N=[[0,67,.13],[.15,67,.13],[.3,67,.13],[.45,72,.42],[.9,71,.15],[1.08,72,.15],[1.26,74,.15],[1.44,76,2.6]],H=[[.45,[48,64,67],.42],[.9,[43,62,67],.5],[1.44,[48,60,67,72,79],2.8]];
  for(const[t,m,d]of N)at(t,(T,q)=>horn(T,q,m,d,.17));for(const[t,c,d]of H)at(t,(T,q)=>{c.forEach(n=>play(T,n,d,.06,'str',q.b));KICK.taiko(T,q);crash(T,q)});for(let i=0;i<9;i++)at(.9+i*.06,(T,q)=>tom(T,q,92+i*3));
  [84,88,91,96].forEach((m,i)=>at(1.5+i*.11,(T,q)=>play(T,m,.5,.07,'bell',q.b)));at(0,(T,q)=>{boom(T,q,.6);claps(T+.2,q,.7,1.2)});at(1.44,(T,q)=>{cheer(T,q,1.1,3.6);claps(T+.2,q,1,3.6)})}),
 over:()=>scene(9,at=>{at(0,(T,q)=>{slide(T,560,38,1.1,.24,'sawtooth',q.b,1900);swell(T,1.5,.5,1800,.8,q.b,.6,220)});at(.95,(T,q)=>boom(T,q));at(1.3,(T,q)=>{boom(T,q,1.1);[33,39,45].forEach(m=>play(T,m+12,6.5,.085,'sawtooth',q.b,1));swell(T,7,.16,300,2,q.b,.3)});for(const[t,g]of[[1.3,1],[4,.8],[6.4,.55]])at(t,(T,q)=>toll(T,q,73,g))})};
