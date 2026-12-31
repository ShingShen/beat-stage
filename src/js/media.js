/* ---------- 讀檔案裡的聲音 ----------
 手機錄的影片動輒幾百 MB，整個讀進記憶體會當掉。MP4、MOV、M4A 先讀目錄，只挑出需要的那段聲音來解碼；其他格式才整檔解。 */
const PRE=8,RAWMAX=16e7,LEARN=480;   // 每段多解幾格暖身；整檔解碼的大小上限；最多分析幾秒
const bytes=async(f,a,b)=>new Uint8Array(await f.slice(a,b).arrayBuffer());
async function soundIndex(f){
 const h=await bytes(f,0,16),tag=String.fromCharCode(...h.slice(4,8));
 if(/^(ftyp|moov|mdat|wide|free|skip|pnot)$/.test(tag)){const x=await mp4Index(f);if(x)return x}
 return{raw:true,mp3:h[0]===0x49&&h[1]===0x44||h[0]===0xff&&(h[1]&0xe6)===0xe2};
}
async function mp4Index(f){
 let o=0,m=null;
 while(o<f.size&&!m){const d=new DataView((await bytes(f,o,o+16)).buffer);if(d.byteLength<8)break;let n=d.getUint32(0);const t=d.getUint32(4);if(n===1&&d.byteLength>=16)n=Number(d.getBigUint64(8));if(!n)n=f.size-o;if(n<8)break;if(t===0x6d6f6f76)m=new DataView((await bytes(f,o,o+n)).buffer);o+=n}
 if(!m)return null;
 const kids=(a,z)=>{const r=[];while(a+8<=z){let n=m.getUint32(a),q=a+8;const t=String.fromCharCode(m.getUint8(a+4),m.getUint8(a+5),m.getUint8(a+6),m.getUint8(a+7));if(n===1){n=Number(m.getBigUint64(a+8));q=a+16}if(!n)n=z-a;if(n<8||a+n>z)break;r.push({t,a:q,z:a+n});a+=n}return r},
  kid=(b,...p)=>{for(const t of p){b=b&&kids(b.a,b.z).find(k=>k.t===t)}return b};
 const root=kids(8,m.byteLength),traks=root.filter(b=>b.t==='trak');let any=false;
 for(const tr of traks){
  const hd=kid(tr,'mdia','hdlr');if(!hd||m.getUint32(hd.a+8)!==0x736f756e)continue;any=true;   // soun
  const st=kid(tr,'mdia','minf','stbl'),sd=kid(st,'stsd'),mh=kid(tr,'mdia','mdhd');if(!sd||!mh||m.getUint32(sd.a+12)!==0x6d703461)continue;   // mp4a
  let e=-1;for(let i=sd.a+16;i+4<sd.z;i++)if(m.getUint32(i)===0x65736473){e=i+4;break}if(e<0)continue;   // esds 可能包在 wave 裡，直接找
  let p=e+4,asc=null;const len=()=>{let v=0,c;do{c=m.getUint8(p++);v=v<<7|c&127}while(c&128);return v};
  while(p<sd.z){const t=m.getUint8(p++),n=len();if(t===3){const fl=m.getUint8(p+2);p+=3+(fl&128?2:0)+(fl&64?1+m.getUint8(p+3):0)+(fl&32?2:0)}else if(t===4){if(m.getUint8(p)!==0x40&&m.getUint8(p)!==0x67)break;p+=13}else if(t===5){asc=[];for(let i=0;i<n;i++)asc.push(m.getUint8(p+i));break}else p+=n}
  if(!asc||asc.length<2)continue;
  let bp=0;const bits=n=>{let v=0;while(n--){v=v*2+((asc[bp>>3]??0)>>(7-(bp&7))&1);bp++}return v};
  let aot=bits(5);if(aot===31)aot=32+bits(6);let fi=bits(4);if(fi===15)continue;const ch=bits(4);if(aot===5||aot===29){const x=bits(4);if(x===15)bits(24);aot=bits(5)}
  if(aot<1||aot>4||!ch||ch>7)continue;
  const rate=[96e3,88200,64e3,48e3,44100,32e3,24e3,22050,16e3,12e3,11025,8e3,7350][fi];if(!rate)continue;
  const sz=kid(st,'stsz'),sc=kid(st,'stsc'),c4=kid(st,'stco'),c8=kid(st,'co64');if(!sz||!sc||!(c4||c8))continue;
  const one=m.getUint32(sz.a+4),n=m.getUint32(sz.a+8);if(!n)continue;   // 分段式 MP4 沒有這張表，改走整檔解碼
  const siz=new Uint32Array(n),off=new Float64Array(n);for(let i=0;i<n;i++)siz[i]=one||m.getUint32(sz.a+12+i*4);
  const cb=c4||c8,nc=m.getUint32(cb.a+4),ns=m.getUint32(sc.a+4);let s=0;
  for(let i=0,k=0;i<nc&&s<n;i++){while(k+1<ns&&m.getUint32(sc.a+8+(k+1)*12)<=i+1)k++;let q=c4?m.getUint32(cb.a+8+i*4):Number(m.getBigUint64(cb.a+8+i*8));for(let j=m.getUint32(sc.a+12+k*12);j--&&s<n;s++){off[s]=q;q+=siz[s]}}
  // 剪輯表：編碼器多塞的開頭要跳過，畫面和聲音才會對齊
  const ts=m.getUint32(mh.a+(m.getUint8(mh.a)?20:12)),el=kid(tr,'edts','elst');let skip=0;if(el&&m.getUint32(el.a+4)){const v1=m.getUint8(el.a),t=v1?Number(m.getBigInt64(el.a+16)):m.getInt32(el.a+12);if(t>0)skip=t/ts}
  return{n:s,rate,siz,off,skip:Math.min(skip,1),fps:rate/1024,dur:s*1024/rate-Math.min(skip,1),ch,asc:[aot<<3|fi>>1,(fi&1)<<7|ch<<3],head:[0xff,0xf1,(aot-1)<<6|fi<<2|ch>>2,(ch&3)<<6]};
 }
 return any?null:{none:true};
}
// 讀出第 a 到 b 格聲音，連在一起的一次讀完
async function frames(f,x,a,b){
 const job=[];for(let i=a;i<b;){let j=i+1;while(j<b&&x.off[j]===x.off[j-1]+x.siz[j-1])j++;job.push(bytes(f,x.off[i],x.off[j-1]+x.siz[j-1]));i=j}
 const p=await Promise.all(job),o=new Uint8Array(p.reduce((s,d)=>s+d.length,0));let w=0;for(const d of p){o.set(d,w);w+=d.length}return o;
}
// 包成標準 M4A，Safari 和 Chrome 都吃
function asM4a(x,a,b,d){
 const u=(n,k=4)=>Array.from({length:k},(_,i)=>Math.floor(n/2**(8*(k-1-i)))&255),t=s=>[...s].map(c=>c.charCodeAt(0)),z=n=>new Array(n).fill(0),box=(n,...p)=>{const q=p.flat();return[...u(q.length+8),...t(n),...q]},
  n=b-a,dur=n*1024,mat=[...u(65536),...z(12),...u(65536),...z(12),...u(0x40000000)],
  esds=box('esds',u(0),[3,25],u(1,2),0,[4,17,0x40,0x15],z(3),u(0),u(0),[5,2],x.asc,[6,1,2]),
  mp4a=box('mp4a',z(6),u(1,2),z(8),u(x.ch,2),u(16,2),z(4),u(x.rate,2),z(2),esds),siz=[];for(let i=a;i<b;i++)siz.push(...u(x.siz[i]));
 const moov=at=>box('moov',box('mvhd',u(0),z(8),u(x.rate),u(dur),u(65536),u(256,2),z(10),mat,z(24),u(2)),box('trak',box('tkhd',u(7),z(8),u(1),z(4),u(dur),z(8),z(4),u(256,2),z(2),mat,z(8)),
  box('mdia',box('mdhd',u(0),z(8),u(x.rate),u(dur),u(0x55c4,2),z(2)),box('hdlr',z(8),t('soun'),z(13)),box('minf',box('smhd',z(8)),box('dinf',box('dref',u(0),u(1),box('url ',u(1)))),
   box('stbl',box('stsd',u(0),u(1),mp4a),box('stts',u(0),u(1),u(n),u(1024)),box('stsc',u(0),u(1),u(1),u(n),u(1)),box('stsz',u(0),u(0),u(n),siz),box('stco',u(0),u(1),u(at)))))));
 const ft=box('ftyp',t('M4A '),u(512),t('M4A isommp42')),m=moov(ft.length+moov(0).length+8),o=new Uint8Array(ft.length+m.length+8+d.length);o.set(ft);o.set(m,ft.length);o.set([...u(d.length+8),...t('mdat')],ft.length+m.length);o.set(d,ft.length+m.length+8);return o.buffer;
}
// 或包成 AAC 串流
function asAdts(x,a,b,d){
 const o=new Uint8Array(d.length+(b-a)*7);let w=0,r=0;for(let k=a;k<b;k++){const z=x.siz[k],l=z+7;o.set(x.head,w);o[w+3]|=l>>11;o[w+4]=l>>3&255;o[w+5]=(l&7)<<5|31;o[w+6]=0xfc;o.set(d.subarray(r,r+z),w+7);r+=z;w+=l}return o.buffer;
}
const decode=(ctx,b)=>new Promise((ok,no)=>{const p=ctx.decodeAudioData(b,ok,e=>no(e||Error('decode')));p&&p.catch&&p.catch(no)});
let whole={};   // 整檔解碼的結果只留最近一份，省記憶體
// 取出 t0 到 t1 秒的聲音，回傳 {buf, off}：off 是 t0 在 buf 裡的秒數
async function pull(it,t0,t1,ctx){
 const x=it.ix||(it.ix=await soundIndex(it.f));if(x.none)throw Error('none');
 if(!x.raw){
  const a=Math.max(0,Math.floor((t0+x.skip)*x.fps)-PRE),b=Math.min(x.n,Math.ceil((t1+x.skip)*x.fps)+3);
  let err;const d=await frames(it.f,x,a,b);for(const wrap of x.wrap?[x.wrap]:[asM4a,asAdts])try{const buf=await decode(ctx,wrap(x,a,b,d));if(buf.duration<(b-a)/x.fps*.5)throw Error('short');x.wrap=wrap;return{buf,off:t0+x.skip-a/x.fps}}catch(e){err=e}
  if(it.f.size>RAWMAX)throw err;it.ix={raw:true}   // 都不行才整檔解碼
 }
 const key=it.id+'@'+ctx.sampleRate;
 if(whole.key!==key){whole={};const f=it.ix.mp3&&it.f.size>28e6?it.f.slice(0,28e6):it.f;if(f.size>RAWMAX)throw Error('big');whole={key,buf:await decode(ctx,await f.arrayBuffer())}}
 return{buf:whole.buf,off:t0};
}

