"""把版面、主視覺和各段程式組成單一網頁。用法：python3 join.py 輸出檔"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
PARTS = 'base data beat media home engine film flow lane lab main boot'.split()   # 順序就是載入順序


def read(p):
    return open(os.path.join(HERE, p), encoding='utf-8').read()


js = '{\n' + ''.join(read('js/%s.js' % n).rstrip() + '\n\n' for n in PARTS)
js = js.replace("if(typeof module!=='undefined')module.exports=analyse;\n", '') + '}'   # 這行只給電腦上測試用
s = read('page.src.html').replace('<!--HERO-->', read('art/hero.svg.html')).replace('/*GAME*/', js)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'index.html')
open(out, 'w', encoding='utf-8').write(s)
print('頁面', len(s) // 1024, 'KB')
