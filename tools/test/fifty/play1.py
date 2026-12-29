"""첫 장면부터 돌려 보기. 자동 조종으로 날리며 몇 초마다 찍는다"""
import sys
from lab2 import *
AUTO = """() => { window.AP = { on: 1, log: [] }; const K0 = keys; window.KEY_ = k => k;
  const real = SCENE.keys; SCENE.keys = () => { const k = real(); if (!AP.on || SCENE.S.state !== 'fly') return k; const w = fight, P = w.play, me = w.me, o = w.foe, b = P.beat; if (b === 'in' && P.t < 1.4 || b === 'kill' || b === 'after' || b === 'dead') return k; const s = aimAt(me, o, 0), off = P.off(o); let D = null;
    if (b === 'gorge' || b === 'rise') { const q = PEAKS.at((P.sp || 260) + 190), h = AP.high ?? 85; let u = MIG52.line((P.sp||260)+190)[0] * .4; if (P.slide && P.slide.t < 9 && P.sp < 3800) u = 105; D = norm(sub(add(q.p, add(mul(q.r, u), [0, h, 0])), me.pos)); if (!off && s.r < 420 && s.off < .30 && AP.skill > .5) D = norm(add(mul(D, .35), mul(s.a, .65))); }
    else if (off) D = horiz(me.f); else if (P.mode === 'run' && b === 'one') { const [f, r] = [horiz(me.f), cross(horiz(me.f), UP)]; D = AP.dodge ? norm(add(f, add(mul(r, (P.n & 1) ? 1.1 : -1.1), [0, .25, 0]))) : f; } else D = s.a;
    const f = me.f, u = me.cu, r = cross(f, u), e = sub(D, mul(f, dot(D, f))), x = dot(e, r), y = dot(e, u), n = Math.hypot(x, y), g = Math.min(1, n * (AP.gain || 5)); k.x = n > .004 ? x / n * g : 0; k.y = n > .004 ? y / n * g : 0; k.quick = 10; k.thr = 1; k.fire = !off && me.alive && s.r < 620 && s.err < (AP.err || .03) && b !== 'dive' && !(P.mode === 'run' && b === 'one'); return k; }; }"""
if __name__ == '__main__':
    secs = float(sys.argv[1]) if len(sys.argv) > 1 else 12; every = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0; tag = sys.argv[3] if len(sys.argv) > 3 else 'play'; at = sys.argv[4] if len(sys.argv) > 4 else ''
    L = Lab(8130, '?1950', dpr=1); t0 = time.time()
    try: L.ready(t=200000)
    except Exception as e: print('NOT READY', str(e)[:200], L.errs[:6], L.logs[-8:]); L.close(); sys.exit()
    L.hold(); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; }"); L.step(3); P = [L.shot(tag + '_00')]
    L.ev("() => { SCENE.start(); }") if not at else L.ev(f"() => {{ SCENE.start(); SCENE.again('{at}'); }}")
    n = int(secs * 30); k = max(1, int(every * 30)); done = 0
    while done < n:
        L.step(k, 30); done += k; P.append(L.shot(f'{tag}_{len(P):02d}')); s = L.ev("() => { const w = fight, P = w.play, me = w.me, o = w.foe; return [P.beat, P.mode, +P.t.toFixed(1), Math.round(P.armor), Math.round(me.hp), Math.round(me.V), Math.round(len(sub(me.pos,o.pos))), Math.round(P.sp||0), Math.round(P.sm||0), Math.round(me.pos[1]), Math.round(P.high||0), SCENE.S.state, bits.length]; }"); print(round(done/30,1), s)
        if L.errs: print('ERR', L.errs[:3]); break
    sheet(P, f'work/out/{tag}_sheet.jpg', cols=3, w=560); print('sec', round(time.time() - t0), L.errs[:4], L.ev("() => fight.play.log")); L.close()
