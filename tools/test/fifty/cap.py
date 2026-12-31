"""처음부터 끝까지 돌리면서 페이지가 부르는 파일을 모두 적는다. /tmp/files.json 의 목록에서 index.html 을 뺀 것이 tools/preview_1950.txt"""
import sys, json
from run import *
got=set(); bad=[]
def one(q,ls,w,h,steps):
    L=Lab.__new__(Lab); L.out=os.environ.get('CS_OUT','work/out/'); L.errs=[]; L.logs=[]; L.pw=sync_playwright().start(); L.b=L.pw.chromium.launch(headless=True,args=ARGS); L.c=L.b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True,is_mobile=True,locale='ko-KR',user_agent=IPHONE,screen={'width':w,'height':h},service_workers='block'); L.g=g=L.c.new_page()
    g.on('pageerror',lambda e:L.errs.append(str(e)[:300])); g.on('request',lambda r:got.add(r.url.split('?')[0].replace('http://127.0.0.1:8130/',''))); g.on('response',lambda r: bad.append((r.status,r.url)) if r.status>=400 else None)
    for k,v in ls.items(): g.add_init_script(f'localStorage.setItem({json.dumps(k)}, '+json.dumps(json.dumps(v))+')')
    g.goto(f'http://127.0.0.1:8130/index.html{q}',wait_until='domcontentloaded',timeout=120000); L.ready(t=200000); g.touchscreen.tap(w/2,h/2); g.wait_for_timeout(2500); L.hold(); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; renderer.render = () => {}; }"); steps(L); g.wait_for_timeout(1500); print(L.errs[:3]); L.b.close(); L.pw.stop()
def play(L):
    for _ in range(26): L.step(300,60); L.g.wait_for_timeout(120)
    print(L.ev("() => fight.play.log")); L.ev("() => { SCENE.again('gorge'); }"); L.step(400,60); L.ev("() => { const w = fight; w.me.f = norm([w.me.f[0] * .3, -.95, w.me.f[2] * .3]); w.me.pos = [w.me.pos[0], groundAt(w.me.pos[0], w.me.pos[2]) + 26, w.me.pos[2]]; w.me.guard = 0; }"); L.step(140,60); L.ev("() => { SCENE.again('one'); }"); L.step(200,60); L.ev("() => { fight.me.hp = 0; fight.me.why = 'fire'; }"); L.step(120,60)
one('?1950',{'check-six-1950':{'gfx':'0'}},874,402,play)
one('?1950',{'check-six-1950':{'gfx':'2'}},402,740,lambda L:L.step(300,60))
L=sorted(got); json.dump(L,open('/tmp/files.json','w')); print(len(L),bad[:5]); print([f for f in L if not f.endswith('.js')])
