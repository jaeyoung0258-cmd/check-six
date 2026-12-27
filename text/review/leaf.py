"""한 장을 골라 난다. python leaf.py <장> <몇 초마다> <이름> [솜씨]   LOC, W, H, LIM, PC, GFX
   시계를 손으로 넘기고, 찍을 때만 그린다. 장마다 간단한 자동 조종은 pilot_<장>.js 가 있으면 그것을 쓴다"""
import sys,json,os,time,re
from playwright.sync_api import sync_playwright
NO,GAP,NAME=sys.argv[1],float(sys.argv[2]),sys.argv[3]; SK=sys.argv[4] if len(sys.argv)>4 else '.7'; W,H=int(os.environ.get('W',800)),int(os.environ.get('H',450)); LIM=float(os.environ.get('LIM',150)); PC=os.environ.get('PC'); OUT=f'/home/claude/lbrun/{NAME}/'; os.makedirs(OUT,exist_ok=True)
for f in os.listdir(OUT): os.remove(OUT+f)
src=open('/home/claude/lbrun/run.py').read(); BOT=re.search(r"BOT=r'''(.*?)'''",src,re.S).group(1); THREE=open('/home/claude/src/lb/three.min.js','rb').read()
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']
BOT=BOT.replace("if(w.play.view) return B.raw?B.raw(w,put):put(0,0,0);",f"if(B.pilot&&w.chap&&w.chap.no==={NO}) return B.pilot(w,put,w.chap); if(w.play.view) return B.raw?B.raw(w,put):put(0,0,0);")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=ARGS); kw=dict(viewport={'width':W,'height':H},locale=os.environ.get('LOC','ko-KR'),timezone_id='Asia/Tokyo')
    if not PC: kw.update(has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36')
    c=b.new_context(**kw); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); g.on('console',lambda m:E.append('C '+m.text[:200]) if m.type in ('error','warning') and 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower() and 'GroupMarker' not in m.text else None); g.on('response',lambda r:E.append(f'{r.status} {r.url[-60:]}') if r.status>=400 else None)
    g.route('**/three.min.js*',lambda r:r.fulfill(body=THREE,content_type='text/javascript',headers={'access-control-allow-origin':'*'})); t0=time.time(); g.goto('http://127.0.0.1:8131/index.html'+os.environ.get('Q',''),wait_until='domcontentloaded',timeout=120000); g.wait_for_function("document.body.classList.contains('ready')",timeout=240000)
    g.evaluate(BOT.replace('SKILL',SK).replace('GFX',json.dumps(os.environ.get('GFX','2'))).replace('GFX',json.dumps(os.environ.get('GFX','2'))))
    if os.path.exists(f'/home/claude/lbrun/pilot_{NO}.js'): g.evaluate(open(f'/home/claude/lbrun/pilot_{NO}.js').read())
    g.evaluate("()=>{ window.TRY=1; }"); 
    for k in range(120):
        g.evaluate("BOT.go(.2)"); g.wait_for_timeout(25)
        if g.evaluate("LOGBOOK.S.state")=='fly': break
    if NO!='1':
        g.evaluate(f"()=>{{ SCENE.quit?.(); LOGBOOK.fly({NO}); }}"); 
        for k in range(400):
            g.evaluate("BOT.go(.05)"); g.wait_for_timeout(40)
            if g.evaluate(f"LOGBOOK.S.state==='fly'&&typeof fight!=='undefined'&&!!fight&&!!fight.chap&&fight.chap.no==={NO}"): break
    print('준비',round(time.time()-t0,1),flush=True); L=open(OUT+'log.txt','w'); i=0; last=0; T0=g.evaluate('BOT.T')
    while True:
        s=g.evaluate(f'BOT.go({GAP})'); g.evaluate('for(let i=0;i<5;i++) BOT.draw()'); g.evaluate('()=>new Promise(r=>ORAF(()=>ORAF(r)))'); g.screenshot(path=f'{OUT}{i:03d}.jpg',type='jpeg',quality=84); s['i']=i; s['T']=round(s['T']-T0,1); L.write(json.dumps(s,ensure_ascii=False)+'\n'); L.flush(); print(i,s['T'],s['state'],s['beat'],s['yak'],s['hp'],(s['jot'] or '')[:30],'|',(s['rad'] or '')[:40],'|',(s['say'] or '')[:20],flush=True); i+=1; last=last+1 if s['state'] not in ('fly','sky','dawn') and s['state']!='fallen' else 0
        if s['T']>LIM or last>4: break
    print('일지',g.evaluate("()=>[...document.querySelectorAll('.fl:not(.off) .ln p')].map(p=>p.textContent).join(' / ')")); print('오류',list(dict.fromkeys(E))[:8]); b.close()
