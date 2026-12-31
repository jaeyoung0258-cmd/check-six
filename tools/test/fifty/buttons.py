"""따라가기와 기동 버튼을 실제 터치로 눌러 본다. python3 touch2.py 874 402"""
import sys
from run import *
w,h=int(sys.argv[1]),int(sys.argv[2]); L=Lab(8130,'?1950',w=w,h=h,dpr=1,ios=True,ls={'check-six-1950':{'gfx':os.environ.get('GFX','0')}}); L.ready(t=200000); c=L.c.new_cdp_session(L.g)
def pt(x,y,i): r=L.ev("([x,y]) => PAGE.laid ? [y, innerHeight - x] : [x, y]",[x,y]); return {'x':r[0],'y':r[1],'id':i}
def touch(kind,pts): c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
def mid(sel): return L.ev("(s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const b = PAGE.box ? PAGE.box(e) : e.getBoundingClientRect(); return b.width ? [b.left + b.width / 2, b.top + b.height / 2, b.width, b.height] : null; }", sel)
def wait(ms): L.g.wait_for_timeout(ms)
draw=len(sys.argv)>3
if not draw: L.ev("() => { renderer.render = () => {}; }")
print('눕힘', L.ev("() => [PAGE.laid, W, H]"))
touch('touchStart',[pt(300,200,1)]); touch('touchEnd',[]); wait(300); print('시작', L.ev("() => SCENE.S.state")); L.ev("() => SCENE.again('one')"); wait(300)
info="() => [fight.play.beat, fight.play.mode, 'follow', GRIP.S.chase, GRIP.following(), 'move', fight.me.move && fight.me.move.id, 'rate', +SCENE.S.rate.toFixed(2), 'menu', !$('moves').hidden, 'stick', stick.id, 'thr', +fight.me.thr.toFixed(2)]"
for s in ['#chase','#move','#look','#fire','#thr','#hold']: print(s, [round(v) for v in (mid(s) or [])])
q=mid('#chase'); touch('touchStart',[pt(q[0],q[1],2)]); wait(60); touch('touchEnd',[]); wait(120); print('따라가기 짧게', L.ev(info))
touch('touchStart',[pt(q[0],q[1],2)]); wait(60); touch('touchEnd',[]); wait(120); print('다시 짧게', L.ev(info))
touch('touchStart',[pt(q[0],q[1],2)]); wait(500); print('누르고 있는 동안', L.ev(info)); touch('touchEnd',[]); wait(120); print('뗀 뒤', L.ev(info))
q=mid('#move'); touch('touchStart',[pt(q[0],q[1],3)]); wait(60); touch('touchEnd',[]); wait(250); print('기동 열기', L.ev(info)); print(L.ev("() => [...document.querySelectorAll('#moves button')].map(b => b.innerText.replace(/\\n/g, ' / ') + (b.className ? ' [' + b.className + ']' : ''))"), 'hot', L.ev("() => [...document.querySelectorAll('#moves > div')].map(d => d.className)"), [round(v) for v in mid('#moves')])
if draw: L.shot(sys.argv[3]+'_menu')
def item(name): return L.ev("(n) => { const e = [...document.querySelectorAll('#moves button')].find(b => b.innerText.startsWith(n)); const b = PAGE.box ? PAGE.box(e) : e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }", name)
r=item('배럴롤'); touch('touchStart',[pt(r[0],r[1],4)]); wait(60); touch('touchEnd',[]); wait(250); print('배럴롤', L.ev(info)); wait(1500)
# 밀어서 고르기
touch('touchStart',[pt(q[0],q[1],5)]); wait(150); r=item('브레이크'); 
for k in range(1,9): touch('touchMove',[pt(q[0]+(r[0]-q[0])*k/8,q[1]+(r[1]-q[1])*k/8,5)]); wait(25)
wait(80); print('밀기', L.ev("() => [...document.querySelectorAll('#moves .over')].map(b => b.innerText.split('\\n')[0])")); touch('touchEnd',[]); wait(200); print('브레이크', L.ev(info))
# 왼손 스틱을 쥔 채 오른손으로 기동
L.ev("() => SCENE.again('one')"); wait(200); sx,sy=L.ev("() => [150, H - 90]"); touch('touchStart',[pt(sx,sy,6)]); 
for k in range(6): touch('touchMove',[pt(sx+9*k,sy,6)]); wait(20)
touch('touchStart',[pt(sx+45,sy,6),pt(q[0],q[1],7)]); wait(60); touch('touchMove',[pt(sx+45,sy,6)]); wait(200); print('스틱 쥐고 열기', L.ev(info)); r=item('시저스'); touch('touchStart',[pt(sx+45,sy,6),pt(r[0],r[1],8)]); wait(60); touch('touchMove',[pt(sx+45,sy,6)]); wait(150); print('시저스', L.ev(info)); touch('touchEnd',[]); wait(100)
# 골짜기에서 안 되는 기동
L.ev("() => SCENE.again('bend')"); wait(900); touch('touchStart',[pt(q[0],q[1],9)]); wait(60); touch('touchEnd',[]); wait(200); print(L.ev("() => [...document.querySelectorAll('#moves button')].map(b => b.innerText.split('\\n')[0] + (b.className ? ' [' + b.className + ']' : ''))")); r=item('임멜만'); touch('touchStart',[pt(r[0],r[1],4)]); wait(60); touch('touchEnd',[]); wait(150); print('골짜기 임멜만', L.ev(info), L.ev("() => note && note.s"))
if draw: L.shot(sys.argv[3]+'_note')
print('오류', L.errs[:3]); L.close()
