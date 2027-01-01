"""5번 임무의 맞대결에서 따라가기와 기동 버튼을 실제 터치로 눌러 본다. python3 buttons.py 874 402 [그림 이름]"""
import sys
from run import *
w,h=int(sys.argv[1]),int(sys.argv[2]); L=Lab(int(os.environ.get('PORT',8130)),'?1950',w=w,h=h,dpr=1,ios=True,ls={'check-six-1950':{'gfx':os.environ.get('GFX','0')}}); L.ready(t=200000); c=L.c.new_cdp_session(L.g)
def pt(x,y,i): r=L.ev("([x,y]) => PAGE.laid ? [y, innerHeight - x] : [x, y]",[x,y]); return {'x':r[0],'y':r[1],'id':i}
def touch(kind,pts): c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
def mid(sel): return L.ev("(s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const b = PAGE.box ? PAGE.box(e) : e.getBoundingClientRect(); return b.width ? [b.left + b.width / 2, b.top + b.height / 2, b.width, b.height] : null; }", sel)
def wait(ms): L.g.wait_for_timeout(ms)
draw=len(sys.argv)>3
if not draw: L.ev("() => { renderer.render = () => {}; }")
print('눕힘', L.ev("() => [PAGE.laid, W, H]"))
L.ev("() => { TOUR.start(5, 2, 0); }")      # 5번 임무의 맞대결
for _ in range(300):
    wait(250)
    if L.ev("() => !$('pad').hidden && getComputedStyle($('pad')).display !== 'none' && !document.documentElement.classList.contains('quiet') && flying_() && SCENE.mayChase() && !document.body.classList.contains('cine')"): break
print('시작', L.ev("() => [SCENE.S.state, fight.play.beat, fight.play.mode]")); L.ev("() => { setInterval(() => { if (fight) fight.me.hp = 100; }, 50); }")
info="() => [fight.play.beat, fight.play.mode, 'follow', GRIP.S.chase, GRIP.following(), 'move', fight.me.move && fight.me.move.id, 'rate', +SCENE.S.rate.toFixed(2), 'menu', !$('moves').hidden, 'stick', stick.id, 'thr', +fight.me.thr.toFixed(2)]"
for s in ['#chase','#move','#look','#fire','#thr','#hold']: print(s, [round(v) for v in (mid(s) or [])])
q=mid('#chase'); touch('touchStart',[pt(q[0],q[1],2)]); wait(60); touch('touchEnd',[]); wait(120); print('따라가기 짧게', L.ev(info))
touch('touchStart',[pt(q[0],q[1],2)]); wait(60); touch('touchEnd',[]); wait(120); print('다시 짧게', L.ev(info))
touch('touchStart',[pt(q[0],q[1],2)]); wait(500); print('누르고 있는 동안', L.ev(info)); touch('touchEnd',[]); wait(120); print('뗀 뒤', L.ev(info))
q=mid('#move'); say="() => $('moves').innerText.replace(/\\n/g, ' ')"
def flick(dx,dy,k=3):
    touch('touchStart',[pt(q[0],q[1],k)]); wait(30)
    for n in range(1,6): touch('touchMove',[pt(q[0]+dx*n/5,q[1]+dy*n/5,k)]); wait(16)
    touch('touchEnd',[]); wait(200)
touch('touchStart',[pt(q[0],q[1],3)]); wait(60); touch('touchEnd',[]); wait(250); print('기동 짧게', L.ev(info), L.ev(say), [round(v) for v in mid('#moves') or []])
if draw: L.shot(sys.argv[3]+'_menu')
wait(1900); print('잠깐 뒤', L.ev(info)); flick(34,-34); print('오른쪽 위', L.ev(info)); wait(1500)
# 누른 채 밀어서 고르기
touch('touchStart',[pt(q[0],q[1],5)]); wait(300); touch('touchMove',[pt(q[0]+40,q[1],5)]); wait(80); print('밀기', L.ev("() => [...document.querySelectorAll('#moves .over')].map(b => b.innerText.split('\\n')[0])")); touch('touchEnd',[]); wait(200); print('오른쪽', L.ev(info))
print('오류', L.errs[:3]); L.close()
