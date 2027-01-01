"""묶은 판을 실제 시간, 실제 터치로 끝까지. 없는 파일을 찾는다"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
L=Lab(8131,'',w=844,h=390,dpr=1,touch=True,ios=True,ls={'check-six-1950':{'gfx':'0'}}); bad=[]; used=set()
L.g.on('response', lambda r: (used.add(r.url.split('8131/')[-1].split('?')[0]), bad.append((r.status,r.url)) if r.status>=400 else None)); L.g.set_default_timeout(400000); L.ready(t=200000); L.ev(BOT,{}); L.g.wait_for_function("() => CODA.S.ready", timeout=300000); L.ev("() => { renderer.render = () => {}; }")
def tap(id): b=L.ev("i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }", id); L.g.touchscreen.tap(*b)
tap('ffLast'); L.g.wait_for_function("() => CODA.id === 'home' && CODA.S.t > 3", timeout=90000); tap('ffRock'); L.g.wait_for_function("() => SCENE.S.state === 'end'", timeout=120000); print('end', L.ev("() => document.title")); L.g.wait_for_timeout(2600); tap('ffAgain'); L.g.wait_for_timeout(12000); print(L.ev("() => [SCENE.S.state, fight.play.beat]")); print('bad', bad, 'errs', L.errs[:4], 'used', len(used)); L.close()
import os
have=set(os.path.relpath(os.path.join(d,f),'/home/claude/check-six/dist/1950') for d,_,F in os.walk('/home/claude/check-six/dist/1950') for f in F); print('unused', sorted(have-used)[:40])
