"""실제 시간, 실제 터치. 표지 → 마지막 장면부터 → 날개 흔들기 → 끝 → 처음부터"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
url=sys.argv[1] if len(sys.argv)>1 else '?1950'
L=Lab(8130,url,w=844,h=390,dpr=1,touch=True,ios=True,ls={'check-six-1950':{'gfx':'0'}}); L.g.set_default_timeout(400000); L.ready(t=200000); L.ev(BOT,{}); L.g.wait_for_function("() => CODA.S.ready", timeout=300000); L.ev("() => { renderer.render = () => {}; }")
def tap(id):
    b=L.ev("i => { const r = document.getElementById(i).getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, e = document.elementFromPoint(x, y); return [x, y, r.width, r.height, e?.id || e?.parentElement?.id || e?.closest('button')?.id]; }", id); print('tap', id, [round(v) if isinstance(v,(int,float)) else v for v in b]); L.g.touchscreen.tap(b[0], b[1])
tap('ffLast'); L.g.wait_for_timeout(500); print(L.ev("() => [SCENE.S.state, fight.play.beat, ac?.state]"))
L.g.wait_for_function("() => CODA.id === 'home' && CODA.S.t > 3", timeout=60000); tap('ffRock'); L.g.wait_for_timeout(1900); print('rock', L.ev("() => [YANG.S.press, YANG.S.rock, YANG.S.out, document.getElementById('ffRock').hidden, bus.sfx.gain.value]"))
seen=[]; t0=time.time()
while time.time()-t0<80:
    k=L.ev("() => CODA.S.on ? CODA.id : SCENE.S.state"); 
    if not seen or seen[-1][1]!=k: seen.append((round(time.time()-t0,1),k)); print(seen[-1], flush=True)
    if k=='end': break
    L.g.wait_for_timeout(100)
L.g.wait_for_timeout(1200); L.g.touchscreen.tap(422,195); print('early tap', L.ev("() => [SCENE.S.state, document.getElementById('ffEnd').hidden]")); L.g.wait_for_timeout(1500); tap('ffAgain'); L.g.wait_for_timeout(700); print(L.ev("() => [SCENE.S.state, fight.play.beat, SCENE.S.dark, bus.sfx.gain.value, FOLEY.S.on.length]")); print('errs', L.errs[:4]); L.close()
