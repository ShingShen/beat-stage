"""主視覺：雨夜霓虹巷弄。用程式產生窗戶、雨絲、音波環，輸出一段 SVG。"""
import math,random
random.seed(7)
P=lambda *a:''.join(a)
f=lambda v:('%.2f'%v if abs(v)<1 else '%.1f'%v).rstrip('0').rstrip('.')
CY,MG,YE,OR,VI='#19f0e0','#ff2e7e','#f7ef2f','#ff7a2f','#9d5bff'
def rect(x,y,w,h):return f'M{f(x)} {f(y)}h{f(w)}v{f(h)}h{f(-w)}z'
# 遠方大樓
def skyline(y0,lo,hi,wmin,wmax,seed):
    r=random.Random(seed);x=-10;d=f'M-10 {y0}';win='';
    while x<810:
        w=r.uniform(wmin,wmax);h=r.uniform(lo,hi)*(1-.45*math.exp(-((x+w/2-400)/120)**2));t=y0-h
        d+=f'V{f(t)}H{f(x+w)}'
        if r.random()<.35:d+=f'V{f(t)}'
        for yy in range(int(t)+6,int(y0)-8,8):
            for xx in range(int(x)+4,int(x+w)-4,6):
                if r.random()<.22:win+=rect(xx,yy,2.4,3)
        x+=w
    return d+f'V{y0}z',win
far,fw=skyline(318,60,150,22,46,3);mid,mw=skyline(326,40,120,34,70,11)
# 兩側樓房的窗：越靠近中間越小
def side(sign):
    warm='';cold='';dark='';bars='';r=random.Random(5 if sign<0 else 9)
    for c in range(5):
        a=1-c/5.6;b=1-(c+.72)/5.6                 # 1 是最外側
        x1=400+sign*(118+282*a);x2=400+sign*(118+282*b)
        for q in range(9):
            def yy(x,v):
                k=(abs(x-400)-118)/282;top=70-150*k;bot=332+128*k;return top+(bot-top)*v
            v1=.06+q*.1;v2=v1+.066
            p=f'M{f(x1)} {f(yy(x1,v1))}L{f(x2)} {f(yy(x2,v1))}L{f(x2)} {f(yy(x2,v2))}L{f(x1)} {f(yy(x1,v2))}z'
            z=r.random()
            if z<.2:warm+=p
            elif z<.34:cold+=p
            else:dark+=p
            if r.random()<.5: # 鐵窗
                for k in range(1,5):
                    x=x1+(x2-x1)*k/5;bars+=f'M{f(x)} {f(yy(x,v1))}V{f(yy(x,v2))}'
                m=(v1+v2)/2;bars+=f'M{f(x1)} {f(yy(x1,m))}L{f(x2)} {f(yy(x2,m))}'
    return warm,cold,dark,bars
L=side(-1);R=side(1)
ring=''
for i in range(72):
    a=i/72*2*math.pi;h=6+20*abs(math.sin(i*.9)*math.cos(i*.37+1))**1.3+(5 if i%6==0 else 0)
    ring+=f'M{f(400+math.cos(a)*92)} {f(172+math.sin(a)*92)}L{f(400+math.cos(a)*(92+h))} {f(172+math.sin(a)*(92+h))}'
rain=['','']
for i in range(64):
    x=random.uniform(-40,860);y=random.uniform(-60,520);l=random.uniform(16,40);rain[i%2]+=f'M{f(x)} {f(y)}l{f(-l*.16)} {f(l)}'
def sign(x,y,w,h,txt,c,size,cls='',arm=0):
    n=len(txt);s=f'<g class="sg {cls}">'
    if arm:s+=f'<path d="M{f(x+w/2)} {f(y+h*.18)}h{f(arm)}M{f(x+w/2)} {f(y+h*.82)}h{f(arm)}" stroke="#05030b" stroke-width="5"/>'
    s+=f'<path d="{rect(x-7,y-7,w+14,h+14)}" fill="{c}" opacity=".13"/><path d="{rect(x,y,w,h)}" fill="#0b0716" stroke="{c}" stroke-width="3.2"/><path d="{rect(x+4.5,y+4.5,w-9,h-9)}" fill="none" stroke="{c}" stroke-width="1" opacity=".55"/><g fill="{c}" font-size="{size}" text-anchor="middle">'
    for i,ch in enumerate(txt):s+=f'<text x="{f(x+w/2)}" y="{f(y+h*(i+.5)/n+size*.36)}">{ch}</text>'
    return s+'</g></g>'
