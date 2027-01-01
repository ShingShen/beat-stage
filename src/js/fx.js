/* ---------- 彩帶、煙火、火星 ----------
 畫在最上層的透明畫布，點不到，也不會擋住按鈕。影片在播的時候只用最低解析度、量也很少，不搶影片的力氣。
 sky 是會自己一直冒的那種：win 彩帶和煙火、ember 火星、fall 往下墜的風線 */
const FX=$('fx'),Z=FX.getContext('2d'),GOLD=['#ffe27a','#ffb700','#ffffff','#19f0e0','#ff5c9d'],FIRE=['#ffd27a','#ff8a2b','#ff4a1c','#c81e0a'];
let FW=0,FH=0,bits=[],sky='',fxid=0,fxat=0,owe=0,boomAt=0,onboom=null;
function fxSize(){const r=mode==='play'?1:Math.min(2,devicePixelRatio||1),w=FX.clientWidth,h=FX.clientHeight,a=Math.round(w*r),b=Math.round(h*r);if(FX.width!==a||FX.height!==b){FX.width=a;FX.height=b}FW=w;FH=h;Z.setTransform(r,0,0,r,0,0)}
const puff=(n,f)=>{if(calm)return;for(let i=0;i<n;i++)bits.push(f(i));if(bits.length>240)bits.splice(0,bits.length-240);fxGo()};
// 彩帶：從左右兩側往上噴，再慢慢飄下來
const confetti=(n=60)=>puff(n,i=>{const s=i%2?1:-1;return{k:0,x:s>0?-8:FW+8,y:FH*(.5+R()*.4),vx:s*(90+R()*Math.min(460,FW)),vy:-(240+R()*FH*.62),g:560,d:1.4,w:5+R()*6,h:8+R()*9,a:R()*6.3,va:(R()-.5)*13,c:pick(GOLD),l:2.4+R()*1.6}});
const flake=()=>({k:0,x:R()*FW,y:-14,vx:(R()-.5)*40,vy:70+R()*80,g:30,d:.2,w:5+R()*6,h:8+R()*9,a:R()*6.3,va:(R()-.5)*9,c:pick(GOLD),l:9});
const spark=(x,y,n,P,v=230)=>puff(n,()=>{const a=R()*6.283,u=v*(.3+R()*.7);return{k:1,x,y,vx:Math.cos(a)*u,vy:Math.sin(a)*u,g:240,d:2,w:2+R()*2.6,c:pick(P),l:.4+R()*.5}});
const ember=deep=>{const l=deep?2.4+R()*2.4:1.1+R()*1.1;return{k:1,x:R()*FW,y:FH+4,vx:(R()-.5)*46,vy:-(deep?90+R()*190:60+R()*80),g:-12,d:.15,w:1.6+R()*2.8,c:pick(FIRE),l,sway:R()*6.3}};
const gust=()=>({k:2,x:R()*FW,y:FH+40,vx:0,vy:-(1000+R()*1500),g:0,d:0,w:1+R()*1.6,h:70+R()*190,c:pick(FIRE),l:2});
const burst=()=>{const P=[pick(GOLD),pick(GOLD),'#ffffff'],x=FW*(.14+R()*.72),y=FH*(.1+R()*.34);spark(x,y,34,P,Math.min(330,FW*.72));onboom?.()};
function setSky(k=''){sky=k;owe=0;boomAt=.5;if(k&&!calm)fxGo();if(!k&&!bits.length)Z.clearRect(0,0,FW,FH)}
const noFx=()=>{sky='';bits=[];if(fxid%2)fxid++;onboom=null;Z.clearRect(0,0,FW,FH)};
function fxGo(){
 if(fxid%2)return;const id=++fxid;fxat=performance.now();fxSize();   // 單數代表正在跑
 const f=n=>{
  if(id!==fxid)return;const dt=Math.min(.05,(n-fxat)/1000);fxat=n;Z.clearRect(0,0,FW,FH);
  if(sky){owe+=dt*{win:9,ember:mode==='play'?9:24,fall:46}[sky];while(owe>=1){owe--;bits.push(sky==='win'?flake():sky==='fall'?gust():ember(mode!=='play'))}if(sky==='win'&&(boomAt-=dt)<0){boomAt=.7+R()*1.3;burst()}}
  bits=bits.filter(b=>(b.l-=dt)>0&&b.y<FH+60&&b.y>-260);
  for(const b of bits){
   const k=Math.exp(-b.d*dt);b.vx*=k;b.vy=b.vy*k+b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;Z.fillStyle=b.c;Z.globalAlpha=Math.min(1,b.l*(b.k===1?2.4:1.6));
   if(!b.k){b.a+=b.va*dt;const s=Math.sin(b.a),c=Math.cos(b.a);Z.save();Z.translate(b.x,b.y);Z.rotate(b.a*.4);Z.fillRect(-b.w/2,-b.h*s/2,b.w,b.h*s||1);if(c>.86){Z.fillStyle='#fff';Z.globalAlpha*=.6;Z.fillRect(-b.w/2,-b.h*s/2,b.w,b.h*s||1)}Z.restore()}
   else if(b.k===1){if(b.sway!=null)b.x+=Math.sin(b.sway+=dt*4)*18*dt;Z.fillRect(b.x-b.w/2,b.y-b.w/2,b.w,b.w)}
   else{Z.globalAlpha=.34;Z.fillRect(b.x,b.y,b.w,b.h)}
  }
  Z.globalAlpha=1;if(bits.length||sky)requestAnimationFrame(f);else{fxid++;Z.clearRect(0,0,FW,FH)}
 };
 requestAnimationFrame(f);
}
