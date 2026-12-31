"""把線上版 index.html 轉成單檔離線版：內嵌字型子集，拿掉線上版專用的東西。"""
import base64, glob, io, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

SRC, OUT, FONTS = sys.argv[1:4]
s = open(SRC, encoding='utf-8').read()


def r(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80])
    s = s.replace(a, b)


# 線上版專用的東西
s = re.sub(r'<meta name="claude:search"[^>]*>\n', '', s)
s = re.sub(r'<link rel="preconnect"[^>]*>\n<link href="https://fonts[^>]*>\n', '/*FONT*/', s)
r('<claude-header></claude-header>\n', '')
r('<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#07060e">')

r(';--claude-background:var(--bg);--claude-color:var(--ink)', '')

# 線上版用的狀態交接改成直接開機；返回鍵：回傳 true 表示遊戲自己處理了
i = s.index('const hot=window.claude?.hot;')
j = s.index('\n', i)
s = s[:i] + "window.__back=()=>{if(mode==='home')return false;if(mode==='play')pause();else if(mode==='lab')closeLab();else if(mode==='intro'||mode==='pun'||mode==='result')home();return true};\nboot();" + s[j:]

# 字型：只留遊戲用到的字
extra = open(sys.argv[4], encoding='utf-8').read() if len(sys.argv) > 4 else ''
need = {ord(c) for c in s + extra if ord(c) > 32} | set(range(33, 127))
faces = []
for f in sorted(glob.glob(FONTS + '/*400-normal.woff2'), key=lambda f: ('chinese' in f, f)):
    t = TTFont(f, recalcTimestamp=False)  # 固定時間戳，重建結果才會一樣
    hit = need & set(t.getBestCmap())
    if not hit:
        continue
    need -= hit
    o = subset.Options(flavor='woff2', layout_features=['kern', 'palt'], notdef_outline=True)
    o.drop_tables += ['vhea', 'vmtx', 'VORG', 'DSIG', 'STAT']
    sb = subset.Subsetter(o)
    sb.populate(unicodes=hit)
    sb.subset(t)
    b = io.BytesIO()
    t.flavor = 'woff2'
    t.save(b)
    u = ','.join('U+%X' % c for c in sorted(hit))
    faces.append('@font-face{font-family:"WDXL Lubrifont TC";font-display:swap;src:url(data:font/woff2;base64,%s) format("woff2");unicode-range:%s}' % (base64.b64encode(b.getvalue()).decode(), u))
s = s.replace('/*FONT*/', '<style>' + '\n'.join(faces) + '</style>\n')
open(OUT, 'w', encoding='utf-8').write(s)
print(len(faces), 'faces;', len(s) // 1024, 'KB; not in font:', ''.join(map(chr, sorted(need))))
assert 'https://fonts' not in s and 'claude' not in s, 'leftover online bits'
