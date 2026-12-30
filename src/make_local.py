"""把線上版 index.html 轉成單檔離線版：內嵌字型子集、加上影片保存。"""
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
  '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#ffc421">')

r(';--claude-background:var(--bg);--claude-color:var(--ink)', '')

# 影片保存在裝置的 IndexedDB
r('影片只在你的裝置上播放，不會上傳；重新開啟頁面後要再選一次。沒放影片的關卡會由場記板代打。',
  '影片只存在這台裝置裡，不會上傳。按 × 可以移除。沒放影片的關卡會由場記板代打。')
r('<div id="lib" hidden></div>',
  '<label class="ck"><input type="checkbox" id="keep">記住放過的影片，下次不用重選</label>\n<div id="lib" hidden></div>')
r("rate:false,auto:false,log:[],", "rate:false,auto:false,keep:true,pins:[],ppin:'',log:[],")
r("name:f.name,url:URL.createObjectURL(f),", "name:f.name,f,url:URL.createObjectURL(f),")
r("deal()}else drawSlots();drawLib()}\n}", "deal()}else{drawSlots();if(S.keep)put(v)}drawLib()}\n}")
r("async function addFiles(list,slot){", '''/* ---------- 影片保存 ---------- */
const DB=new Promise((ok,no)=>{const q=indexedDB.open('beatstage',1);q.onupgradeneeded=()=>q.result.createObjectStore('v',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});DB.catch(()=>{});
const store=async(m,f)=>{const db=await DB;return new Promise((ok,no)=>{const t=db.transaction('v',m),q=f(t.objectStore('v'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})};
let warned=0;
const put=async v=>{
 const m={id:v.id,name:v.name,type:v.f.type,dur:v.dur,th:v.th,at:Date.now()};
 try{await store('readwrite',o=>o.put({...m,f:v.f}))}
 catch{try{if(v.f.size>2e8)throw 0;const b=await v.f.arrayBuffer();await store('readwrite',o=>o.put({...m,b}))}catch{if(!warned++)toast('空間不足或不支援保存，「'+v.name+'」下次要重選');return}}
 navigator.storage?.persist?.().catch(()=>{});
};
const drop=id=>store('readwrite',o=>id?o.delete(id):o.clear()).catch(()=>{});
const pins=()=>{S.pins=slots.map(s=>s.pin);S.ppin=pslot.pin||'';save()};
async function restore(){
 let a=[];try{a=await Promise.race([store('readonly',o=>o.getAll()),new Promise((_,no)=>setTimeout(no,5000))])}catch{}
 if(!S.keep||!a.length)return;a.sort((x,y)=>x.at-y.at);for(const x of a)x.f=x.f||new Blob([x.b||''],{type:x.type||'video/mp4'});
 const lost=new Set();await Promise.all(a.map(x=>x.f.slice(0,64).arrayBuffer().then(b=>{if(!b.byteLength)throw 0}).catch(()=>{lost.add(x.id);drop(x.id)})));
 a=a.filter(x=>!lost.has(x.id));if(lost.size)toast('有 '+lost.size+' 支保存的影片讀不到了，請重新選一次');
 vids=[...a.map(x=>({id:x.id,name:x.name,f:x.f,url:URL.createObjectURL(x.f),dur:x.dur,th:x.th,done:true,bad:false})),...vids];
 slots.forEach((s,i)=>{const p=S.pins[i];if(!s.pin&&vid(p))s.pin=p});if(!pslot.pin&&vid(S.ppin))pslot.pin=S.ppin;deal();drawLib();
}

async function addFiles(list,slot){''')
r("function drawSlots(){\n", "function drawSlots(){\n if(ready)pins();\n")
r("let vids=[],slots=[],pslot={pin:null},G=null,mode='home';", "let vids=[],slots=[],pslot={pin:null},G=null,mode='home',ready=false;")
r("URL.revokeObjectURL(vid(id).url);", "URL.revokeObjectURL(vid(id).url);drop(id);")
r("for(const i of['snd','rnd','rate','auto','pun'])$(i).addEventListener('change',e=>{S[i]=e.target.checked;save()});",
  "for(const i of['snd','rnd','rate','auto','pun','keep'])$(i).addEventListener('change',e=>{S[i]=e.target.checked;save()});\n"
  "$('keep').addEventListener('change',()=>{if(S.keep)vids.filter(v=>!v.bad).forEach(put);else{drop();toast('已清掉保存的影片，這次還能繼續玩')}});")
r("for(const i of['snd','rnd','rate','auto','pun'])$(i).checked=S[i];", "for(const i of['snd','rnd','rate','auto','pun','keep'])$(i).checked=S[i];if(!Array.isArray(S.pins))S.pins=[];")
r(" resize();drawSet();deal();\n}", " resize();slots.forEach((s,i)=>{if(S.pins[i]==='demo')s.pin='demo'});if(S.ppin==='demo')pslot.pin='demo';drawSet();deal();restore().finally(()=>{ready=true;pins()});\n}")
# Android 返回鍵：回傳 true 表示遊戲自己處理了
r("const hot=window.claude?.hot;hot?.snapshot?.(()=>({S}));hot?.ready?hot.ready(boot):boot(hot?.data);",
  "window.__back=()=>{if(mode==='home')return false;if(mode==='play')pause();else if(mode==='intro'||mode==='pun'||mode==='result')home();return true};\nboot();")

# 字型：只留遊戲用到的字
extra = open(sys.argv[4], encoding='utf-8').read() if len(sys.argv) > 4 else ''
need = {ord(c) for c in s + extra if ord(c) > 32} | set(range(33, 127))
faces = []
for f in sorted(glob.glob(FONTS + '/*wght-normal*.woff2'), key=lambda f: (not f.endswith('normal.woff2'), f)):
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
    faces.append('@font-face{font-family:"Chiron GoRound TC";font-weight:200 900;src:url(data:font/woff2;base64,%s) format("woff2");unicode-range:%s}' % (base64.b64encode(b.getvalue()).decode(), u))
s = s.replace('/*FONT*/', '<style>' + '\n'.join(faces) + '</style>\n')
open(OUT, 'w', encoding='utf-8').write(s)
print(len(faces), 'faces;', len(s) // 1024, 'KB; not in font:', ''.join(map(chr, sorted(need))))
assert 'https://fonts' not in s and 'claude' not in s, 'leftover online bits'
