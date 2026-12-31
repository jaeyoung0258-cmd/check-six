"""손가락 두 개로 실제로 조종해 본다. 왼손 스틱, 오른손 사격, 추력"""
import sys
from run import *
w,h=int(sys.argv[1]),int(sys.argv[2]); L=Lab(8130,'?1950',w=w,h=h,dpr=1,ios=True,ls={'check-six-1950':{'gfx':'0'}}); L.ready(t=200000)
c=L.c.new_cdp_session(L.g); up=w<h
def P(x,y): return (h_-y if False else (y if False else (0,0)))
def pt(x,y,i): # x,y: 눕힌 화면의 자리(가로 W, 세로 H)
    r=L.ev("([x,y]) => { return PAGE.laid ? [y, innerHeight - x] : [x, y]; }",[x,y]); return {'x':r[0],'y':r[1],'id':i}
def touch(kind,pts): c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
L.ev("() => { renderer.render = () => {}; }")
print('laid', L.ev("() => [PAGE.laid, W, H]"))
touch('touchStart',[pt(300,200,1)]); touch('touchEnd',[]); L.g.wait_for_timeout(400); print('시작', L.ev("() => [SCENE.S.state, ac && ac.state, fight.play.beat]"))
L.g.wait_for_timeout(6500)
print(L.ev("() => [fight.play.beat, ['stick','fire','look','thr','hold'].map(k => { const e = $(k); if (!e) return k + ' 없음'; const b = PAGE.box ? PAGE.box(e) : e.getBoundingClientRect(); return k + ' ' + [b.left, b.top, b.width, b.height].map(Math.round).join(','); })]"))
info="() => { const m = fight.me; return [fight.play.beat, 'n', +m.n.toFixed(1), 'roll', +Math.asin(Math.max(-1, Math.min(1, m.r ? m.r[1] : 0))).toFixed(2), 'yaw', +(Math.atan2(m.f[2], m.f[0]) * 57.3).toFixed(1), 'pitch', +(Math.asin(m.f[1]) * 57.3).toFixed(1), 'fired', m.fired, 'thr', +m.thr.toFixed(2), 'hp', m.hp|0]; }"
W,H=L.ev("() => [W,H]"); sx,sy=130,H-105; fx,fy=L.ev("() => { const b = (PAGE.box ? PAGE.box($('fire')) : $('fire').getBoundingClientRect()); return [b.left + b.width/2, b.top + b.height/2]; }"); print('사격', fx, fy, info and L.ev(info))
touch('touchStart',[pt(sx,sy,1)]); L.g.wait_for_timeout(60)
for k in range(8): touch('touchMove',[pt(sx+10*k,sy,1)]); L.g.wait_for_timeout(40)
L.g.wait_for_timeout(900); print('오른쪽', L.ev(info))
touch('touchStart',[pt(sx+70,sy,1),pt(fx,fy,2)]); L.g.wait_for_timeout(700); print('쏘면서', L.ev(info))
touch('touchMove',[pt(sx+70,sy,1)]); L.g.wait_for_timeout(200); a=L.ev(info); L.g.wait_for_timeout(300); print('손 뗌', a, L.ev(info))
for k in range(8): touch('touchMove',[pt(sx+70-18*k,sy,1)]); L.g.wait_for_timeout(30)
L.g.wait_for_timeout(1100); print('왼쪽', L.ev(info))
for k in range(8): touch('touchMove',[pt(sx-56+7*k,sy+8*k,1)]); L.g.wait_for_timeout(30)
L.g.wait_for_timeout(900); print('당김', L.ev(info)); touch('touchEnd',[]); L.g.wait_for_timeout(500); print('놓음', L.ev(info))
r=L.ev("() => { const b = PAGE.box ? PAGE.box($('thr')) : $('thr').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }")
touch('touchStart',[pt(r[0]+r[2]/2,r[1]+10,3)]); 
for k in range(8): touch('touchMove',[pt(r[0]+r[2]/2,r[1]+10+k*r[3]*.1,3)]); L.g.wait_for_timeout(30)
print('추력 내림', L.ev(info)); touch('touchEnd',[]); L.g.wait_for_timeout(400); print(L.ev(info), L.errs[:3]); L.close()
