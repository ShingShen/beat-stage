/* ---------- 事件 ---------- */
const radio=(id,k,num)=>$(id).addEventListener('change',e=>{S[k]=num?+e.target.value:e.target.value;texts();save()});
radio('diffs','diff',1);radio('lens','secs',1);radio('lims','lim',1);radio('wlens','wlen',1);radio('hlens','hlen',1);radio('puns','pun');radio('cfs','cf',1);radio('cds','cd',1);$('puns').addEventListener('change',()=>drawSlots());
const cnt=n=>{S.n=clamp(n,1,MAXN);resize();deal();texts();save()};on('nm',()=>cnt(S.n-1));on('np',()=>cnt(S.n+1));$('nr').addEventListener('input',e=>cnt(+e.target.value));
$('mech').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;const k=b.dataset.st,L=OPT[k];S[k]=L[clamp(L.indexOf(S[k])+ +b.dataset.d,0,L.length-1)];texts();save()});
for(const[id,k]of[['many','v'],['cgv','c'],['tunes','s']])$(id).addEventListener('change',e=>{addFiles([...e.target.files],k);e.target.value=''});
on('mix',()=>{const free=slots.some(s=>!s.pin);if(!of('v').length)return toast('先放影片，才有東西可以洗');deal();toast(free?'已重新分配沒有指定影片的關卡':'每一關都指定了影片，把關卡改成「隨機」才會洗到')});
on('more',()=>{more=!more;drawSlots()});
const slotOf=k=>k==='p'?pslot:k==='w'||k==='h'?finSlot(k):slots[k];
document.querySelectorAll('.sw').forEach(w=>w.addEventListener('change',e=>{const t=e.target;if(t.dataset.up){const k=t.dataset.up,w=k==='w'||k==='h';addFiles([...t.files].slice(0,w?99:1),w?k:'v',slotOf(k));t.value=''}else if(t.dataset.slot){const s=slotOf(t.dataset.slot);s.pin=t.value||null;if(!s.pin&&slots.includes(s))deal();else drawSlots();$(t.id).focus({preventScroll:true})}else if(t.dataset.mus){slotOf(t.dataset.mus).m=t.value;pins();const s=slotOf(t.dataset.mus),v=slotVid(s);if(t.value==='own'&&!hasBeat(v)&&(v||slots.includes(s)))toast('這支影片沒抓到節拍，會改用其他音樂。可以在影片下方點開，自己打節奏')}}));
$('home').addEventListener('click',e=>{const d=e.target.closest('[data-del]'),l=e.target.closest('[data-lab]');if(d)remove(d.dataset.del);else if(l)openLab(l.dataset.lab)});
for(const b of document.querySelectorAll('[data-try]'))b.addEventListener('click',()=>{hush();trial(b.dataset.try)});
for(const i of['mv','cv','vv','lag'])$(i).addEventListener('input',e=>{S[i]=+e.target.value;vol();texts();save()});
const CKS=['snd','rnd','rate','auto','turn','keep','sv','ss','sg','cg'];for(const i of CKS)$(i).addEventListener('change',e=>{S[i]=e.target.checked;save()});
$('cg').addEventListener('change',texts);for(const i of['sv','ss','sg'])$(i).addEventListener('change',e=>{if(!S.sv&&!S.ss&&!S.sg){S[i]=true;e.target.checked=true;save();toast('至少要留一種音樂來源')}});
$('keep').addEventListener('change',()=>{if(S.keep)items.filter(v=>!v.bad).forEach(v=>{put(v);note(v)});else{drop();toast('已清掉保存的檔案，這次還能繼續玩')}});
// 設定頁的聲音：同步測試和曲風試聽一次只放一個
const hush=()=>{if(hs){stop();sil?.pause()}hs='';$('sync').textContent='測試同步';drawGen()};
$('gens').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const{pv,tg,all}=b.dataset;
 if(pv){const same=hs===pv;hush();$(b.id).focus({preventScroll:true});if(same||!await audio()||mode!=='home')return;const g=GEN.find(g=>g.id===pv),c=makeChart({D:DIFF[1],secs:20,gen:g});hs=pv;start(c,hush,{max:c.T0+14,from:c.T0,quiet:1});drawGen();$(b.id).focus({preventScroll:true});return}
 if(tg)S.off=S.off.includes(tg)?S.off.filter(x=>x!==tg):[...S.off,tg];
 else{const L=GEN.filter(g=>g.c===+all).map(g=>g.id),full=L.every(x=>!S.off.includes(x));S.off=full?[...new Set([...S.off,...L])]:S.off.filter(x=>!L.includes(x))}
 if(!open().length){S.off=S.off.filter(x=>x!==(tg||GEN.find(g=>g.c===+all).id));toast('至少要留一種曲風')}
 save();gsum();drawGen();$(b.id).focus({preventScroll:true});
});
on('cyb',()=>{S.off=GEN.filter(g=>g.c<9&&g.c!==4).map(g=>g.id);save();gsum();drawGen();toast('只留下賽博曲風，其他隨時可以再打開')});
on('sync',async()=>{
 if(hs==='sync')return hush();hush();
 if(!await audio()||mode!=='home')return;const ev=[];for(let i=0;i<24;i++)ev.push({t:i*.6,f:(t,q)=>tick(t,q,i%4===0)});
 hs='sync';start({ev,dur:14.4},hush);$('sync').textContent='停止測試';
 const d=$('dot'),z=()=>{if(hs!=='sync'||!seq){d.style.background='';return}const p=clock()/.6;d.style.background=p>0&&p%1<.2?'#f7ef2f':'';requestAnimationFrame(z)};z();
});
on('go',()=>{hush();begin()});on('cont',()=>{hush();const r=lastRun();if(r)begin(r);else texts()});
on('bpause',pause);on('bmiss',()=>miss(1));on('bundo',()=>miss(-1));on('brest',rest);
if(document.fullscreenEnabled){$('bfs').hidden=false;on('bfs',()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('這裡不能切換全螢幕'))})}
addEventListener('keydown',e=>{if(mode==='lab'&&lab?.rec&&e.code==='Space'){e.preventDefault();if(!e.repeat)tapIt();return}if(mode!=='play'||e.repeat)return;const k=e.key.toLowerCase(),d='dfjk'.indexOf(k);if(G?.fin?.kind==='win'&&d>=0)hit(d,FW*(d*.25+.125),FH*.8);else if(e.code==='Space'||e.key==='Escape'){e.preventDefault();pause()}else if(k==='m')miss(1);else if(k==='r')rest()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)return;if(mode==='play')pause();else if(mode==='warn'){clearInterval(cd);cd=0;stop();halt();askPause()}else if(mode==='home')hush();else if(mode==='lab'){if(lab.rec)lab.rec=null;stopLab();drawLabUI()}else if(mode==='pun'&&cd)$('bw').click();else if(mode==='gate')G.end.hold=1;else if(seq&&mode==='intro'){stop();$('bt').textContent='播放音樂'}sil?.pause()});
on('bturn',()=>{S.turn=!$('stage').classList.contains('turn');$('turn').checked=S.turn;save();layout()});on('bzoom',()=>{const k=wide()?'fw':'fp';S[k]=!S[k];save();layout()});
const laneRO=new ResizeObserver(()=>requestAnimationFrame(()=>{layout();if(mode==='lab')labDraw(lab.pos)}));laneRO.observe(C);laneRO.observe($('view'));
document.fonts?.load('40px "WDXL Lubrifont TC"','拍休息').catch(()=>{});

