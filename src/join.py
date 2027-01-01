"""把版面、主視覺和各段程式組成單一網頁。用法：python3 join.py 輸出檔"""
import base64, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
PARTS = 'base data beat media home engine film voice fx flow lane finale lab main boot'.split()   # 順序就是載入順序


def read(p):
    return open(os.path.join(HERE, p), encoding='utf-8').read()


js = '{\n' + ''.join(read('js/%s.js' % n).rstrip() + '\n\n' for n in PARTS)
js = js.replace("if(typeof module!=='undefined')module.exports=analyse;\n", '') + '}'   # 這行只給電腦上測試用
# 語音：檔名就是代號，每一句都要在 voice.js 的 SAY 裡有字幕
V = os.path.join(HERE, 'voice')
vo = {f[:-4]: base64.b64encode(open(os.path.join(V, f), 'rb').read()).decode() for f in sorted(os.listdir(V)) if f.endswith('.mp3')}
need = set(re.findall(r'\b([wh]_\w+):', js[js.index('SAY={'):js.index('const clips')]))
if set(vo) != need:
    print('語音對不上：', sorted(set(vo) ^ need), file=sys.stderr)
js = js.replace('/*VOICE*/', ','.join(f'{k}:"{b}"' for k, b in vo.items()))
s = read('page.src.html').replace('<!--HERO-->', read('art/hero.svg.html')).replace('/*GAME*/', js)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'index.html')
open(out, 'w', encoding='utf-8').write(s)
print('頁面', len(s) // 1024, 'KB')
