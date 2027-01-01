/* ---------- 音軌與全息畫面 ---------- */
const C=$('lane'),X=C.getContext('2d'),DM=$('demo'),Y=DM.getContext('2d');let W=0,H=0,hp=0,pp=0,DW=0,DH=0;
const SKIN={'':{bg:'#0a0916',bar:'#2b2654',ink:'#eaf4ff',note:'#19f0e0',head:'#f7ef2f',ring:'#ff2e7e',glow:'#19f0e033'},pun:{bg:'#1a0714',bar:'#5c1a40',ink:'#ffe1ee',note:'#ff2e7e',head:'#f7ef2f',ring:'#ffffff',glow:'#ff2e7e33'},cg:{bg:'#170605',bar:'#6b2018',ink:'#fff0d8',note:'#ff4a3d',head:'#f7ef2f',ring:'#f7ef2f',glow:'#ff4a3d33'},
 win:{bg:'#171003',bar:'#7a5c14',ink:'#fff6d8',note:'#ffc933',head:'#ffffff',ring:'#19f0e0',glow:'#ffc93338',g:'王'},hell:{bg:'#1a0403',bar:'#6b1a10',ink:'#ffe9dc',note:'#ff3a1f',head:'#ffb02e',ring:'#ffffff',glow:'#ff3a1f38',g:'獄',s:2.1}};   // g 是全息畫面中間的字，s 是往前衝的速度
