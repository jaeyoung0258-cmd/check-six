import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
from lab2 import *
which = sys.argv[1]; m, i, p, T = (3, 0, 2, 9) if which == 'red' else (4, 1, 0, 9)
L = Lab(q='?1950&test', w=1024, h=768, dpr=1.5, ls={'check-six-1950': {'gfx': '3'}}); L.g.set_default_timeout(300000); L.ready(); L.hold(); L.ev("([m,i,p]) => { TOUR.start(m,i,p); }", [m, i, p]); 
for _ in range(400):
    L.g.wait_for_timeout(100)
    if L.ev("() => WAR.S.on && WAR.S.state === 'fly' && !SCENE.S.dark"): break
L.ev("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; }"); L.step(T * 30, 30)
if which == 'red':
    L.ev("""() => { const w = fight, o = w.mig, me = w.me; for (const q of w.all) if (q !== o && q !== me) WAR.park(q); w.play.run = null; me.pos = [me.pos[0], me.pos[1], me.pos[2]]; const at = [9200, 900, 5600], f = norm([-.55, .02, -.83]); WAR.put(o, at, f, 200, {}); o.u = o.cu = flat(spin(UP, f, .62), f); o.rail = { k:'x', fly() {} }; me.unseen = 1; const r = cross(f, UP); const C = add(at, add(mul(f, 21), add(mul(r, 17), [0, -5.5, 0]))); WAR.S.black = 0; SCENE.S.white = 0; WAR.S.white = 0; WAR.S.shot = { t: 0, cam() { return { p: C, f: norm(sub(add(at, mul(f, -.6)), C)), u: norm([.10, 1, 0]), fov: 27 }; } }; showPlane(o.slot, o, 0, true); }""")
else:
    L.ev("""() => { const B = BRIDGE.at(0, 0, 0), w = fight; for (const q of w.all) q.unseen = 1; WAR.S.shot = { t: 0, cam() { return { p: add(B, [40, 1500, 60]), f: norm([-.015, -1, -.02]), u: [.35, 0, -.93], fov: 24 }; } }; }""")
L.step(2, 30); L.ev("() => { post.draw = R0; for (const c of document.querySelectorAll('body > *')) if (c !== renderer.domElement && !c.contains(renderer.domElement)) c.style.visibility = 'hidden'; }"); L.step(3, 30); print(L.shot('photo_' + which, 95), L.errs[:2]); L.close()
