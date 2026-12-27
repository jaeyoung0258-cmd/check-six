"""말마다 새 화면을 차례로 찍는다: 열 장의 일지, 장 사이, 연습, 주머니, 기록 카드, 출처, 지우는 글. python ui2.py ja-JP ja   W, H, PC"""
import sys,os,json
from playwright.sync_api import sync_playwright
LOC,TAG=sys.argv[1],sys.argv[2]; W,H=int(os.environ.get('W',800)),int(os.environ.get('H',450)); PC=os.environ.get('PC'); THREE=open('/home/claude/src/lb/three.min.js','rb').read(); OUT=f'/home/claude/lbrun/v_{TAG}/'; os.makedirs(OUT,exist_ok=True)
for f in os.listdir(OUT): os.remove(OUT+f)
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required']
REC="{owe:2,owed:1,kills:3,holes:12,erase:0,shots:412,hits:4,left:0,doubt:1,trust:5,held:83,alone:false,rain:'lost',acts:[],trucks:6,chain:3,rockets:2,time:71,last:'hit',spans:2,mig:0,high:18,taken:3,looks:2,dodge:2,turned:5,past:1,near:84,lost:1,stood:4,broke:1,close:31,fuel:12,blocked:4,grand:3,dgrand:240,dkid:85,button:1.2,together:96,landed:'0605'}"
FIT="""()=>{ const R=[], v=[innerWidth,innerHeight]; for(const e of document.querySelectorAll('.fl:not(.off) *, #sources:not([hidden]) *')){ if(!e.childNodes.length||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) continue; const s=getComputedStyle(e); if(s.visibility==='hidden'||s.opacity==='0'||s.display==='none') continue; const r=e.getBoundingClientRect(); if(r.width<1) continue; if(r.right>v[0]+2||r.left<-2||e.scrollWidth>e.clientWidth+3&&s.overflow!=='visible'&&e.clientWidth) R.push([e.textContent.trim().slice(0,40),Math.round(r.left),Math.round(r.right),Math.round(r.bottom)]); } return R.slice(0,8); }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=ARGS); kw=dict(viewport={'width':W,'height':H},device_scale_factor=1,locale=LOC,timezone_id='Asia/Tokyo')
    if not PC: kw.update(has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36')
    c=b.new_context(**kw); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); bad=set(); g.on('response',lambda r: bad.add(r.url[-50:]) if r.status>=400 else None)
    g.route('**/three.min.js*',lambda r:r.fulfill(body=THREE,content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    g.goto('http://127.0.0.1:8131/index.html',wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')",timeout=240000); g.wait_for_function("LOGBOOK.S.state==='fly'",timeout=120000); g.evaluate("()=>LATE.need()"); g.wait_for_timeout(2500); g.evaluate("()=>{ renderer.render=()=>{}; SCENE.clearAll(); }")
    def run(s): g.evaluate(f"()=>{{ LEAF.S.manual=true; for(let i=0;i<{int(s*25)};i++) LEAF.step(.04); }}"); g.wait_for_timeout(250)
    def shot(n): g.screenshot(path=f'{OUT}{n}.jpg',type='jpeg',quality=86); o=g.evaluate(FIT); print(n,'넘침' if o else '',o or '',flush=True)
    print('말',g.evaluate("[LANG, document.title, typeof LEAF.step]"))
    for n in (1,2,3,4,5,6,7,14,44,17):
        if n!=4: g.evaluate(f"()=>{{ LOGBOOK.S.no={n}; LOGBOOK.done({n},{REC},''); }}"); run(26); shot(f'p{n:02d}'); print('   ',g.evaluate("()=>[...document.querySelectorAll('.fl:not(.off) .ln p, .fl:not(.off) .rl, .fl:not(.off) .tn')].map(p=>p.innerText.replace(/\\s+/g,' ')).join(' / ')"))
        if n in (1,2,3,5,7,14):
            g.evaluate("()=>document.querySelector('.fl:not(.off) #nx')?.click()"); run(3.0); g.wait_for_timeout(500); shot(f'q{n:02d}'); g.evaluate("()=>SCENE.clearAll?.()")
    for k,f in (('r_prac',"LOGBOOK.prac('page')"),('s_pock',"LOGBOOK.pocket('page')"),('t_cover',"LOGBOOK.cover('page')")):
        g.evaluate("()=>{ LOGBOOK.S.no=1; LOGBOOK.show(1,false,'turn'); }"); run(3); g.evaluate(f"()=>{{ {f}; }}"); g.wait_for_timeout(700); run(3); shot(k); g.evaluate("()=>{ const q=[...document.querySelectorAll('.fl:not(.off) *')].find(e=>e.scrollHeight>e.clientHeight+12&&/auto|scroll/.test(getComputedStyle(e).overflowY)); if(q) q.scrollTop=1e6; }"); g.wait_for_timeout(200); shot(k+'2')
    g.evaluate("()=>openSources()"); g.wait_for_timeout(600); shot('u_src'); g.evaluate("()=>{ document.querySelector('#srBack')?.click(); LOGBOOK.S.no=5; LOGBOOK.fallen({no:5,why:'shot',beat:'sea',wet:true,holes:3,photo:''},()=>{}); }"); run(12); shot('w_fall5'); print('오류',E[:5],'없는 파일',bad); b.close()
