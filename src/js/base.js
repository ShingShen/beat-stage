const $=i=>document.getElementById(i),R=Math.random,pick=a=>a[Math.floor(R()*a.length)],clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const shuffle=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.floor(R()*i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nap=t=>new Promise(r=>setTimeout(r,t));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
