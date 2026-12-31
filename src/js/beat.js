/* ---------- 抓節拍 ----------
 輸入單聲道取樣，輸出每一拍的時間、每拍四個十六分位置的強度，還有這首歌適不適合拿來打拍。
 只做計算、不碰畫面，所以能丟到 Worker 跑，手機不會卡住。 */
function analyse(x,sr){
 function big(re,im){const n=re.length,c=new Float64Array(n/2),s=new Float64Array(n/2);for(let i=0;i<n/2;i++){c[i]=Math.cos(2*Math.PI*i/n);s[i]=-Math.sin(2*Math.PI*i/n)}
  for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let l=2;l<=n;l<<=1){const h=l>>1,d=n/l;for(let a=0;a<n;a+=l)for(let k=0;k<h;k++){const w=k*d,p=a+k,q=p+h,tr=re[q]*c[w]-im[q]*s[w],ti=re[q]*s[w]+im[q]*c[w];re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti}}}
 const N=1024,H=256,fr=sr/H,M=Math.floor((x.length-N)/H)+1,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 let e2=0,pk=0;for(let i=0;i<x.length;i++){const v=x[i];e2+=v*v;if(v>pk)pk=v;else if(-v>pk)pk=-v}
 const rms=Math.sqrt(e2/Math.max(1,x.length)),dur=x.length/sr;
 if(M<fr*4||rms<1e-4)return{dur,rms,pk,conf:0,bpm:0,beats:[],st:[],en:[]};

 // 1. 每一格(約 11.6 毫秒)各頻帶變大多少：變大的瞬間就是有東西敲下去
 const NB=32,top=Math.min(10000,sr*.48),lg=i=>40*(top/40)**(i/NB),bin=[];
 for(let b=0;b<NB;b++){const a=Math.max(1,Math.round(lg(b)*N/sr)),z=Math.max(a+1,Math.round(lg(b+1)*N/sr));bin.push([a,z])}
 const win=new Float32Array(N),cos=new Float32Array(N/2),sin=new Float32Array(N/2),rev=new Uint16Array(N);
 for(let i=0;i<N;i++){win[i]=.5-.5*Math.cos(2*Math.PI*i/N);let r=0;for(let k=1,q=N>>1;k<N;k<<=1,q>>=1)if(i&k)r|=q;rev[i]=r}
 for(let i=0;i<N/2;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=-Math.sin(2*Math.PI*i/N)}
 const re=new Float32Array(N),im=new Float32Array(N),L=new Float32Array(M*NB),en=new Float32Array(M),sc=.1/rms;
 const fft=()=>{for(let s=2;s<=N;s<<=1){const h=s>>1,d=N/s;for(let a=0;a<N;a+=s)for(let k=0;k<h;k++){const w=k*d,p=a+k,q=p+h,tr=re[q]*cos[w]-im[q]*sin[w],ti=re[q]*sin[w]+im[q]*cos[w];re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti}}};
 for(let n=0;n<M;n+=2){ // 兩格併成一個複數 FFT，省一半時間
  const a=n*H,two=n+1<M;for(let i=0;i<N;i++){const j=rev[i],w=win[i]*sc;re[j]=x[a+i]*w;im[j]=two?x[a+H+i]*w:0}
  fft();
  for(let b=0;b<NB;b++){let s1=0,s2=0;for(let k=bin[b][0];k<bin[b][1];k++){const c=re[k],d=im[k],g=re[N-k],h=im[N-k],r1=c+g,i1=d-h,r2=d+h,i2=g-c;s1+=r1*r1+i1*i1;s2+=r2*r2+i2*i2}
   const w=bin[b][1]-bin[b][0];L[n*NB+b]=Math.log1p(6*Math.sqrt(s1/w)*.5);en[n]+=s1;if(two){L[(n+1)*NB+b]=Math.log1p(6*Math.sqrt(s2/w)*.5);en[n+1]+=s2}}
 }
 const O=new Float32Array(M),Lo=new Float32Array(M),low=bin.findIndex((_,b)=>lg(b)>170);
 for(let n=2;n<M;n++){let s=0,l=0;for(let b=0;b<NB;b++){const p=(n-2)*NB+b,m=Math.max(L[p],b?L[p-1]:0,b<NB-1?L[p+1]:0),d=L[n*NB+b]-m;if(d>0){s+=d;if(b<low)l+=d}}O[n]=s;Lo[n]=l}

 // 2. 扣掉附近的平均、除以附近的起伏，讓安靜段落和大聲段落一樣好認
 const level=(a,half,big)=>{const o=new Float32Array(M),c=new Float64Array(M+1),q=new Float64Array(M+1);for(let i=0;i<M;i++)c[i+1]=c[i]+a[i];
  for(let i=0;i<M;i++){const u=Math.max(0,i-half),v=Math.min(M,i+half+1);o[i]=Math.max(0,a[i]-(c[v]-c[u])/(v-u))}
  for(let i=0;i<M;i++)q[i+1]=q[i]+o[i]*o[i];const all=Math.sqrt(q[M]/M)||1;
  const r=new Float32Array(M);for(let i=0;i<M;i++){const u=Math.max(0,i-big),v=Math.min(M,i+big+1);r[i]=o[i]/(Math.sqrt((q[v]-q[u])/(v-u))*.8+all*.2)}return r};
 const F=level(O,Math.round(fr*.4),Math.round(fr*4)),FL=level(Lo,Math.round(fr*.4),Math.round(fr*4));

 // 3. 每 1.5 秒看前後共 10 秒，量「隔多久會重複」，找出速度；允許歌中間慢慢變速
 const K=120,per=i=>fr*60/(48*(216/48)**(i/(K-1))),W=Math.round(fr*5),step=Math.round(fr*1.5),nw=Math.max(1,Math.ceil(M/step)),ml=Math.ceil(per(0)*4)+3,S=[];
 const AG=new Float64Array(ml+1);let g0=0;
 for(let w=0;w<nw;w++){
  const c=Math.min(M-1,w*step),u=Math.max(0,c-W),v=Math.min(M,c+W),A=new Float64Array(ml+1);
  for(let l=0;l<=ml;l++){let s=0;const z=v-l;for(let i=u;i<z;i++)s+=F[i]*F[i+l]+FL[i]*FL[i+l]*.5;A[l]=z>u+fr?s/(z-u):0}
  {let m=0,n=0;for(let l=Math.round(fr*.25);l<=ml;l++)if(A[l]){m+=A[l];n++}m/=n||1;for(let l=0;l<=ml;l++)A[l]=Math.max(-.3*A[0],A[l]-m);for(let l=0;l<=ml;l++)AG[l]+=A[l]}   // 扣掉平均，只留真正的重複
  g0+=A[0];
  const at=(t,r)=>{let m=0;for(let l=Math.max(1,Math.floor(t-r));l<=Math.min(ml,Math.ceil(t+r));l++)if(A[l]>m)m=A[l];return m},row=new Float64Array(K);
  for(let i=0;i<K;i++){const t=per(i),bpm=fr*60/t;let s=at(t,1)+at(2*t,1.5)*.8+at(4*t,2)*.9+at(t/2,.7)*.55+at(t/4,.5)*.3+at(3*t,2)*.2;
   row[i]=Math.max(0,s/(A[0]||1))*Math.exp(-.5*(Math.log2(bpm/118)/.62)**2)}
  S.push(row);
 }
 // 整首歌做一次傅立葉：電腦編的歌，拍子的頻率會像針一樣尖
 let Z=1;while(Z<M*5)Z*=2;const zr=new Float64Array(Z),zi=new Float64Array(Z);{let m=0;for(let i=0;i<M;i++)m+=F[i];m/=M;for(let i=0;i<M;i++)zr[i]=(F[i]-m)*(.5-.5*Math.cos(2*Math.PI*(i+.5)/M));big(zr,zi)}
 const spec=new Float32Array(Z/2);{let s=0;for(let i=1;i<Z/2;i++){spec[i]=Math.hypot(zr[i],zi[i]);s=Math.max(s,spec[i])}for(let i=0;i<Z/2;i++)spec[i]/=s||1}
 const mag=q=>{const k=q/60/fr*Z,i=Math.floor(k);return i+1<Z/2?spec[i]+(spec[i+1]-spec[i])*(k-i):0},prior=q=>Math.exp(-.5*(Math.log2(q/122)/.72)**2);
 // 一致性：每 8 秒各算一次相位，方向都一樣就是固定速度
 const phase=q=>{const w=2*Math.PI*q/60/fr,W8=Math.round(fr*8);let X=0,Y=0,s=0;for(let a=0;a<M;a+=W8){let x=0,y=0;for(let i=a,e=Math.min(M,a+W8);i<e;i++){x+=F[i]*Math.cos(w*i);y+=F[i]*Math.sin(w*i)}X+=x;Y+=y;s+=Math.hypot(x,y)}return{co:Math.hypot(X,Y)/(s||1),ph:Math.atan2(Y,X),m:Math.hypot(X,Y)/M}};
 const acf=t=>{const i=Math.floor(t),v=k=>k<=ml?Math.max(0,AG[k]/g0):0;return i<ml?v(i)+(v(i+1)-v(i))*(t-i):0},acs=q=>{const t=fr*60/q;return(acf(t)+acf(2*t)*.8+acf(4*t)*.9+acf(t/2)*.55+acf(t/4)*.3+acf(3*t)*.2)/3.75};
 let bq=120,bs=-1;const cand=[];for(let q=56;q<200;q*=1.0004){const z=mag(q)+mag(2*q)+mag(4*q)+mag(3*q)*.35;cand.push([q,z,acs(q)])}
 const zm=Math.max(...cand.map(c=>c[1]))||1,am0=Math.max(...cand.map(c=>c[2]))||1;for(const c of cand){const v=(c[1]/zm*.6+c[2]/am0*.7)*prior(c[0]);if(v>bs){bs=v;bq=c[0]}}

 // 3b. 不固定的歌：沿著時間挑一條最順的速度曲線，但不准跳到兩倍或一半
 const mid=Math.log(bq/48)/Math.log(216/48)*(K-1),bk=[];let cur=new Float64Array(K);
 for(let w=0;w<nw;w++){const nx=new Float64Array(K).fill(-1e9),b=new Int16Array(K);for(let i=0;i<K;i++){if(Math.abs(i-mid)>16)continue;let m=-1e9,mi=i;for(let j=Math.max(0,i-12);j<Math.min(K,i+13);j++){const c=cur[j]-Math.abs(i-j)*.05;if(c>m){m=c;mi=j}}nx[i]=m+S[w][i];b[i]=mi}cur=nx;bk.push(b)}
 let bi=0;for(let i=0;i<K;i++)if(cur[i]>cur[bi])bi=i;const path=new Array(nw);for(let w=nw-1;w>=0;w--){path[w]=bi;bi=bk[w][bi]}
 const tau=new Float32Array(nw);for(let w=0;w<nw;w++){const i=path[w],r=S[w],a=i?r[i-1]:0,b=r[i],c=i<K-1?r[i+1]:0,d=a-2*b+c;tau[w]=per(i+(d<0?clamp(.5*(a-c)/d,-.5,.5):0))}
 const T=n=>{const q=n/step,i=Math.min(nw-1,Math.floor(q)),j=Math.min(nw-1,i+1);return tau[i]+(tau[j]-tau[i])*(q-i)};

 // 4. 分辨正拍和反拍：整體力道、中頻(人聲、和弦)、小鼓那段頻率最準，再看敲下去之後有沒有變大聲（權重用三十幾首真歌調過）
 const band=(a,z)=>[...Array(NB).keys()].filter(b=>lg(b)>=a&&lg(b)<z),mib=band(180,2200),snb=band(1200,5000);
 const G=new Float32Array(M);for(let i=0;i<M;i++){let s=0;for(let k=-2;k<=2;k++){const v=F[i+k];if(v)s+=v*[.35,.75,1,.75,.35][k+2]}G[i]=s/3.2+(FL[i]||0)*.1}
 const near=(a,t,r)=>{let m=0;for(let i=Math.max(0,Math.ceil(t-r));i<=Math.min(M-1,Math.floor(t+r));i++)if(a[i]>m)m=a[i];return m};
 const hitv=t=>{const v=new Float32Array(NB),c=Math.round(t);for(let q=0;q<NB;q++){let m=0;for(let i=Math.max(2,c-2);i<=Math.min(M-1,c+2);i++){const d=L[i*NB+q]-L[(i-2)*NB+q];if(d>m)m=d}v[q]=m}return v};
 const feel=b=>{let f=0,m=0,k=0,e=0;for(const t of b){const v=hitv(t),c=Math.round(t);f+=near(F,t,2);for(const q of mib)m+=v[q]/mib.length;for(const q of snb)k+=v[q]/snb.length;let u=0,w=0;for(let i=1;i<7;i++){u+=en[Math.min(M-1,c+i)];w+=en[Math.max(0,c-i)]}e+=Math.log((u+1e-3)/(w+1e-3))}const c=b.length||1;return[f/c,m/c,k/c,e/c]};
 const vote=list=>{const f=list.map(feel),g=[0,1,2].map(k=>f.reduce((s,x)=>s+Math.log(x[k]+1e-4),0)/f.length),ge=f.reduce((s,x)=>s+x[3],0)/f.length;let bi=0,bv=-1e9;
  f.forEach((x,i)=>{const v=[.8,.87,1].reduce((s,w,k)=>s+w*Math.tanh((Math.log(x[k]+1e-4)-g[k])/.35),0)+.3*Math.tanh((x[3]-ge)/.8);if(v>bv){bv=v;bi=i}});return bi};

 // 5. 固定速度：直接鋪一條筆直的格線；會變速：動態規劃，一拍一拍找
 let b=null,fix=false,deep=0,co=0,eq=0;{
  const hs=[1,2,3,4].map(h=>({h,...phase(bq*h)})),w=hs.reduce((a,c)=>a.m*a.co>c.m*c.co?a:c);
  let same=0,sum=0;for(let i=0;i<nw;i++){const v=Math.max(...S[i])**2;sum+=v;if(Math.abs(Math.log(tau[i]*bq/60/fr))<.024)same+=v}
  let mf=0;for(let i=0;i<M;i++)mf+=F[i];deep=2*w.m/(mf/M||1);co=w.co;eq=same/(sum||1);
  if(w.co>.8&&eq>=.7){
   let q=bq*w.h,bw=w;for(let r=.0012;r>1e-5;r*=.6)for(const k of[-1,-.5,.5,1]){const p=phase(bw.q?bw.q*(1+k*r):q*(1+k*r));if(p.m>bw.m){bw={...p,h:w.h,q:(bw.q||q)*(1+k*r)}}}
   q=bw.q||q;const P0=fr*60/q,o=((bw.ph/(2*Math.PI)*P0)%P0+P0)%P0,P=P0*w.h,sub=w.h===1?2:w.h===2?2:w.h,list=[];
   for(let j=0;j<sub;j++){const l=[];for(let t=(o+P*j/sub)%P;t<M-1;t+=P)l.push(t);list.push(l)}
   b=list[vote(list)];fix=true;
  }
 }
 if(!b){
  const D=new Float64Array(M),P=new Int32Array(M);
  for(let i=0;i<M;i++){const t=T(i),a=Math.round(i-2*t),z=Math.round(i-t/2);let m=0,mi=-1;for(let j=Math.max(0,a);j<=z;j++){const q=Math.log((i-j)/t),c=D[j]-q*q*55;if(c>m){m=c;mi=j}}D[i]=G[i]+m;P[i]=mi}
  let end=M-1,bm=-1;for(let i=Math.max(0,M-Math.round(T(M-1)*1.2));i<M;i++)if(D[i]>bm){bm=D[i];end=i}
  let B=[];for(let i=end;i>=0;i=P[i])B.push(i);B.reverse();
  if(B.length<6)return{dur,rms,pk,conf:0,bpm:0,beats:[],st:[],en:[]};
  while(B[0]-T(B[0])>0)B.unshift(B[0]-T(B[0]));while(B[B.length-1]+T(M-1)<M-1)B.push(B[B.length-1]+T(M-1));
  // 真人演奏的拍子只做局部平滑
  const val=t=>{const i=Math.floor(t),f=t-i;return i<0||i+1>=M?0:G[i]*(1-f)+G[i+1]*f};
  const sm=(b,h)=>b.map((_,i)=>{const u=Math.max(0,i-h),v=Math.min(b.length-1,i+h);let n=0,sx=0,sy=0,sxx=0,sxy=0;for(let j=u;j<=v;j++){const w=1+val(b[j]),X=j-i;n+=w;sx+=w*X;sy+=w*b[j];sxx+=w*X*X;sxy+=w*X*b[j]}const d=n*sxx-sx*sx;return d?(sy*sxx-sx*sxy)/d:b[i]});
  const l=sm(B,3),h=l.slice(1).map((v,i)=>(v+l[i])/2);b=vote([l,h])?h:l;
 }
 // 整條格線再微調，讓拍點剛好落在敲下去的瞬間（搖擺的歌會差十幾毫秒）
 {const at=t=>{const i=Math.floor(t),f=t-i;return i<0||i+1>=M?0:G[i]*(1-f)+G[i+1]*f},v=[];for(let d=-2;d<=2;d+=.25){let s=0;for(const t of b)s+=at(t+d);v.push(s)}const i=v.indexOf(Math.max(...v)),a=v[i-1],c=v[i+1],q=a!=null&&c!=null&&a-2*v[i]+c<0?.5*(a-c)/(a-2*v[i]+c):0,d=-2+(i+q)*.25;b=b.map(t=>t+d)}
 const mean=b=>{let s=0;for(const t of b)s+=near(G,t,1);return s/b.length};

 // 6. 整理成遊戲要用的資料：每拍四格強度、每拍音量、幾拍一小節、第一拍在哪、後半拍偏多少(搖擺)
 const prof=new Float64Array(24);for(let i=0;i<b.length-1;i++)for(let k=0;k<24;k++)prof[k]+=near(F,b[i]+(b[i+1]-b[i])*k/24,.6);
 let ob=12;for(let k=10;k<=17;k++)if(prof[k]>prof[ob])ob=k;const sw=prof[ob]>prof[12]*1.25&&ob>=14?ob/24:.5;
 const pos=sw>.5?[0,sw*.5,sw,(1+sw)/2]:[0,.25,.5,.75],raw=[],lo=[],vol=[];
 for(let i=0;i<b.length;i++){const t=b[i],g=i+1<b.length?b[i+1]-t:t-b[i-1],r=Math.max(1.5,g*.07);raw.push(pos.map(p=>near(F,t+p*g,r)));lo.push(near(FL,t,r));let s=0,n=0;for(let k=Math.floor(t);k<Math.min(M,t+g);k++){s+=en[Math.max(0,k)]||0;n++}vol.push(Math.sqrt(s/Math.max(1,n)))}
 const sorted=a=>Float64Array.from(a).sort(),p95=a=>{const s=sorted(a);return s[Math.floor(s.length*.95)]||1},hi=p95(raw.flat()),hv=p95(vol);
 // 小節：比較每 3 拍和每 4 拍重複的程度；第一拍通常低音最重、和弦也在那裡換
 const chg=b.map((t,i)=>{let s=0;const a=Math.floor(t),g=Math.max(2,Math.floor((b[i+1]??t+20)-t));if(i&&a+g<M&&a-g>=0)for(let q=0;q<NB;q++){let u=0,v=0;for(let k=2;k<g;k+=3){u+=L[(a+k)*NB+q];v+=L[(a-k)*NB+q]}s+=Math.abs(u-v)}return s/g});
 const mc=p95(chg)||1,ml2=p95(lo)||1,acc=b.map((_,i)=>lo[i]/ml2*.6+raw[i][0]/hi*.3+chg[i]/mc*.8),am=acc.reduce((a,c)=>a+c,0)/acc.length;
 const lag=k=>{let s=0,n=0;for(let i=0;i+k<acc.length;i++){s+=(acc[i]-am)*(acc[i+k]-am);n++}return n?s/n:0},bar=lag(3)>Math.max(lag(4),lag(2))*1.35&&lag(3)>0&&lag(6)>0?3:4;
 let ph=0,pm=-1;for(let k=0;k<bar;k++){let s=0,n=0;for(let i=k;i<acc.length;i+=bar){s+=acc[i];n++}if(s/n>pm){pm=s/n;ph=k}}
 // 有沒有節拍：拍子的頻率在整首歌裡有多突出(deep)、重複性(rp)、拍點上的力道比平均高多少(con)。講話、風聲、雜音這三項都很低
 let gm=0;for(let i=0;i<M;i++)gm+=G[i];gm/=M;const onb=mean(b),con=onb/(gm||1);let rp=0;for(let i=0;i<K;i++){const t=Math.round(per(i));if(AG[t]/g0>rp)rp=AG[t]/g0}
 const iv=b.slice(1).map((v,i)=>v-b[i]).sort((a,c)=>a-c),bpm=60*fr/iv[iv.length>>1],off=(N/2-H)/sr+.005;
 return{dur,rms,pk,bpm,fix,co,deep,eq,con,rp,conf:clamp(clamp((deep-.45)/.6,0,1)*.5+clamp((rp-.12)/.18,0,1)*.6+clamp((con-2)/3,0,1)*.1+(fix?clamp((con-2.3)/1.5,0,1)*.35:0),0,1),bar,ph,sw,beats:b.map(t=>t/fr+off),st:raw.map(r=>r.map(v=>clamp(Math.round(v/hi*200),0,255))),en:vol.map(v=>clamp(Math.round(v/hv*200),0,255))};
}
if(typeof module!=='undefined')module.exports=analyse;