const FD='"WDXL Lubrifont TC","PingFang TC","Noto Sans TC",sans-serif';
function size(){const r=Math.min(3,devicePixelRatio||1);W=C.clientWidth;H=C.clientHeight;C.width=W*r;C.height=H*r;X.setTransform(r,0,0,r,0,0);DW=DM.clientWidth;DH=DM.clientHeight;if(DW){DM.width=DW*r;DM.height=DH*r;Y.setTransform(r,0,0,r,0,0)}fxSize()}
const dia=(g,x,y,r)=>{g.beginPath();g.moveTo(x-r,y);g.lineTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.closePath()};
let fid=0;const txt=(id,s)=>{const e=$(id);s=String(s);if(e.textContent!==s)e.textContent=s};
const spin=()=>{const id=++fid,f=()=>{if(id!==fid||mode!=='play'||!seq&&G?.fin?.kind!=='win')return;requestAnimationFrame(f);frame()};requestAnimationFrame(f)};   // 同時只跑一個畫面迴圈
// 判定框的四個角
function brackets(hx,y,e,c){const g=e*.45;X.lineWidth=3;X.strokeStyle=c;X.beginPath();for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){X.moveTo(hx+a*e,y+b*(e-g));X.lineTo(hx+a*e,y+b*e);X.lineTo(hx+a*(e-g),y+b*e)}X.stroke()}
function frame(){
 const x=cur();if(x.kind==='win')return revel();
 const c=x.ch,K=SKIN[x.kind||''],now=clock(),hs=c.hits,hx=clamp(W*.17,56,130),sp=(W-hx)/c.look,y=H/2+4,rad=Math.min(H*.23,20),lead=now<seq.from&&seq.lead,z=x.rz;
 // 突襲挑戰的時間到了；正在休息就等休息完的下一小節
 if(!x.kind&&x.cgAt&&now>=x.cgAt){if(z&&now<z.to){const b=c.bars.find(t=>t>z.to+.05);x.cgAt=b&&b<c.end-2?b:0}else return ambush(x.cgAt)}
 if(!lead){while(hp<hs.length&&hs[hp].t<=now){if(hs[hp].r)x.rm=(x.rm||0)+1;hp++}}while(pp+1<c.parts.length&&c.parts[pp+1].t<=now){pp++;if(S.rate&&!c.own&&!x.fin&&!V.hidden)V.playbackRate=clamp(c.parts[pp].bpm/110,.7,1.6)}
 if(c.film&&!V.hidden)reel(c,now);
 const lastT=hp?hs[hp-1].t:-9,pulse=lead?0:Math.exp(-(now-lastT)/.1);
 X.clearRect(0,0,W,H);X.fillStyle=K.bg+(DM.hidden?'b8':'c8');X.fillRect(0,0,W,H);X.fillStyle=K.bar;X.fillRect(0,y-1.5,W,3);
 for(const t of c.bars){const q=hx+(t-now)*sp;if(q>W)break;if(q>0)X.fillRect(q-1,8,2,H-12)}
 if(z&&now<z.to+.4){const a=Math.max(0,hx+(z.a-now)*sp),b=hx+(z.to-now)*sp;if(b>0){X.save();X.beginPath();X.rect(a,0,Math.min(b,W)-a,H);X.clip();X.fillStyle='#19f0e01c';X.fillRect(a,0,W,H);X.strokeStyle='#19f0e040';X.lineWidth=5;const o=((now*40)%22);X.beginPath();for(let q=a-H-22+o;q<Math.min(b,W)+H;q+=22){X.moveTo(q,H);X.lineTo(q+H,0)}X.stroke();X.restore();X.fillStyle='#19f0e0';X.fillRect(b-2,0,3,H)}}
 X.font='17px '+FD;for(let i=pp;i<c.parts.length;i++){const q=hx+(c.parts[i].t-now)*sp-rad*1.4;if(q>W)break;if(q<0)continue;X.fillStyle=K.head;X.fillRect(q,0,2,20);X.fillStyle=K.ink;X.fillText(c.parts[i].pat.n,q+8,16)}
 // 判定框
 X.fillStyle=K.glow;dia(X,hx,y,rad+13+pulse*9);X.fill();brackets(hx,y,rad+9+pulse*4,pulse>.35?'#fff':K.ring);
 for(let i=Math.max(0,hp-1);i<hs.length;i++){
  const h=hs[i],dt=h.t-now,q=hx+dt*sp;if(q>W+rad)break;const gone=i<hp;if(gone&&(dt>0||dt<-.2))continue;const r=Math.min(rad,Math.max(7,((hs[i+1]?.t??9e9)-h.t)*sp*.46));
  if(gone){X.globalAlpha=1+dt/.2;X.lineWidth=3;X.strokeStyle=h.r?'#8f8fb5':h.a?K.head:K.note;dia(X,hx,y,rad*(1-dt*5));X.stroke();X.globalAlpha=1;continue}
  if(h.r){X.lineWidth=2;X.strokeStyle='#8f8fb5';dia(X,q,y,r*.8);X.stroke();continue}
  X.fillStyle=h.a?'#f7ef2f30':K.glow;dia(X,q,y,r+5);X.fill();X.fillStyle=h.a?K.head:K.note;dia(X,q,y,r);X.fill();X.fillStyle=K.bg;dia(X,q,y,r*.34);X.fill();
 }
 const P=c.parts[pp],N=c.parts[pp+1],k=c.counts.find(k=>now>=k.t&&now<k.t+4*k.beat),swap=k&&k.t>0,H1=swap&&N?N:P,nt=N&&(N.si!==P.si?c.counts[N.si].t:N.t);
 txt('cnt',lead?Math.max(1,Math.ceil((seq.from-now)/seq.lb-.001)):k?4-Math.floor((now-k.t)/k.beat):'');
 txt('cue',lead?'準備接著打':now>c.end?'結束':z&&now<z.to?`休息中，還有 ${Math.ceil(z.to-Math.max(now,z.a))} 秒`:k?(swap?'換歌：'+H1.g.n+'，先跟：':'預備，先跟：')+H1.pat.n:N&&nt-now<240/P.bpm?(N.si!==P.si?`快換歌了：${N.g.n} ${N.bpm} BPM`:`下一段：${N.pat.n}${N.bpm!==P.bpm?` ${N.bpm} BPM`:''}`):P.pat.n);
 txt('pinfo',`${hp}/${hs.length} 拍・${H1.bpm} BPM・${H1.g.n}`);$('prog').firstChild.style.transform=`scaleX(${clamp((now-c.T0)/(c.end-c.T0),0,1).toFixed(4)})`;hud();if(x.kind==='hell')abyss(x,now,pulse);
 if(!DM.hidden)tunnel(now,pulse,K);
}
// 沒放影片時：跟著拍子往前衝的霓虹通道
function tunnel(now,pulse,K){
 const w=DW,h=DH,cx=w/2,cy=MID||h/2,g=Y;if(!w)return;g.fillStyle='#05040c';g.fillRect(0,0,w,h);const m=Math.min(w,h),ph=(now*.9*(K.s||1)%1+1)%1,ch=K.g||'拍';
 g.lineWidth=1.5;g.strokeStyle=K.bar;g.beginPath();for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1],[-1,0],[1,0]]){g.moveTo(cx+a*m*.12,cy+b*m*.12);g.lineTo(cx+a*w,cy+b*h*1.1)}g.stroke();
 for(let i=9;i>=0;i--){const d=(i+1-ph)*.42+.12,s=m*.3/d;if(s>Math.max(w,h)*1.5)continue;const c=s*.22,a=clamp(1.15-d/4.6,0,1);g.globalAlpha=a;g.strokeStyle=i%3===0?K.ring:K.note;g.lineWidth=clamp(3.4/d,.8,9)*(1+pulse*.8);g.beginPath();g.moveTo(cx-s+c,cy-s);g.lineTo(cx+s,cy-s);g.lineTo(cx+s,cy+s-c);g.lineTo(cx+s-c,cy+s);g.lineTo(cx-s,cy+s);g.lineTo(cx-s,cy-s+c);g.closePath();g.stroke()}
 g.globalAlpha=1;const f=m*(.24+pulse*.05);g.font=f+'px '+FD;g.textAlign='center';g.textBaseline='middle';const o=2+pulse*7;g.fillStyle='#ff2e7ecc';g.fillText(ch,cx-o,cy);g.fillStyle='#2b7bffcc';g.fillText(ch,cx+o,cy);g.fillStyle='#eafffd';g.fillText(ch,cx,cy);g.textAlign='start';g.textBaseline='alphabetic';
}
