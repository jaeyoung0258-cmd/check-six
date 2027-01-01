"""승호리 마지막 장면을 한 장씩 그려 둔다. 여러 개를 나란히 돌려도 같은 장면이 되게 난수를 고정한다.  m4shoot.py 시작초 끝초 [이름]"""
import sys,os,json,time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
import lab2; from lab2 import *; import mis
a,b=float(sys.argv[1]),float(sys.argv[2]); tag=sys.argv[3] if len(sys.argv)>3 else 'mf'; O='/home/claude/work/film/'; os.makedirs(O,exist_ok=True)
L=Lab(8130,'?1950&test',w=844,h=390,dpr=float(os.environ.get('DPR','1.5')),ios=True,ls={'check-six-1950':{'gfx':os.environ.get('GFX','2')}}); g=L.g; g.set_default_timeout(600000); L.ready(t=400000); L.hold(); L.ev("() => { let s = 1950; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT,mis.KIND['good']); L.step(2)
L.ev("""() => { window.EV = []; window.CK = 0; const st = COMM.step; let last = null, shot = 0; COMM.step = dt => { st(dt); CK += dt; const c = COMM.cur; if (c !== last) { if (c) EV.push([+CK.toFixed(2), c.id, +c.T.toFixed(2)]); last = c; } const sh = WAR.S.shot ? 1 : 0; if (sh !== shot) { shot = sh; EV.push([+CK.toFixed(2), sh ? '화면' : '되돌림']); } }; const z = WAR.stun; WAR.stun = T => { EV.push([+CK.toFixed(2), '맞음']); z(T); }; }""")
L.ev("([m,i,p]) => TOUR.start(m,i,p)",[4,2,1]); n=int(a*30); t0=time.time()
for k in range(0,n,30): L.step(2*min(30,n-k),60)
print('도착',a,round(time.time()-t0,1),flush=True); L.ev("() => draw_(true)"); t1=time.time()
for i in range(n,int(b*30)):
    L.step(2,60); g.screenshot(path=f'{O}{tag}_{i:05d}.jpg',type='jpeg',quality=92)
    if (i-n)%60==59: print(i,round((time.time()-t1)/(i-n+1),2),'초/장',flush=True)
    if L.errs: print('오류',L.errs[:2]); break
E=L.ev("() => EV"); json.dump(E,open(f'{O}{tag}_{int(a)}.json','w'),ensure_ascii=False); print('끝',a,b,E[-3:],L.errs[:2]); L.close()
