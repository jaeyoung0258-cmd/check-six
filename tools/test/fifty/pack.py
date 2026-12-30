"""묶은 판을 폰 두 방향과 WebKit 에서 처음부터 끝까지"""
import sys, time
from run import *
def one(w,h,tag):
    bad=[]; L=Lab.__new__(Lab); L.out=os.environ.get('CS_OUT','work/out/'); L.errs=[]; L.logs=[]; L.pw=sync_playwright().start(); L.b=L.pw.chromium.launch(headless=True,args=ARGS); L.c=L.b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,locale='ja-JP',user_agent=IPHONE,screen={'width':w,'height':h},service_workers='block'); L.g=g=L.c.new_page(); g.set_default_timeout(120000)
    g.on('pageerror',lambda e:L.errs.append(str(e)[:300])); g.on('console',lambda m:L.errs.append(m.type+' '+m.text[:200]) if m.type in ('error','warning') else None); g.on('response',lambda r: bad.append((r.status,r.url)) if r.status>=400 else None)
    t=time.time(); g.goto('http://127.0.0.1:8140/',wait_until='domcontentloaded',timeout=120000); L.ready(t=200000); print(tag,'준비',round(time.time()-t,1),L.ev("() => [document.title, LANG, FIFTY, level, few, W, H]")); g.wait_for_timeout(300); L.shot(f'pk_{tag}0',90)
    L.ev("() => { window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; draw_(false); }"); g.touchscreen.tap(w/2,h/2); g.wait_for_timeout(1500); print(L.ev("() => [SCENE.S.state, ac && ac.state, SCORE.S.cur]")); L.hold(); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; }")
    for i in range(130):
        L.step(180,60); s=L.ev("() => [fight.play.beat, SCENE.S.state]")
        if s[1]=='end': break
    L.ev("() => draw_(true)"); L.step(3,60); g.wait_for_timeout(2600); L.step(2,60); L.shot(f'pk_{tag}1',90); print(s, L.ev("() => fight.play.log")[-1]); print('오류', L.errs[:4], bad[:4]); L.b.close(); L.pw.stop()
one(874,402,'l'); one(402,740,'p')