/* ---------- 開機 ---------- */
function boot(d){
 let o={};try{o=JSON.parse(localStorage.getItem(KEY))||{}}catch{}Object.assign(o,d?.S);
 if(typeof o.pun==='boolean')o.pun=o.pun?'ask':'off';   // 舊版只有開和關
 for(const k in S)if(k!=='v'&&typeof o[k]===typeof S[k])S[k]=o[k];if(!DIFF[S.diff])S.diff=1;if(!LENS.includes(S.secs))S.secs=45;if(!LIMS.includes(S.lim))S.lim=300;for(const k of['wlen','hlen'])if(!FLEN.includes(S[k]))S[k]=0;if(!['off','ask','auto'].includes(S.pun))S.pun='ask';S.n=clamp(Math.round(S.n),1,MAXN);
 for(const k in OPT)if(!OPT[k].includes(S[k]))S[k]={rp:3,re:2,rl:10,cl:15}[k];S.cf=clamp(S.cf|0,0,2);S.cd=clamp(S.cd|0,0,2);if(!S.sv&&!S.ss&&!S.sg)S.sg=true;for(const k of['log','off','pins','mus'])if(!Array.isArray(S[k]))S[k]=[];if(!open().length)S.off=[];
 for(const i of['mv','cv','vv','lag'])$(i).value=S[i];for(const i of CKS)$(i).checked=S[i];
 resize();slots.forEach((s,i)=>{if(S.pins[i]==='demo')s.pin='demo'});if(S.ppin==='demo')pslot.pin='demo';if(S.wpin==='demo')wslot.pin='demo';if(S.hpin==='demo')hslot.pin='demo';for(const[s,m]of[[wslot,S.wmus],[hslot,S.hmus]])if(m==='own'||m==='gen')s.m=m;drawSet();deal();drawAll();restore().finally(()=>{ready=true;pins()});
}
