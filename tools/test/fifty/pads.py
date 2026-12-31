"""버튼으로 노는 사람 흉내. 따라가기, 기동, 추력, 사격을 쓴다. python3 pads.py 종류 판수 초 [시작 단계]
 hold  따라가기를 켜 두고 사격만. poor/mid/good 은 고리를 보고 늦게, 가끔 틀리게 피한다. stick 은 기동 버튼 없이 손으로만"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *
# lag: 보고 나서 손이 움직일 때까지(초). pd: 고리에 반응할 확률. pr: 맞는 기동을 고를 확률. pm: 기동 버튼을 쓸 확률. pb: 급제동에 추력을 내릴 확률. err: 쏘기 시작하는 조준 오차. hand: 스틱을 보탤 확률
KIND = {'hold': dict(lag=.3, pd=0, pr=0, pm=0, pb=0, err=1.0, cut=0), 'poor': dict(lag=.62, pd=.55, pr=.25, pm=.5, pb=.25, err=1.5, cut=.2), 'mid': dict(lag=.45, pd=.80, pr=.5, pm=.6, pb=.55, err=1.2, cut=.5), 'good': dict(lag=.32, pd=.95, pr=.85, pm=.75, pb=.9, err=1.0, cut=.9), 'stick': dict(lag=.42, pd=.85, pr=0, pm=0, pb=.6, err=1.2, cut=.5, stick=1)}
BOT = """(o) => { window.BOT = Object.assign({ on: 1, t: 0, plan: null, flick: null, cut: 0, ring: null, brk: 0, slid: 0, moves: 0, flicks: 0, seen: null }, o); const real = SCENE.keys, B = BOT, press = () => GRIP.follow(2);
 SCENE.keys = () => { const k = real(), w = fight, P = w.play, me = w.me, e = w.foe, S = GRIP.S; if (!B.on || SCENE.S.state !== 'fly') return k; const dt = SCENE.S.dt || 1/60; B.t += dt; k.quick = 10; k.x = k.y = 0; k.fire = false; if (['kill','after','dead','wait','rise','fall','coda'].includes(P.beat) || P.beat === 'in' && P.t < 1.4) return k;
  const off = P.off(e), rel = MIG52.rel(me, e), front = !off && rel[0] > 20; if (!S.chase) press(); k.help = GRIP.following() ? 1 : 0;
  if (P.ring && P.ring !== B.ring && P.shape === 'duel') B.ring = P.ring; else if (P.ring && P.ring !== B.ring) { B.ring = P.ring; const T = P.ring.T, react = B.lag * (.8 + .6 * Math.random()), wait = Math.max(react, Math.min(T - .75, T - .62 - Math.random() * .25)); B.plan = Math.random() < B.pd ? { at: B.t + wait, how: Math.random() < B.pm && P.shape !== 'head' ? 'move' : 'flick' } : null; }
  if (B.plan && B.t >= B.plan.at) { const q = B.plan; B.plan = null; if (q.how === 'move' && !me.move) { const R = { far: 'break', fast: 'barrel', near: 'scissors' }, good = R[P.shape] || 'break', L = P.beat === 'gorge' ? ['break', 'barrel', 'scissors'] : ['break', 'barrel', 'scissors', 'spiral', 'hiyo', 'splits']; const id = Math.random() < B.pr ? good : L[Math.random() * L.length | 0]; B.moves++; doMove(id); } else { B.flicks++; let s = Math.random() < .5 ? -1 : 1; if (P.beat === 'gorge') s = (P.d || 0) > 0 ? -1 : 1; B.flick = { t: 0, s, T: .75 + .25 * Math.random() }; } }
  if (B.flick) { const q = B.flick; q.t += dt; if (q.t > q.T) B.flick = null; else { k.x = q.s; k.y = .45; k.help = 0; } }
  const braking = P.mode === 'brake' && P.beat === 'one' || P.beat === 'gorge' && P.rev && P.rev.st === 0; if (braking && !B.brk) { B.brk = 1; B.cutAt = Math.random() < B.pb ? B.t + B.lag * (.9 + .5 * Math.random()) + .1 : 0; } if (!braking) { B.brk = 0; B.cutAt = 0; }
  const low = braking && B.cutAt && B.t > B.cutAt || P.mode === 'near' && P.beat === 'one' && B.cut > .6; if (P.beat !== 'last') B.slow = 0; else if (!B.slow) B.slow = B.t + 1.8 + B.lag * (2 + 5 * Math.random()); const giveUp = P.beat === 'last' && B.t > B.slow, rock = P.beat === 'sign'; S.p = giveUp ? 0 : rock ? .45 : low ? .12 : 1; k.thr = undefined; const r = GRIP.read(); k.thr = r ? r.thr : S.p; k.brake = false;
  if (P.slide && P.slide.t < 6 && P.sp < 3800) { if (!B.slid) { B.slid = 1; B.right = Math.random() < Math.max(.5, B.pd + .15) ? B.t + B.lag + .15 : 1e9; } if (B.t > B.right && P.d < 62) { k.x = .75; k.y = .1; k.help = 0; } }
  if (B.stick) { S.chase && GRIP.follow(0); k.help = 0; }
  if (front && !me.move && !B.flick) { const s = aimAt(me, e, 0), g8 = me.p.sight.gate / s.r + .003; if (B.stick && !k.x && P.beat !== 'dive') { const u = me.cu, rr = cross(me.f, u), D = P.beat === 'gorge' ? (() => { const q = PEAKS.at((P.sp || 260) + 190), h = norm(sub(add(q.p, add(mul(q.r, MIG52.line((P.sp || 260) + 190)[0] * .4), [0, 85, 0])), me.pos)); return s.r < 420 && s.off < .3 ? norm(add(mul(h, .35), mul(s.a, .65))) : h; })() : s.a, d = sub(D, mul(me.f, dot(D, me.f))), x = dot(d, rr), y = dot(d, u), n = Math.hypot(x, y), gn = Math.min(1, n * 3.6); B.H = B.H || []; B.H.push([n > .004 ? x / n * gn : 0, n > .004 ? y / n * gn : 0]); const q = B.H.length > 10 ? B.H.shift() : B.H[0]; if (!(B.nz > B.t)) { B.nz = B.t + .3; B.tx = (Math.random() - .5) * .36; B.ty = (Math.random() - .5) * .36; } B.nx = (B.nx || 0) + (B.tx - (B.nx || 0)) * .12; B.ny = (B.ny || 0) + (B.ty - (B.ny || 0)) * .12; k.x = Math.max(-1, Math.min(1, q[0] + B.nx)); k.y = Math.max(-1, Math.min(1, q[1] + B.ny)); } k.fire = s.r < me.p.sight.v && s.err < g8 * B.err; }
  if (B.stick && P.beat === 'gorge' && !front && !me.move && !B.flick) { const u = me.cu, rr = cross(me.f, u), q = PEAKS.at((P.sp || 260) + 190), D = norm(sub(add(q.p, [0, 80, 0]), me.pos)), d = sub(D, mul(me.f, dot(D, me.f))), x = dot(d, rr), y = dot(d, u), n = Math.hypot(x, y), gn = Math.min(1, n * 4); if (n > .004) { k.x = x / n * gn; k.y = y / n * gn; } }
  return k; }; }"""
INFO = "() => { const P = fight.play; return [P.beat, +P.armor.toFixed(0), fight.me.hp | 0, SCENE.S.state, P.hits, fight.me.fired, P.tries || 0, P.sp | 0, P.n, P.mode]; }"
def one(kind, n=3, cap=400, at='', quiet=False):
    out = []
    for i in range(n):
        L = Lab(8130, '?1950', w=874, h=402, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => { SCENE.start(); }"); 
        if at: L.ev(f"() => SCENE.again('{at}')")
        t = 0; last = ''; marks = []; dead = {}; tal = {}
        while t < cap:
            L.step(30, 60); t += .5; s = L.ev(INFO)
            if s[0] != last:
                marks.append((round(t), s[0], s[1], s[2]))
                if s[0] == 'dead': b = L.ev("() => fight.play.from"); dead[b] = dead.get(b, 0) + 1
                if s[0] in ('dead', 'kill'):
                    for k, v in L.ev("() => fight.play.tally").items(): tal[k] = tal.get(k, 0) + v
            last = s[0]
            if s[3] in ('end', 'coda'): break
        r = dict(kind=kind, win=s[3] in ('end', 'coda'), t=round(t), dead=dead, moves=L.ev("() => [BOT.moves, BOT.flicks]"), tally=tal); out.append(r); print(kind, 'win' if r['win'] else 'NO ', f"{t:.0f}s", 'dead', sum(dead.values()), dead, r['moves'], tal, L.errs[:2], flush=True)
        if not quiet: print('   ', ' '.join(f"{a}:{b}[{c},{d}]" for a, b, c, d in marks), flush=True)
        L.close()
    return out
if __name__ == '__main__':
    a = sys.argv
    for k in a[1].split(','): one(k, int(a[2]) if len(a) > 2 else 3, float(a[3]) if len(a) > 3 else 400, a[4] if len(a) > 4 else '')
