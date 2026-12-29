"""폰 화면에서 켜지는 화면, 표지, 멈춤, 격추, 끝을 실제 터치로 찍는다. python3 ui.py 이름 가로 세로 [dpr] [gfx]"""
import sys
from run import *
tag=sys.argv[1]; w=int(sys.argv[2]); h=int(sys.argv[3]); dpr=float(sys.argv[4]) if len(sys.argv)>4 else 2; G=sys.argv[5] if len(sys.argv)>5 else '0'
L=Lab(8130,'?1950',w=w,h=h,dpr=dpr,ios=True,ls={'check-six-1950':{'gfx':G}}); P=[]
def go(n,f=30): L.ev('() => { if (!window.R0) { window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; } draw_(false); }'); L.step(max(1,n-3),f); L.ev('() => draw_(true)'); L.step(3,f)
def snap(n): P.append(L.shot(f'{tag}_{n}',90)); print(n, L.ev("() => [mode, typeof SCENE!=='undefined' && SCENE.S.state, W, H, document.body.className, paused]"), L.errs[:2])
L.g.wait_for_timeout(700); snap('0load'); L.ready(t=200000); L.hold(); L.step(3); L.g.wait_for_timeout(500); L.step(2); snap('1title')
def tap(sel):
    r=L.ev("s => { const e = document.querySelector(s), b = e && e.getBoundingClientRect(); return b && b.width ? [b.x + b.width/2, b.y + b.height/2, Math.round(b.width), Math.round(b.height), getComputedStyle(e).visibility, getComputedStyle(e).opacity, document.elementFromPoint(b.x + b.width/2, b.y + b.height/2)?.id] : null; }", sel); print('tap', sel, r)
    if r: L.g.touchscreen.tap(r[0], r[1])
    L.g.wait_for_timeout(120); return r
L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; }")
L.g.touchscreen.tap(w/2,h/2); L.g.wait_for_timeout(200); go(30); L.g.wait_for_timeout(400); L.step(2); snap('2in')
go(170); snap('3one')
print([b for b in L.ev("() => [...document.querySelectorAll('button,[id]')].filter(e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05 && e.tagName === 'BUTTON'; }).map(e => [e.id, e.className, e.textContent.trim().slice(0, 14)])")])
sel=L.ev("() => { for (const s of ['#hold']) if (document.querySelector(s)) return s; return ''; }"); print('pause sel', sel)
if sel: tap(sel); L.step(4); L.g.wait_for_timeout(350); L.step(2); snap('4pause')
sys.stdout.flush()
import json
open('/tmp/ui_state.json','w').write(json.dumps(P)); 
tap('#ffStop button'); L.step(10); L.g.wait_for_timeout(300); L.step(2); snap('5back')
L.ev("() => { fight.me.hp = 0; fight.me.alive = false; }"); go(14); snap('6dead'); go(46); snap('7again')
L.ev("() => { SCENE.again('joust'); }"); go(120); L.ev("() => { fight.play.armor = 0; }"); go(60); snap('8fire'); go(360); L.g.wait_for_timeout(2900); L.step(3); snap('9end')
tap('#ffAgain'); L.step(20); L.g.wait_for_timeout(200); L.step(2); snap('Aredo')
sheet(P, f'{os.environ.get("CS_OUT", "work/out/")}{tag}_ui.jpg',cols=2 if w>h else 4,w=860 if w>h else 440); print(L.errs[:4]); L.close()