/* 分析一支影片或一首歌的節拍；計算丟到背景執行緒，沒有的話就直接算 */
let brain;const crunch=(pcm,sr)=>new Promise((ok,no)=>{
 try{if(!brain){brain=new Worker(URL.createObjectURL(new Blob([analyse+';onmessage=e=>{try{postMessage(analyse(e.data.pcm,e.data.sr))}catch(x){postMessage({err:String(x)})}}'],{type:'text/javascript'})))}
  brain.onmessage=e=>e.data.err?no(Error(e.data.err)):ok(e.data);brain.onerror=e=>{e.preventDefault?.();brain=null;try{ok(analyse(pcm,sr))}catch(x){no(x)}};brain.postMessage({pcm,sr})}
 catch{setTimeout(()=>{try{ok(analyse(pcm,sr))}catch(x){no(x)}},30)}
});
async function learn(it){
 const O=window.OfflineAudioContext||window.webkitOfflineAudioContext,sr=22050,ctx=new O(1,1,sr);it.ix=null;
 let first=await pull(it,0,45,ctx);const x=it.ix,dur=Math.min(LEARN,x.raw?first.buf.duration:x.dur),pcm=new Float32Array(Math.ceil(dur*sr)),L=x.raw?dur:45;
 for(let t=0;t<dur;t+=L){const{buf,off}=t?await pull(it,t,Math.min(dur,t+L),ctx):first,n=buf.numberOfChannels,s=Math.round(off*sr),w=Math.round(t*sr),m=Math.min(Math.round(L*sr),pcm.length-w,buf.length-s);
  for(let c=0;c<n;c++){const d=buf.getChannelData(c);for(let i=0;i<m;i++)pcm[w+i]+=d[s+i]/n}first=null}
 whole={};const r=await crunch(pcm,sr);
 return{v:1,dur:+dur.toFixed(2),bpm:+r.bpm.toFixed(2),conf:+r.conf.toFixed(2),fix:!!r.fix,bar:r.bar||4,ph:r.ph||0,sw:r.sw||.5,rms:r.rms,pk:r.pk,beats:r.beats.map(t=>+t.toFixed(4)),st:r.st,en:r.en};
}