def streak(x,w,c,o,y=338,h=162):
    k=x-400;return ''.join(f'<path d="M{f(x-w*q/2)} {y}h{f(w*q)}l{f(k*.42+w*q*.18)} {h}h{f(-w*q*1.36)}z" fill="url(#rf-{c[1:]})" opacity="{f(o*z)}"/>' for q,z in((1.5,.22),(1,.3),(.5,.42)))
gl=''.join(f'<linearGradient id="rf-{c[1:]}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="{c}" stop-opacity=".85"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></linearGradient>' for c in(CY,MG,YE,OR,VI))
dash=''
r=random.Random(2)
for i in range(90):
    y=341+(i/90)**1.4*158;w=16+(y-338)*1.1;x=r.uniform(20,780);dash+=f'M{f(x)} {f(y)}h{f(w*r.uniform(.3,1.1))}'
svg=f'''<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMax slice" role="img" aria-label="雨夜的霓虹巷弄，戴耳機的人背對鏡頭，望著天上全息的「拍」字">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#080512"/><stop offset=".36" stop-color="#1c0a38"/><stop offset=".6" stop-color="#5b1063"/><stop offset=".68" stop-color="#d42a7c"/></linearGradient>
<linearGradient id="wl" x1="0" x2="1"><stop stop-color="#0b0818"/><stop offset="1" stop-color="#1d1036"/></linearGradient><linearGradient id="wr" x1="1" x2="0"><stop stop-color="#070b18"/><stop offset="1" stop-color="#101b3c"/></linearGradient>
<linearGradient id="rd" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3a1150"/><stop offset=".35" stop-color="#150a26"/><stop offset="1" stop-color="#07060e"/></linearGradient>
<radialGradient id="hz"><stop stop-color="#ff5fa2" stop-opacity=".75"/><stop offset="1" stop-color="#ff2e7e" stop-opacity="0"/></radialGradient><radialGradient id="mo"><stop stop-color="#19f0e0" stop-opacity=".42"/><stop offset=".55" stop-color="#19f0e0" stop-opacity=".12"/><stop offset="1" stop-color="#19f0e0" stop-opacity="0"/></radialGradient>{gl}</defs>
<path d="M0 0h800v500H0z" fill="url(#sky)"/>
<circle cx="400" cy="172" r="190" fill="url(#mo)"/>
<g class="holo"><circle cx="400" cy="172" r="84" fill="#0a1a2c" fill-opacity=".72" stroke="{CY}" stroke-width="3"/><circle cx="400" cy="172" r="76" fill="none" stroke="{CY}" opacity=".45"/><path class="eq" d="{ring}" stroke="{CY}" stroke-width="3.4" stroke-linecap="round"/><g font-size="112" text-anchor="middle"><text x="396" y="212" fill="{MG}" opacity=".85">拍</text><text x="404" y="212" fill="#2b7bff" opacity=".7">拍</text><text x="400" y="212" fill="#eafffd">拍</text></g><path d="M318 150h164M317 178h166M322 205h156" stroke="#0a1a2c" stroke-width="2.4" opacity=".55"/></g>
<path d="{far}" fill="#3d1160"/><path d="{fw}" fill="#ff9ac4" opacity=".5"/><ellipse cx="400" cy="322" rx="270" ry="62" fill="url(#hz)"/>
<path d="{mid}" fill="#1f0b3d"/><path d="{mw}" fill="{CY}" opacity=".5"/>
<path d="M282 332h236L800 462v38H0v-38z" fill="url(#rd)"/>
{streak(400,120,MG,.5)}{streak(326,34,OR,.7)}{streak(272,40,MG,.85)}{streak(196,60,MG,.6)}{streak(478,34,YE,.62)}{streak(530,44,CY,.85)}{streak(610,64,CY,.55)}
<path d="{dash}" stroke="#0a0714" stroke-width="2.6" opacity=".75"/>
<path d="M400 336 268 500M400 336 532 500" stroke="{CY}" stroke-width="2.4" opacity=".5"/>
<path d="M0-80 282 70v262L0 460z" fill="url(#wl)"/><path d="M800-80 518 70v262l282 128z" fill="url(#wr)"/>
<path d="{L[2]}" fill="#130d28"/><path d="{L[0]}" fill="#ffb04a"/><path d="{L[1]}" fill="#4bd8ff" opacity=".85"/><path d="{L[3]}" stroke="#07040f" stroke-width="1.7"/>
<path d="{R[2]}" fill="#0b1230"/><path d="{R[0]}" fill="#ff8fc0"/><path d="{R[1]}" fill="#4bd8ff" opacity=".85"/><path d="{R[3]}" stroke="#050812" stroke-width="1.7"/>
<path d="M282 70v262M518 70v262" stroke="{MG}" stroke-width="1.6" opacity=".6"/>
<path d="M0 20Q210 150 400 96T800 40M120 0Q330 118 520 82T800-10M0 96Q160 196 283 150M518 128Q650 210 800 130" fill="none" stroke="#05030b" stroke-width="2.6"/>
{sign(214,126,54,150,'闖關',MG,46,'a',-24)}{sign(296,196,28,76,'影片',OR,22,'c',-14)}{sign(532,112,58,170,'節奏',CY,50,'b',26)}{sign(478,206,27,72,'夜市',YE,21,'',14)}{sign(120,286,78,34,'電玩',VI,0)}
<g fill="{VI}" font-size="25" text-anchor="middle"><text x="159" y="312">電玩</text></g>
<g class="sg c"><path d="M610 306h92v30h-92z" fill="#0b0716" stroke="{OR}" stroke-width="3"/><text x="656" y="329" fill="{OR}" font-size="22" text-anchor="middle">全天營業</text></g>
<ellipse cx="400" cy="491" rx="66" ry="7" fill="#020106" opacity=".85"/>
<g><path d="M379 412c-3 22-4 48-3 72h17l6-58 7 58h18c1-24 0-50-4-72z" fill="#0a0814"/>
<path d="M374 482h20v9h-25q0-7 5-9zM406 482h19q6 2 6 9h-25z" fill="#1a1533"/>
<path d="M360 351c5-9 18-13 40-13s35 4 40 13l9 62-11 6-7-28 3 36c-21 6-47 6-68 0l3-36-7 28-11-6z" fill="#120e22"/>
<path d="M386 317c0-13 6-20 14-20s14 7 14 20c0 9-2 15-5 20-5 4-13 4-18 0-3-5-5-11-5-20z" fill="#0d0a1a"/>
<path d="M383 336c10 7 24 7 34 0l10 5c-15 11-39 11-54 0z" fill="#241c42"/>
<path d="M360 351c4-8 12-12 23-13M351 413l9-62M376 482l4-54M386 317c0-12 5-18 12-19" fill="none" stroke="#ff2e7e" stroke-width="2.6" stroke-linecap="round"/>
<path d="M440 351c-4-8-12-12-23-13M449 413l-9-62M424 482l-4-54M414 317c0-12-5-18-12-19" fill="none" stroke="#19f0e0" stroke-width="2.6" stroke-linecap="round"/>
<path d="M384 316c0-15 7-22 16-22s16 7 16 22" fill="none" stroke="#3a3160" stroke-width="4"/><path d="M380 312h7v15h-7zM413 312h7v15h-7z" fill="#f7ef2f"/>
<path d="M385 362h30M389 370h22M393 378h14" stroke="#f7ef2f" stroke-width="3"/><path d="M377 420l-2 6M423 420l2 6" stroke="#f7ef2f" stroke-width="3"/></g>
<g class="rn" stroke="#a9e6ff" stroke-width="1.5" stroke-linecap="round"><path d="{rain[0]}" opacity=".34"/><path d="{rain[1]}" opacity=".2"/></g>
</svg>'''
open('hero.svg.html','w',encoding='utf-8').write(svg);print(len(svg))
