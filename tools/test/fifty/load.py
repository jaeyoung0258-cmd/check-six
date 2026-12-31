"""한 화면에 겹치는 연기·불 입자의 층 수를 잰다. python3 load.py [GFX] [단계] [초]"""
import sys
from run import *
G=sys.argv[1] if len(sys.argv)>1 else '2'; at=sys.argv[2] if len(sys.argv)>2 else 'joust'; secs=float(sys.argv[3]) if len(sys.argv)>3 else 14
L=Lab(8130,'?1950',w=874,h=402,ios=True,ls={'check-six-1950':{'gfx':G}}); L.ready(t=200000); L.hold(); L.ev(AUTO)
L.ev("""() => { AP.dodge = 1; AP.skill = 1; renderer.render = () => {}; const b = fx.begin, e = fx.end, p = fx.puff; window.LD = [];
  fx.begin = (...a) => { LD = []; return b.apply(fx, a); }; fx.puff = (P, r, f, rot, col, a, glow, hot) => { LD.push([P[0], P[1], P[2], r, a, glow, hot]); return p.call(fx, P, r, f, rot, col, a, glow, hot); };
  window.layers = () => { const V = camera.matrixWorldInverse.elements, M = camera.projectionMatrix.elements, nx = 18, ny = 8, c = new Float32Array(nx * ny); let big = 0;
    for (const q of LD) { const x = V[0]*q[0]+V[4]*q[1]+V[8]*q[2]+V[12], y = V[1]*q[0]+V[5]*q[1]+V[9]*q[2]+V[13], z = -(V[2]*q[0]+V[6]*q[1]+V[10]*q[2]+V[14]) - Math.min(q[3]*.4,3); if (z < .5) continue; const X = x*M[0]/z, Y = y*M[5]/z, rx = q[3]*M[0]/z, ry = q[3]*M[5]/z; if (rx > 1) big++;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = (i+.5)/nx*2-1, v = (j+.5)/ny*2-1; if (Math.abs(u-X) < rx && Math.abs(v-Y) < ry) c[j*nx+i]++; } }
    let s = 0, m = 0; for (const k of c) { s += k; m = Math.max(m, k); } return [LD.length, big, +(s/c.length).toFixed(1), m]; }; }""")
L.step(2); L.ev(f"() => {{ SCENE.start(); SCENE.again('{at}'); }}"); rows=[]; n=int(secs*60)
if at=='joust': L.step(150,60)
for i in range(n//4):
    if L.ev('() => !fight'): print('fight 없음', i, L.errs[:3], L.ev('() => [mode, SCENE.S.state]')); break
    if at=='joust' and L.ev("() => fight.play.beat === 'joust' && len(sub(fight.me.pos, fight.foe.pos)) < 360"): L.ev("() => { fight.play.armor = 0; }")
    L.step(4,60); r=L.ev("() => [fight.play.beat, +fight.play.t.toFixed(2), +SCENE.S.rate.toFixed(2), bits.length, ...layers()]"); rows.append(r)
rows.sort(key=lambda r:-r[6]); print('무거운 순: 단계 시각 빠르기 입자 / 그린 입자 큰 것 평균층 최대층'); [print(r) for r in rows[:14]]; print('평균', sum(r[6] for r in rows)/len(rows)); print(L.errs[:3]); L.close()
