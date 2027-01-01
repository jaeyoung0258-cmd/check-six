"""임무 2 의 덕수가 끼어드는 장면. 자리와 말의 때를 적고 찍는다"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
from lab2 import *; import mis
pic='pic' in sys.argv
L=Lab(8130,'?1950&test',w=844,h=390,dpr=1,ios=True,ls={'check-six-1950':{'gfx':'1' if pic else '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; }"); L.ev(mis.BOT, mis.KIND['idle']); L.step(2)
L.ev("L => { for (const k of L) if (VOXTAB[k]) { VOXTAB[k][3] ||= 0; VOXTAB[k][4] = 1; } }", 'r211 r213 r214 r215 r216 r217 r218 r219'.split())
if len(sys.argv)>1 and sys.argv[1].replace('.','').isdigit(): L.ev("t => { VOXTAB.r218[2] = t; }", float(sys.argv[1]))
L.ev("() => TOUR.start(2, 5, 0)"); t=0; on=0; P=[]; last=''; k=0
while t<120:
    L.step(6,60); t+=.1
    s=L.ev("""() => { const w = fight, P = w?.play; if (!P || !WAR.S.on) return null; if (P.T > 6) for (const o of w.ils || w.il || []) if (o.alive && !o.sunk) { o.guard = 0; o.hp = 0; o.why = 'fire'; } const Y = w.y?.[0], D = w.d || w.us.find(o => o !== w.me), r = o => o ? WAR.rel(w.me, o).map(v => Math.round(v)).join('/') : ''; return { T: +P.T.toFixed(1), shot: !!WAR.S.shot, say: COMM.cur?.id || '', Y: r(Y), D: r(D), hp: w.me.hp | 0, alt: Math.round(w.me.pos[1]) }; }""")
    if not s: continue
    if s['say'] in ('r216','r217','r218','r219') or on:
        if s['say']=='r218' and not on: on=t
        k+=1
        if k%3==0 or s['say']!=last: print(round(t,1),s,flush=True)
        last=s['say']
        if pic and s['shot'] and k%4==0: L.ev("() => { post.draw = R0; }"); L.step(2,60); P.append(L.shot(f'resc_{len(P):02d}',86)); L.ev("() => { post.draw = () => {}; }")
    if s['say']=='r220' or on and t>on+14: break
print(L.errs[:3]); 
if P: sheet(P,L.out+'resc.jpg',cols=3,w=600); print(len(P),'장')
L.close()
