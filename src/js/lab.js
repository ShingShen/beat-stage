/* ---------- 節拍調整：試聽、加倍減半、自己打、匯入節奏檔 ---------- */
let lab=null;
function openLab(id){const it=byId(id);if(!playable(it)&&!(it&&it.map))return;hush();lab={it,pos:0,rec:null,hit:-1};enterPlay();mode='lab';drawLabUI()}
function closeLab(){const it=lab.it;stopLab();lab=null;note(it);home();drawSlots()}
const labSong=()=>{const it=lab.it,m=it.map,d=m.dur,au=[];for(let t=0;t<d;t+=30)au.push({it,t:t+.3,s:t,d:Math.min(30.012,d-t),r:1,v:clamp(Math.min(.16/(m.rms||.16),1.3/(m.pk||1)),.2,2.2),fi:t?.012:.01,fo:.012});return au};
function stopLab(){if(seq&&lab)lab.pos=clamp(clock()-.3,0,lab.it.map.dur-1);stop();sil?.pause()}
async function playLab(rec){
 stopLab();if(!await audio()||!lab)return;const m=lab.it.map,ev=[],B=beatsOf(m);
 if(!rec)(m.tap?m.tap.map(t=>[t,0]):B.b.map((t,i)=>[t,(i-B.ph)%B.bar===0])).forEach(([t,a])=>{if(t>=0)ev.push({t:t+.3,f:(T,q)=>tick(T,q,a)})});
 const ch={ev:ev.sort((a,b)=>a.t-b.t),au:labSong(),dur:m.dur+.3},from=rec?0:Math.max(0,lab.pos+.3);await warm(ch,from).catch(()=>{});if(!lab)return;
 lab.rec=rec?[]:null;start(ch,()=>{if(!lab)return;if(lab.rec)doneTap();else{lab.pos=0;drawLabUI()}},{from});drawLabUI();requestAnimationFrame(labFrame);
}
function drawLabUI(){
 const it=lab.it,m=it.map,on_=!!seq,own=!!m.tap;
 if(lab.rec){sheet.innerHTML=`<div>${big('自己打')}<p>跟著音樂點下面，要跟的拍就是你點的拍。</p><canvas id="lc"></canvas><button id="pad"><span>點這裡打拍</span><b class="num big" id="pn">0</b></button><div class="acts"><button class="go" id="le">打完了</button><button id="lq">不要了，重來</button></div></div>`;sheet.hidden=false;sheet.scrollTop=0;
  $('pad').addEventListener('pointerdown',e=>{e.preventDefault();tapIt()});on('le',doneTap);on('lq',()=>{lab.rec=null;stop();drawLabUI()});return}
 const sc=sheet.scrollTop,f=document.activeElement?.id;sheet.innerHTML=`<div>${big('調整節拍')}<p style="overflow-wrap:anywhere">${esc(it.name)}</p>
<div class="card cut"><canvas id="lc"></canvas><input type="range" id="lr" min="0" max="${Math.floor(m.dur)}" value="${Math.floor(lab.pos)}" aria-label="播放位置"><button class="go" id="lp">${on_?'停止':'播放，聽拍點準不準'}</button></div>
${own?`<div class="card cut y"><p>這首用你自己的節奏，一共 ${m.tap.length} 拍。難度不會改變拍子的多寡。</p><button id="lx">改回自動抓拍</button></div>`:`<div class="card cut">
<div class="step"><span>速度${m.conf<.45?'<small>節拍不明顯，建議自己打</small>':''}</span><button id="l2" aria-label="速度減半"${(m.mul||1)<=.5?' disabled':''}>÷2</button><output class="num">${bpmOf(it)}</output><button id="l3" aria-label="速度加倍"${(m.mul||1)>=2?' disabled':''}>×2</button></div>
<div class="step"><span>拍點早晚<small>提示音比音樂慢就按 −</small></span><button id="l4" aria-label="拍點提早">−</button><output class="num">${m.sh>0?'+':''}${m.sh||0}</output><button id="l5" aria-label="拍點延後">+</button></div>
<button id="l6">重音往後移一拍</button></div>`}
<div class="card cut"><h3>用自己的節奏</h3><p class="small">邊聽邊點，或匯入節奏檔：MIDI、osu! 譜面，或一行一個秒數的 txt。</p><div class="bar" style="margin:0!important"><button id="lt">自己打</button><label class="btn">匯入節奏檔<input class="vh" type="file" id="lf"></label></div></div>
<div class="acts"><button class="go" id="ld">完成</button></div></div>`;sheet.hidden=false;sheet.scrollTop=sc;if(f&&$(f))$(f).focus({preventScroll:true});
 const live=()=>{m.mine=1;note(it);const p=!!seq;if(p)playLab();else drawLabUI()};
 on('lp',()=>{if(seq){stopLab();drawLabUI()}else playLab()});$('lr').addEventListener('input',e=>{lab.pos=+e.target.value;if(!seq)labDraw(lab.pos)});$('lr').addEventListener('change',()=>{const p=+$('lr').value;if(seq){stop();lab.pos=p;playLab()}});
 if(own)on('lx',()=>{delete m.tap;live()});
 else{on('l2',()=>{m.mul=(m.mul||1)/2;m.dp=0;live()});on('l3',()=>{m.mul=(m.mul||1)*2;m.dp=0;live()});on('l4',()=>{m.sh=clamp((m.sh||0)-10,-250,250);live()});on('l5',()=>{m.sh=clamp((m.sh||0)+10,-250,250);live()});on('l6',()=>{m.dp=((m.dp||0)+1)%m.bar;live()})}
 on('lt',()=>playLab(true));on('ld',closeLab);$('lf').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)rhythm(f)});labDraw(lab.pos);
}
function tapIt(){if(!lab?.rec||!seq)return;const t=clock()-.3;if(t<-.05)return;lab.rec.push(Math.max(0,t));$('pn').textContent=lab.rec.length;const p=$('pad');p.classList.add('hit');clearTimeout(lab.ph);lab.ph=setTimeout(()=>p.classList.remove('hit'),90);buzz(10)}
// 手點的會有一點早晚：有清楚節拍的歌就吸到最近的十六分格子
function doneTap(){
 const t=lab.rec||[],m=lab.it.map;lab.rec=null;stop();if(t.length<4){toast('至少要打 4 拍');drawLabUI();return}
 m.tap=m.conf>=.45?snap(t,m):t.map(x=>+Math.max(0,x-.03).toFixed(3));m.mine=1;note(lab.it);lab.pos=Math.max(0,m.tap[0]-1);toast(`記下 ${m.tap.length} 拍，按播放聽聽看`);drawLabUI();
}
function snap(t,m){
 const{b,sw}=beatsOf(m),g=[];for(let i=0;i+1<b.length;i++)for(let p=0;p<4;p++)g.push([b[i]+(b[i+1]-b[i])*cellAt(sw,p),p%2?1:0,(b[i+1]-b[i])/4]);
 const near=(x,ev)=>{let r=null,d=9;for(const c of g){if(ev&&c[1])continue;const e=Math.abs(c[0]-x);if(e<d){d=e;r=c}else if(c[0]>x+1)break}return r};
 const off=t.map(x=>x-near(x,1)[0]).sort((a,b)=>a-b)[t.length>>1],o=clamp(off,-.12,.12),out=[];
 for(const x of t){const c=near(x-o),y=c&&Math.abs(c[0]-(x-o))<c[2]*.62?c[0]:x-o;if(y>=0&&(!out.length||y-out[out.length-1]>.06))out.push(+y.toFixed(4))}return out;
}
// 節奏檔：MIDI、osu! 譜面，或純文字秒數
async function rhythm(f){
 let t=[];try{const b=new Uint8Array(await f.arrayBuffer());
  if(b[0]===0x4d&&b[1]===0x54&&b[2]===0x68&&b[3]===0x64)t=midi(b);
  else{const s=new TextDecoder().decode(b),i=s.indexOf('[HitObjects]');t=i>=0?s.slice(i).split('\n').slice(1).map(l=>+l.split(',')[2]/1000):(s.match(/\d+(?:\.\d+)?/g)||[]).map(Number)}
 }catch{}
 const d=lab.it.map.dur;t=[...new Set(t.filter(x=>isFinite(x)&&x>=0&&x<d).map(x=>+x.toFixed(3)))].sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>.05);
 if(t.length<4)return toast('這個檔案裡找不到節奏，或時間都超過這首歌的長度');
 lab.it.map.tap=t;lab.it.map.mine=1;note(lab.it);lab.pos=Math.max(0,t[0]-1);toast(`匯入 ${t.length} 拍`);if(seq)playLab();else drawLabUI();
}
function midi(b){
 const d=new DataView(b.buffer),div=d.getUint16(12),n=d.getUint16(10),N=[],T=[[0,5e5]];let o=8+d.getUint32(4);
 for(let k=0;k<n&&o+8<=b.length;k++){const e=o+8+d.getUint32(o+4);let p=o+8,t=0,st=0;const v=()=>{let x=0,c;do{c=b[p++];x=x<<7|c&127}while(c&128);return x};
  while(p<e){t+=v();let c=b[p];if(c&128){st=c;p++}else c=st;if(c===255){const y=b[p++],l=v();if(y===81)T.push([t,b[p]<<16|b[p+1]<<8|b[p+2]]);p+=l}else if(c===240||c===247)p+=v();else{const h=c>>4;if(h===9&&b[p+1]>0)N.push(t);p+=h===12||h===13?1:2}}o=e}
 T.sort((a,b)=>a[0]-b[0]);if(div&0x8000)return N.map(t=>t/((256-(div>>8))*(div&255)));
 return N.map(t=>{let s=0;for(let i=0;i<T.length&&T[i][0]<t;i++)s+=(Math.min(t,T[i+1]?.[0]??1e12)-T[i][0])/div*T[i][1]/1e6;return s});
}
function labFrame(){if(!lab||!seq)return;requestAnimationFrame(labFrame);const t=clock()-.3;labDraw(t);const r=$('lr');if(r&&document.activeElement!==r)r.value=t}
function labDraw(now){
 const c=$('lc');if(!c||!lab)return;const r=Math.min(3,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
 const g=c.getContext('2d'),m=lab.it.map,B=beatsOf(m),sp=w/5.5,hx=w*.32,x=t=>hx+(t-now)*sp,mid=h*.6;g.setTransform(r,0,0,r,0,0);g.fillStyle='#0a0916';g.fillRect(0,0,w,h);
 for(let i=0;i<B.b.length;i++){const a=x(B.b[i]),n=B.b[i+1]??B.b[i]+.5,z=x(n);if(z<0)continue;if(a>w)break;const one=(i-B.ph)%B.bar===0;
  for(let p=0;p<4;p++){const q=x(B.b[i]+(n-B.b[i])*cellAt(B.sw,p)),v=B.st[i][p]/200*h*.3;g.fillStyle=p?'#3d376b':'#19a8a0';g.fillRect(q+1,mid-v,Math.max(2,(z-a)/4-3),v*1.5)}
  if(!m.tap){g.fillStyle=one?'#f7ef2f':'#19f0e0';g.fillRect(a-1,one?6:20,one?3:2,h-(one?12:34))}}
 const T=m.tap||lab.rec;if(T)for(const t of T){const q=x(t);if(q<-9||q>w+9)continue;g.fillStyle='#ff2e7e';dia(g,q,mid,9);g.fill()}
 g.fillStyle='#fff';g.fillRect(hx-1,0,2,h);g.fillStyle='#aaa9d2';g.font='16px '+FD;g.fillText(mmss(Math.max(0,now)),hx+8,h-8);
}
