"""승호리 마지막 장면을 그려 가며 돌린다. 말과 화면이 언제 바뀌는지 적는다.  m4film.py 초 간격 [가로 세로] (간격 0 이면 그림 없이)"""
import sys,os,json,time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
from lab2 import *; import mis
cap=float(sys.argv[1]); every=float(sys.argv[2]); w,h=(int(sys.argv[3]),int(sys.argv[4])) if len(sys.argv)>4 else (844,390)
L=Lab(8130,'?1950&test',w=w,h=h,ios=True,ls={'check-six-1950':{'gfx':os.environ.get('GFX','1')}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT,mis.KIND['good']); L.step(2)
L.ev("""() => { window.EV = []; window.CK = 0; const st = COMM.step; let last = null, shot = 0; COMM.step = dt => { st(dt); CK += dt; const c = COMM.cur; if (c !== last) { if (c) EV.push([+CK.toFixed(2), c.id, +c.T.toFixed(2)]); last = c; } const sh = WAR.S.shot ? 1 : 0; if (sh !== shot) { shot = sh; EV.push([+CK.toFixed(2), sh ? '화면' : '되돌림']); } }; const a = WAR.stun; WAR.stun = T => { EV.push([+CK.toFixed(2), '맞음']); a(T); }; const p = WAR.press; WAR.press = id => { EV.push([+CK.toFixed(2), '누름 ' + id]); p(id); }; const cu = SCORE.cut; SCORE.cut = () => { EV.push([+CK.toFixed(2), '음악 끊김']); cu(); }; }""")
L.ev("([m,i,p]) => TOUR.start(m,i,p)",[4,2,1]); t=0; P=[]; nxt=0; tag=os.environ.get('TAG','m4f')
while t<cap:
    L.step(6,60); t+=.1
    if every and t>=max(nxt,float(os.environ.get("FROM","0"))) and t<=float(os.environ.get("TILL","999")): L.ev("() => draw_(true)"); L.step(1,60); P.append(L.shot(f'{tag}_{len(P):03d}',88)); L.ev("() => draw_(false)"); nxt=t+every
    if L.errs: print('오류',L.errs[:3]); break
    if not L.ev("() => WAR.S.on"): break
print('끝',round(t,1),L.errs[:3],[l for l in L.logs if 'rror' in l][:3]); E=L.ev("() => EV"); print(E); json.dump(E,open(f'/home/claude/work/out/{tag}.json','w'),ensure_ascii=False)
if P: sheet(P,L.out+f'{tag}.jpg',cols=5,w=420); print(len(P),'장')
L.close()
