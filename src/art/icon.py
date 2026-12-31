"""圖示：全息「拍」字和音波環。用 Chrome 輸出 180、512 兩種尺寸。"""
import math,subprocess,os,sys
FONT=sys.argv[1];OUT=sys.argv[2];ring=''
for i in range(60):
    a=i/60*2*math.pi;h=10+30*abs(math.sin(i*.9)*math.cos(i*.37+1))**1.2+(8 if i%5==0 else 0);ring+=f'M{256+math.cos(a)*176:.1f} {250+math.sin(a)*176:.1f}L{256+math.cos(a)*(176+h):.1f} {250+math.sin(a)*(176+h):.1f}'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs><radialGradient id="a" cx=".5" cy=".48" r=".72"><stop stop-color="#12384a"/><stop offset=".5" stop-color="#160c34"/><stop offset="1" stop-color="#07060e"/></radialGradient><linearGradient id="b" x1="0" x2="1"><stop stop-color="#ff2e7e"/><stop offset="1" stop-color="#19f0e0"/></linearGradient></defs>
<path d="M0 0h512v512H0z" fill="url(#a)"/><path d="M0 402l512-70v180H0z" fill="#07060e" opacity=".45"/><path d="{ring}" stroke="#19f0e0" stroke-width="8" stroke-linecap="round"/><circle cx="256" cy="250" r="160" fill="#07101f" stroke="#19f0e0" stroke-width="8"/><circle cx="256" cy="250" r="146" fill="none" stroke="#19f0e0" stroke-width="2" opacity=".5"/>
<g font-family="L" font-size="226" text-anchor="middle"><text x="247" y="331" fill="#ff2e7e">拍</text><text x="265" y="331" fill="#2b7bff">拍</text><text x="256" y="331" fill="#f2fffe">拍</text></g><path d="M118 206h276M118 262h276M128 316h256" stroke="#07101f" stroke-width="5" opacity=".6"/><path d="M150 470h212" stroke="url(#b)" stroke-width="10"/></svg>'''
os.makedirs(OUT,exist_ok=True)
import glob
css=''.join("@font-face{font-family:L;src:url('file://%s')}"%f for f in glob.glob(FONT+'/*chinese-traditional-400-normal.woff2')) or ''.join("@font-face{font-family:L;src:url('file://%s');}"%f for f in sorted(glob.glob(FONT+'/*400-normal*.woff2')) if '拍'==chr(0x62cd) and __import__('fontTools.ttLib',fromlist=['TTFont']).TTFont(f).getBestCmap().get(0x62cd))
for n in(512,180):
    open('/tmp/icon.html','w',encoding='utf-8').write(f'<!DOCTYPE html><meta charset=utf-8><style>{css}body{{margin:0;background:#07060e}}svg{{display:block;width:{n}px;height:{n}px}}</style>{svg}')
    subprocess.run(['google-chrome','--headless=new','--no-sandbox','--disable-gpu',f'--window-size={n},{n}','--virtual-time-budget=2000',f'--screenshot={OUT}/icon-{n}.png','file:///tmp/icon.html'],stderr=subprocess.DEVNULL,timeout=60)
